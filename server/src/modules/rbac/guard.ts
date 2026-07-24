import type { FastifyRequest, FastifyReply } from 'fastify'
import { verifyAccessToken } from '../auth/tokens.js'
import { unauthorized, forbidden } from '../../lib/errors.js'
import { can, isResidentScoped, type Permission } from './permissions.js'
import { prisma } from '../../lib/prisma.js'

export const ACCESS_COOKIE = 'longevai_at'
export const REFRESH_COOKIE = 'longevai_rt'

/**
 * Authenticate the request. Accepts the access token from the httpOnly cookie
 * (browser) or an Authorization: Bearer header (scripts/tests).
 */
export async function requireAuth(req: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const fromCookie = req.cookies?.[ACCESS_COOKIE]
  const header = req.headers.authorization
  const fromHeader = header?.startsWith('Bearer ') ? header.slice(7) : undefined
  const token = fromCookie ?? fromHeader

  if (!token) throw unauthorized()

  try {
    const claims = await verifyAccessToken(token)
    req.user = {
      id: claims.sub,
      orgId: claims.orgId,
      role: claims.role,
      language: claims.language,
    }
  } catch {
    throw unauthorized('Invalid or expired session')
  }
}

/**
 * Require a permission. Compose after `requireAuth`:
 *   preHandler: [requireAuth, requirePermission('vitals:write')]
 */
export function requirePermission(permission: Permission) {
  return async function permissionGuard(req: FastifyRequest, _reply: FastifyReply): Promise<void> {
    if (!req.user) throw unauthorized()
    if (!can(req.user.role, permission)) {
      req.log.warn(
        { userId: req.user.id, role: req.user.role, permission },
        'permission denied',
      )
      throw forbidden(`Role ${req.user.role} lacks ${permission}`)
    }
  }
}

/**
 * Resource-level scoping — the check that actually protects privacy.
 *
 * A permission says "this role may read residents". This says "…but THIS user
 * may only read THESE residents". Call it in any route that takes a residentId.
 * Throws 403 with the SAME message for "doesn't exist" and "not yours", so a
 * response can never confirm that a resident exists outside the caller's scope.
 * (It also verifies org membership, so routes need no resident re-check.)
 */
export async function assertResidentInScope(
  req: FastifyRequest,
  residentId: string,
): Promise<void> {
  const user = req.user
  if (!user) throw unauthorized()

  const resident = await prisma.resident.findFirst({
    where: { id: residentId, orgId: user.orgId },
    select: { id: true },
  })
  if (!resident) throw forbidden('Resident not found in your organization')

  if (!isResidentScoped(user.role)) return // org-wide staff: org check was enough

  const link = await prisma.residentAccess.findUnique({
    where: { userId_residentId: { userId: user.id, residentId } },
    select: { id: true },
  })
  if (!link) {
    req.log.warn({ userId: user.id, residentId }, 'out-of-scope resident access blocked')
    throw forbidden('Resident not found in your organization')
  }
}

/**
 * The resident IDs a resident-scoped user (FAMILY/RESIDENT) is allowed to see —
 * those explicitly linked to them via ResidentAccess. Org-wide staff never call
 * this (their scope is the whole org). Used to narrow any org-wide LIST query so
 * a resident/family listing can never enumerate the roster.
 */
export async function scopedResidentIds(userId: string): Promise<string[]> {
  const links = await prisma.residentAccess.findMany({
    where: { userId },
    select: { residentId: true },
  })
  return links.map((l) => l.residentId)
}
