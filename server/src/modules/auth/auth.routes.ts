import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import { AuditAction } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { unauthorized } from '../../lib/errors.js'
import { env, isProd } from '../../config/env.js'
import { hashPassword, verifyPassword } from './password.js'
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  ttlToMs,
} from './tokens.js'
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
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashRefreshToken(presented), revokedAt: null },
        data: { revokedAt: new Date() },
      })
    }
    if (req.user) {
      await appendAudit({
        orgId: req.user.orgId,
        action: AuditAction.LOGOUT,
        entityType: 'User',
        entityId: req.user.id,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        ip: req.ip,
      })
    }
    clearAuthCookies(reply)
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
