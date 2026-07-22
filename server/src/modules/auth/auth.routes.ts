import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import { AuditAction } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { unauthorized } from '../../lib/errors.js'
import { env, isProd } from '../../config/env.js'
import { hashPassword, verifyPassword } from './password.js'
import { sendMail } from '../../lib/mailer/index.js'
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  signResetToken,
  verifyResetToken,
  resetTokenMatchesPassword,
  ttlToMs,
} from './tokens.js'
import { logger } from '../../lib/logger.js'
import { ACCESS_COOKIE, REFRESH_COOKIE, requireAuth } from '../rbac/guard.js'
import { permissionsFor } from '../rbac/permissions.js'

/**
 * Auth routes — replaces the prototype's fake login
 * (`localStorage['longevai-auth'] = 'true'`, any credentials accepted).
 *
 * Tokens live in httpOnly cookies so JavaScript — and therefore XSS — cannot
 * read them. SPA and API are same-origin behind nginx, so SameSite=Lax plus
 * the CSRF check on mutations is sufficient.
 */

const LoginBody = z.object({
  email: z.string().email().max(190),
  password: z.string().min(1).max(200),
})

const ForgotBody = z.object({ email: z.string().email().max(190) })
const ResetBody = z.object({
  token: z.string().min(1).max(2000),
  // Same floor as a JWT secret's spirit — a real minimum, not theater.
  password: z.string().min(10, 'Password must be at least 10 characters').max(200),
})

// A real argon2id hash of a random value. Verified against when the email does
// not exist, so a wrong email and a wrong password take the same time — an
// attacker cannot enumerate valid accounts with a stopwatch.
let dummyHash: string | null = null
async function getDummyHash(): Promise<string> {
  dummyHash ??= await hashPassword(generateRefreshToken())
  return dummyHash
}

function setAuthCookies(reply: FastifyReply, accessToken: string, refreshToken: string): void {
  const base = {
    httpOnly: true,
    secure: isProd, // plain HTTP is fine on localhost dev only
    sameSite: 'lax' as const,
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  }
  reply.setCookie(ACCESS_COOKIE, accessToken, { ...base, maxAge: ttlToMs(env.ACCESS_TOKEN_TTL) / 1000 })
  reply.setCookie(REFRESH_COOKIE, refreshToken, {
    ...base,
    path: '/api/v1/auth', // the refresh cookie is only ever sent to auth routes
    maxAge: ttlToMs(env.REFRESH_TOKEN_TTL) / 1000,
  })
}

