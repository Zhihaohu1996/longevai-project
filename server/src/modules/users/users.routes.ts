import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, Language, Role } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { badRequest, conflict, notFound } from '../../lib/errors.js'
import { logger } from '../../lib/logger.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { hashPassword } from '../auth/password.js'
import { generateRefreshToken } from '../auth/tokens.js'
import { sendPasswordLink } from '../auth/reset-mail.js'

/**
 * User provisioning (closes the Fase 1 gap: accounts existed only via seed).
 * OWNER-only (`user:write`/`user:read`). Staff are created here and invited by
 * email to set their own password; FAMILY/RESIDENT are provisioned against a
 * specific resident (they must be scoped to that resident, never floating).
 *
 * A new account is created with a RANDOM password and an emailed set-password
 * link (single-use, from the reset flow) — no admin ever handles a plaintext
 * password.
 */

// Staff roles may be created directly; FAMILY/RESIDENT must go through the
// resident-linked endpoint so a scoped account can never exist without a link.
const STAFF_ROLES = Object.values(Role).filter((r) => r !== Role.FAMILY && r !== Role.RESIDENT) as [Role, ...Role[]]

const CreateStaffBody = z.object({
  email: z.string().email().max(190),
  fullName: z.string().min(1).max(160),
  role: z.enum(STAFF_ROLES),
  language: z.nativeEnum(Language).default(Language.ES),
})

const PatchUserBody = z
  .object({
    isActive: z.boolean().optional(),
    role: z.enum(STAFF_ROLES).optional(),
    language: z.nativeEnum(Language).optional(),
  })
  .refine((b) => b.isActive !== undefined || b.role !== undefined || b.language !== undefined, {
    message: 'Provide at least one field to update',
  })

const InviteFamilyBody = z.object({
  email: z.string().email().max(190),
  fullName: z.string().min(1).max(160),
  relation: z.string().max(80).optional(),
  language: z.nativeEnum(Language).default(Language.ES),
})

const UserParam = z.object({ id: z.string().min(1).max(40) })
const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const USER_SELECT = {
  id: true, email: true, fullName: true, role: true, language: true,
  isActive: true, lastLoginAt: true, createdAt: true,
} as const

async function randomPasswordHash(): Promise<string> {
  // Unknowable to anyone: the account is unusable until the invitee sets a
  // password via the emailed link (or forgot-password).
  return hashPassword(generateRefreshToken())
}

