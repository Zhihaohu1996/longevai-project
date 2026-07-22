import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, ConsentType } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { consentStatus } from './service.js'

/**
 * Consent capture (LFPDPPP / NOM-024, roadmap Fase 5). Records the resident's
 * legal representative granting each consent type, and supports revocation
 * (ARCO right to withdraw). The INTL_TRANSFER_AI consent additionally gates
 * whether the resident's data may be sent to Anthropic (see copilot service).
 *
 * Read gated by consent:read (clinical staff + CEO); write by consent:write
 * (OWNER + coordinator, who own admissions).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const ConsentParam = z.object({ id: z.string().min(1).max(40) })

const CreateBody = z.object({
  type: z.nativeEnum(ConsentType),
  grantedByName: z.string().min(1).max(160),
  grantedAt: z.coerce.date().optional(),
  documentPath: z.string().max(500).optional(),
})

export async function consentRoutes(app: FastifyInstance): Promise<void> {
  // STATUS — current state of every consent type for a resident.
  app.get(
    '/residents/:residentId/consents',
    { preHandler: [requireAuth, requirePermission('consent:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      return { status: await consentStatus(user.orgId, residentId) }
    },
  )

  // CAPTURE — record a granted consent.
  app.post(
    '/residents/:residentId/consents',
    { preHandler: [requireAuth, requirePermission('consent:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: { id: true },
      })
      if (!resident) throw notFound('Resident not found')

      const created = await prisma.consent.create({
        data: {
          orgId: user.orgId,
          residentId,
          type: body.type,
          grantedAt: body.grantedAt ?? new Date(),
          grantedByName: body.grantedByName,
          documentPath: body.documentPath ?? null,
        },
        select: { id: true, type: true, grantedAt: true, grantedByName: true },
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'Consent',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        // Type + resident linkage only — the signer's name is personal data.
        metadata: { residentId, type: body.type },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(201).send(created)
    },
  )

  // REVOKE — withdraw a previously-granted consent (ARCO).
  app.patch(
    '/consents/:id/revoke',
    { preHandler: [requireAuth, requirePermission('consent:write')] },
    async (req) => {
      const { id } = ConsentParam.parse(req.params)
      const user = req.user!

      const existing = await prisma.consent.findFirst({
        where: { id, orgId: user.orgId },
        select: { id: true, residentId: true, type: true, revokedAt: true },
      })
      if (!existing) throw notFound('Consent not found')

      const updated = await prisma.consent.update({
        where: { id },
        data: { revokedAt: existing.revokedAt ?? new Date() },
        select: { id: true, type: true, revokedAt: true },
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'Consent',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId: existing.residentId, type: existing.type, revoked: true },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return updated
    },
  )
}