function clearAuthCookies(reply: FastifyReply): void {
  reply.clearCookie(ACCESS_COOKIE, { path: '/' })
  reply.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' })
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/auth/login', async (req, reply) => {
    const { email, password } = LoginBody.parse(req.body)

    const user = await prisma.user.findFirst({
      where: { email, isActive: true },
      include: { org: { select: { id: true } } },
    })

    const ok = user
      ? await verifyPassword(user.passwordHash, password)
      : await verifyPassword(await getDummyHash(), password) // constant-time-ish

    if (!user || !ok) {
      if (user) {
        await appendAudit({
          orgId: user.orgId,
          action: AuditAction.LOGIN_FAILED,
          entityType: 'User',
          entityId: user.id,
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        })
      }
      // Never distinguish "no such user" from "wrong password".
      throw unauthorized('Invalid email or password')
    }

    const accessToken = await signAccessToken({
      sub: user.id,
      orgId: user.orgId,
      role: user.role,
      language: user.language,
    })
    const refreshToken = generateRefreshToken()

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + ttlToMs(env.REFRESH_TOKEN_TTL)),
        userAgent: req.headers['user-agent'] ?? null,
        ip: req.ip,
      },
    })
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

    await appendAudit({
      orgId: user.orgId,
      action: AuditAction.LOGIN,
      entityType: 'User',
      entityId: user.id,
      actorUserId: user.id,
      actorRole: user.role,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    })

    setAuthCookies(reply, accessToken, refreshToken)
    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        language: user.language,
      },
      permissions: permissionsFor(user.role),
    }
  })

  /** Rotate the refresh token. Reuse of an already-rotated token is rejected. */
  app.post('/auth/refresh', async (req, reply) => {
    const presented = req.cookies?.[REFRESH_COOKIE]
    if (!presented) throw unauthorized('No refresh token')

    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(presented) },
      include: { user: true },
    })

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
      clearAuthCookies(reply)
      throw unauthorized('Invalid or expired refresh token')
    }

    // Rotation: the presented token dies the moment it is used.
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    })

    const accessToken = await signAccessToken({
      sub: stored.user.id,
      orgId: stored.user.orgId,
      role: stored.user.role,
      language: stored.user.language,
    })
    const nextRefresh = generateRefreshToken()
    await prisma.refreshToken.create({
      data: {
        userId: stored.user.id,
        tokenHash: hashRefreshToken(nextRefresh),
        expiresAt: new Date(Date.now() + ttlToMs(env.REFRESH_TOKEN_TTL)),
        userAgent: req.headers['user-agent'] ?? null,
        ip: req.ip,
      },
    })

    setAuthCookies(reply, accessToken, nextRefresh)
    return { ok: true }
  })

  app.post('/auth/logout', async (req, reply) => {
    const presented = req.cookies?.[REFRESH_COOKIE]
    if (presented) {
      // Resolve the actor from the refresh-token row: this route has no
      // requireAuth (an expired access token must still be able to log out),
      // so req.user is never set here — the token row is the source of truth.
      const stored = await prisma.refreshToken.findUnique({
        where: { tokenHash: hashRefreshToken(presented) },
        select: { userId: true, user: { select: { orgId: true, role: true } } },
      })
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashRefreshToken(presented), revokedAt: null },
        data: { revokedAt: new Date() },
      })
      if (stored) {
        await appendAudit({
          orgId: stored.user.orgId,
          action: AuditAction.LOGOUT,
          entityType: 'User',
          entityId: stored.userId,
          actorUserId: stored.userId,
          actorRole: stored.user.role,
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        })
      }
    }
    clearAuthCookies(reply)
    return { ok: true }
  })

  /**
   * Request a password reset. ALWAYS returns ok — never reveal whether an email
   * exists (account enumeration defence). If the user exists, a reset link is
   * mailed (to the outbox until SMTP is configured).
   *
   * The mail + audit work runs AFTER the response, fire-and-forget: login's
   * dummy-hash trick keeps timing uniform there, and doing the JWT signing,
   * outbox write and audit transaction inline here would reintroduce the very
   * timing oracle it defends against. Failures are logged loudly, never lost.
   */
  app.post('/auth/forgot-password', async (req) => {
    const { email } = ForgotBody.parse(req.body)
    const user = await prisma.user.findFirst({
      where: { email, isActive: true },
      select: { id: true, orgId: true, email: true, fullName: true, language: true, passwordHash: true },
    })

    if (user) {
      const ip = req.ip
      const userAgent = req.headers['user-agent']
      void (async () => {
        // Bound to the current password hash: single-use by construction.
        const token = await signResetToken(user.id, user.passwordHash)
        // Link base comes ONLY from validated env — never from request headers.
        const link = `${env.APP_BASE_URL}/reset-password?token=${token}`
        const es = user.language === 'ES'
        await sendMail(
          user.orgId,
          {
            to: user.email,
            subject: es ? 'Restablecer su contraseña — LongevAi' : 'Reset your password — LongevAi',
            text: es
              ? `Hola ${user.fullName},\n\nRecibimos una solicitud para restablecer su contraseña. Abra el siguiente enlace (válido por 30 minutos):\n\n${link}\n\nSi usted no lo solicitó, ignore este correo; su contraseña no cambiará.\n\n— Equipo LongevAi`
              : `Hi ${user.fullName},\n\nWe received a request to reset your password. Open the link below (valid for 30 minutes):\n\n${link}\n\nIf you didn't request this, ignore this email; your password won't change.\n\n— LongevAi Team`,
            meta: { kind: 'password-reset', userId: user.id },
          },
          null,
        )
        await appendAudit({
          orgId: user.orgId,
          action: AuditAction.UPDATE,
          entityType: 'PasswordReset',
          entityId: user.id,
          actorUserId: user.id,
          metadata: { stage: 'requested' },
          ip,
          userAgent,
        })
      })().catch((err) => {
        logger.error({ err, userId: user.id }, 'PASSWORD RESET MAIL/AUDIT FAILED')
      })
    }

    return { ok: true }
  })

  /** Complete a password reset with the token from the email. Single-use: the
   *  token is bound to the password hash it was issued against, so once ANY
   *  reset (or password change) lands, replaying the same link is rejected. */
  app.post('/auth/reset-password', async (req) => {
    const { token, password } = ResetBody.parse(req.body)

    let claims: { userId: string; pv: string }
    try {
      claims = await verifyResetToken(token)
    } catch {
      throw unauthorized('Invalid or expired reset link')
    }

    const user = await prisma.user.findFirst({
      where: { id: claims.userId, isActive: true },
      select: { id: true, orgId: true, role: true, passwordHash: true },
    })
    if (!user || !resetTokenMatchesPassword(claims.pv, user.passwordHash)) {
      throw unauthorized('Invalid or expired reset link')
    }

    const passwordHash = await hashPassword(password)
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } })
    // Invalidate every existing session — a reset should log other devices out.
    await prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })

    await appendAudit({
      orgId: user.orgId,
      action: AuditAction.UPDATE,
      entityType: 'PasswordReset',
      entityId: user.id,
      actorUserId: user.id,
      actorRole: user.role,
      metadata: { stage: 'completed' },
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    })

    return { ok: true }
  })

  /** The SPA calls this on boot to rehydrate the session. */
  app.get('/auth/me', { preHandler: [requireAuth] }, async (req) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, fullName: true, role: true, language: true, isActive: true },
    })
    if (!user?.isActive) throw unauthorized('Account is inactive')
    return { user, permissions: permissionsFor(user.role) }
  })
}
