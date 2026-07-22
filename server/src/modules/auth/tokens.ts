import { createHash, randomBytes } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import type { Role, Language } from '@prisma/client'
import { env } from '../../config/env.js'

/**
 * Tokens.
 *
 *  - ACCESS token: short-lived JWT (15m), sent as an httpOnly cookie. Carries
 *    the claims routes authorize against.
 *  - REFRESH token: long-lived opaque random string. Only its SHA-256 lands in
 *    the DB, so a database leak cannot mint sessions. Rotated on every use.
 *
 * A JWT cannot be revoked before it expires — that is the deliberate trade for
 * a 15-minute window. Anything needing instant revocation (deactivating a user)
 * must also invalidate their refresh tokens, which we can do.
 */

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET)

export interface AccessClaims {
  sub: string // user id
  orgId: string
  role: Role
  language: Language
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ orgId: claims.orgId, role: claims.role, language: claims.language })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setIssuer('longevai-api')
    .setAudience('longevai-app')
    .setExpirationTime(env.ACCESS_TOKEN_TTL)
    .sign(accessSecret)
}

/** Verify an access token. Throws if invalid/expired — callers map to 401. */
export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  const { payload } = await jwtVerify(token, accessSecret, {
    issuer: 'longevai-api',
    audience: 'longevai-app',
  })

  if (!payload.sub || typeof payload.orgId !== 'string' || typeof payload.role !== 'string') {
    throw new Error('Malformed access token claims')
  }

  return {
    sub: payload.sub,
    orgId: payload.orgId,
    role: payload.role as Role,
    language: (payload.language as Language) ?? 'ES',
  }
}

/**
 * Password-reset token — a short-lived (30m) JWT with its OWN audience, so an
 * access token can never be replayed as a reset token or vice-versa.
 *
 * SINGLE-USE without a DB table: the token embeds a fingerprint of the user's
 * CURRENT password hash (`pv`). Completing a reset changes the hash, so the
 * same token can never verify again — replaying it (from a mail log, proxy
 * log, or the outbox file) after the legitimate reset is rejected outright.
 */
function passwordFingerprint(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 16)
}

export async function signResetToken(userId: string, currentPasswordHash: string): Promise<string> {
  return new SignJWT({ purpose: 'password-reset', pv: passwordFingerprint(currentPasswordHash) })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setIssuer('longevai-api')
    .setAudience('longevai-reset')
    .setExpirationTime('30m')
    .sign(accessSecret)
}

/**
 * Verify a reset token's signature/audience/expiry and return its claims. The
 * caller must then check `resetTokenMatchesPassword` against the user's CURRENT
 * hash — that comparison is what makes the token single-use.
 */
export async function verifyResetToken(token: string): Promise<{ userId: string; pv: string }> {
  const { payload } = await jwtVerify(token, accessSecret, {
    issuer: 'longevai-api',
    audience: 'longevai-reset',
  })
  if (!payload.sub || payload.purpose !== 'password-reset' || typeof payload.pv !== 'string') {
    throw new Error('Malformed reset token')
  }
  return { userId: payload.sub, pv: payload.pv }
}

/** False once the password has changed since the token was issued (= used). */
export function resetTokenMatchesPassword(pv: string, currentPasswordHash: string): boolean {
  return pv === passwordFingerprint(currentPasswordHash)
}

/** A new opaque refresh token. Return this to the client exactly once. */
export function generateRefreshToken(): string {
  return randomBytes(48).toString('base64url')
}

/** What we persist. The raw token never touches the database. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Parse "30d" / "15m" / "3600s" into milliseconds (for cookie maxAge). */
export function ttlToMs(ttl: string): number {
  const m = /^(\d+)([smhd])$/.exec(ttl.trim())
  if (!m) throw new RangeError(`Invalid TTL: ${ttl} (expected e.g. "15m", "30d")`)
  const n = Number(m[1])
  const unit = m[2] as 's' | 'm' | 'h' | 'd'
  const factor = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit]
  return n * factor
}
