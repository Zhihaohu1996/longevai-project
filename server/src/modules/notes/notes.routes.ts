import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, NoteArea, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'

/**
 * Team notes — a shared, append-only log of cross-discipline observations on a
 * resident (replaces the per-dashboard localStorage notes). Any clinical role
 * may add one tagged with their area; everyone on the care team reads them.
 * Free text as entered; never edited or deleted (clinical history).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const ListQuery = z.object({
  area: z.nativeEnum(NoteArea).optional(),
  take: z.coerce.number().int().min(1).max(200).default(50),
})
const CreateBody = z.object({
  area: z.nativeEnum(NoteArea).default(NoteArea.GENERAL),
  body: z.string().min(1).max(4000),
})

const SELECT = { id: true, residentId: true, area: true, body: true, authorId: true, createdAt: true } as const
type Row = Prisma.NoteGetPayload<{ select: typeof SELECT }>

export async function noteRoutes(app: FastifyInstance): Promise<void> {
  // LIST — newest first, optional area filter, with author display names.
  app.get(
    '/residents/:residentId/notes',
    { preHandler: [requireAuth, requirePermission('note:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { area, take } = ListQuery.parse(req.query)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const rows = await prisma.note.findMany({
        where: { residentId, orgId: user.orgId, ...(area ? { area } : {}) },
        orderBy: { createdAt: 'desc' },
        take,
        select: SELECT,
      })

      const ids = [...new Set(rows.map((r) => r.authorId).filter((x): x is string => !!x))]
      const authors = ids.length
        ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, fullName: true } })
        : []
      const nameById = new Map(authors.map((a) => [a.id, a.fullName]))

      return { data: rows.map((r: Row) => ({ ...r, authorName: r.authorId ? nameById.get(r.authorId) ?? null : null })) }
    },
  )

  // ADD — append a note.
  app.post(
    '/residents/:residentId/notes',
    { preHandler: [requireAuth, requirePermission('note:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({ where: { id: residentId, orgId: user.orgId }, select: { id: true } })
      if (!resident) throw notFound('Resident not found')

      const created = await prisma.note.create({
        data: { orgId: user.orgId, residentId, area: body.area, body: body.body, authorId: user.id },
        select: SELECT,
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'Note',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId, area: body.area }, // never the note body
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(201).send({ ...created, authorName: null })
    },
  )
}