export async function userRoutes(app: FastifyInstance): Promise<void> {
  // LIST staff + family accounts in the org.
  app.get(
    '/users',
    { preHandler: [requireAuth, requirePermission('user:read')] },
    async (req) => {
      const orgId = req.user!.orgId
      const users = await prisma.user.findMany({
        where: { orgId },
        orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
        select: USER_SELECT,
      })
      return { data: users }
    },
  )

  // CREATE a staff account + email an invite to set the password.
  app.post(
    '/users',
    { preHandler: [requireAuth, requirePermission('user:write')] },
    async (req, reply) => {
      const body = CreateStaffBody.parse(req.body)
      const actor = req.user!

      const existing = await prisma.user.findFirst({
        where: { orgId: actor.orgId, email: body.email },
        select: { id: true },
      })
      if (existing) throw conflict('A user with that email already exists in this organization')

      const created = await prisma.user.create({
        data: {
          orgId: actor.orgId,
          email: body.email,
          fullName: body.fullName,
          role: body.role,
          language: body.language,
          passwordHash: await randomPasswordHash(),
          isActive: true,
        },
        select: { ...USER_SELECT, orgId: true, passwordHash: true },
      })

      await appendAudit({
        orgId: actor.orgId,
        action: AuditAction.CREATE,
        entityType: 'User',
        entityId: created.id,
        actorUserId: actor.id,
        actorRole: actor.role,
        metadata: { role: body.role }, // never the email/name here
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      let inviteSent = true
      try {
        await sendPasswordLink(created, 'invite')
      } catch (err) {
        inviteSent = false // account exists; they can recover via forgot-password
        logger.error({ err, userId: created.id }, 'account invite email failed')
      }

      const { orgId: _o, passwordHash: _p, ...dto } = created
      return reply.status(201).send({ user: dto, inviteSent })
    },
  )

  // UPDATE a user: activate/deactivate, change role or language.
  app.patch(
    '/users/:id',
    { preHandler: [requireAuth, requirePermission('user:write')] },
    async (req) => {
      const { id } = UserParam.parse(req.params)
      const body = PatchUserBody.parse(req.body)
      const actor = req.user!

      const target = await prisma.user.findFirst({
        where: { id, orgId: actor.orgId },
        select: { id: true, role: true },
      })
      if (!target) throw notFound('User not found')

      // Self-lockout guard: an admin cannot deactivate or demote themselves.
      if (target.id === actor.id) {
        if (body.isActive === false) throw badRequest('You cannot deactivate your own account')
        if (body.role !== undefined && body.role !== actor.role) throw badRequest('You cannot change your own role')
      }

      const updated = await prisma.user.update({
        where: { id },
        data: {
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
          ...(body.role !== undefined ? { role: body.role } : {}),
          ...(body.language !== undefined ? { language: body.language } : {}),
        },
        select: USER_SELECT,
      })

      // Deactivation must also kill live sessions, not just block new logins.
      if (body.isActive === false) {
        await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      }

      await appendAudit({
        orgId: actor.orgId,
        action: AuditAction.UPDATE,
        entityType: 'User',
        entityId: id,
        actorUserId: actor.id,
        actorRole: actor.role,
        metadata: {
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
          ...(body.role !== undefined ? { role: body.role } : {}),
        },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return updated
    },
  )

  // INVITE a family member and LINK them to a specific resident. A FAMILY
  // account never exists without a ResidentAccess row (the scope check depends
  // on it). Reuses an existing FAMILY user for a second relative-of-record.
  app.post(
    '/residents/:residentId/family',
    { preHandler: [requireAuth, requirePermission('user:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = InviteFamilyBody.parse(req.body)
      const actor = req.user!
      await assertResidentInScope(req, residentId)

      const existing = await prisma.user.findFirst({
        where: { orgId: actor.orgId, email: body.email },
        select: { id: true, role: true, isActive: true },
      })

      let userId: string
      let invite = false

      if (existing) {
        // Only a FAMILY account may be linked to (another) resident.
        if (existing.role !== Role.FAMILY) {
          throw conflict('That email already belongs to a non-family account in this organization')
        }
        userId = existing.id
      } else {
        const created = await prisma.user.create({
          data: {
            orgId: actor.orgId,
            email: body.email,
            fullName: body.fullName,
            role: Role.FAMILY,
            language: body.language,
            passwordHash: await randomPasswordHash(),
            isActive: true,
          },
          select: { ...USER_SELECT, orgId: true, passwordHash: true },
        })
        userId = created.id
        invite = true
        try {
          await sendPasswordLink(created, 'invite')
        } catch (err) {
          invite = false
          logger.error({ err, userId }, 'family invite email failed')
        }
      }

      // Idempotent link (unique on userId+residentId).
      const link = await prisma.residentAccess.upsert({
        where: { userId_residentId: { userId, residentId } },
        update: { relation: body.relation ?? undefined },
        create: { userId, residentId, relation: body.relation ?? null },
        select: { id: true },
      })

      await appendAudit({
        orgId: actor.orgId,
        action: AuditAction.CREATE,
        entityType: 'ResidentAccess',
        entityId: link.id,
        actorUserId: actor.id,
        actorRole: actor.role,
        metadata: { residentId, reusedExistingUser: !!existing },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(201).send({ userId, linked: true, inviteSent: invite })
    },
  )
}
