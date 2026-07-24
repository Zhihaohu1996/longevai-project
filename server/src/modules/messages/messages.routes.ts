import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, MessageCategory, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { isResidentScoped } from '../rbac/permissions.js'

/**
 * Family Portal "Message the Care Team" — a per-resident thread between the
 * family and the care team (gerontologist / nursing). Every read/write is
 * resident-scoped (assertResidentInScope), so a family member only ever touches
 * their own relative's thread. `fromStaff` is derived from the caller's role
 * (resident-scoped roles = family side), never trusted from the client.
 *
 * NOT a clinical record: it is prose the two sides exchange. The 48h response
 * SLA is surfaced as `pendingReplySince` (the oldest family message still
 * awaiting a staff reply) so both sides can see what's outstanding.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const PostBody = z.object({
  category: z.nativeEnum(MessageCategory),
  // Trim server-side so a whitespace-only body (which the client blocks) can't
  // slip in via a direct POST and render as a blank bubble / SLA anchor.
  body: z.string().trim().min(1).max(2000),
})

const SELECT = {
  id: true,
  residentId: true,
  fromStaff: true,
  category: true,
  body: true,
  createdAt: true,
  author: { select: { fullName: true, role: true } },
} as const

type MessageRow = Prisma.FamilyMessageGetPayload<{ select: typeof SELECT }>

const toDTO = (m: MessageRow) => ({
  id: m.id,
  residentId: m.residentId,
  fromStaff: m.fromStaff,
  category: m.category,
  body: m.body,
  createdAt: m.createdAt.toISOString(),
  authorName: m.author.fullName,
  authorRole: m.author.role,
})

export async function messageRoutes(app: FastifyInstance): Promise<void> {
  // The resident's message thread, oldest first, plus the oldest family message
  // still awaiting a staff reply (for the 48h SLA display).
  app.get(
    '/residents/:residentId/messages',
    { preHandler: [requireAuth, requirePermission('message:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const rows = await prisma.familyMessage.findMany({
        where: { orgId: user.orgId, residentId },
        orderBy: { createdAt: 'asc' },
        select: SELECT,
      })
      // Oldest family message with no staff message after it → still pending.
      const lastStaffAt = rows.filter((m) => m.fromStaff).at(-1)?.createdAt ?? null
      const pending = rows.find((m) => !m.fromStaff && (!lastStaffAt || m.createdAt > lastStaffAt))
      return { data: rows.map(toDTO), pendingReplySince: pending ? pending.createdAt.toISOString() : null }
    },
  )

  // Post a message / reply. The family categorizes; staff replies carry a
  // category too (the client defaults it to the thread's).
  app.post(
    '/residents/:residentId/messages',
    { preHandler: [requireAuth, requirePermission('message:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = PostBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const created = await prisma.familyMessage.create({
        data: {
          orgId: user.orgId,
          residentId,
          authorUserId: user.id,
          fromStaff: !isResidentScoped(user.role), // family/resident = family side
          category: body.category,
          body: body.body,
        },
        select: SELECT,
      })
      // Audit the exchange as a code path — never the message text.
      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'FamilyMessage',
        entityId: created.id,
        metadata: { residentId, fromStaff: created.fromStaff, category: created.category },
      })
      return reply.status(201).send(toDTO(created))
    },
  )
}
