import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, NoteArea, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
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


      const created = await prisma.note.create({
        data: { orgId: user.orgId, residentId, area: body.area, body: body.body, authorId: user.id },
        select: SELECT,
      })

      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'Note',
        entityId: created.id,
        metadata: { residentId, area: body.area }, // never the note body
      })

      // The same DTO shape the LIST returns, author name included. Sending a
      // hardcoded null here made a note the user had just written come back
      // unsigned, so it rendered as «Sistema» until the next refetch replaced
      // it with their own name — the record appeared to change author.
      const author = await prisma.user.findUnique({
        where: { id: user.id },
        select: { fullName: true },
      })

      return reply.status(201).send({ ...created, authorName: author?.fullName ?? null })
    },
  )
}
