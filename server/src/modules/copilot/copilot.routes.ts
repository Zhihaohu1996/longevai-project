import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, ConsentType } from '@prisma/client'
import { appendAudit } from '../../lib/audit.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { hasActiveConsent, allResidentsConsent } from '../consents/service.js'
import { buildCopilotContext } from './context.js'
import { answerQuestion, activeProviderName } from './service.js'
import type { Lang } from './types.js'

/**
 * Copilot — the AI assistant endpoint (roadmap Fase 3). Grounds every answer in
 * live resident/alert data. Gated by `copilot:ask` — a STAFF-ONLY permission:
 * the org-grounded context names every at-risk resident, so FAMILY/RESIDENT
 * (who hold resident:read for their own record) and CHEF must never reach it.
 * Resident scope is still asserted when a question targets one resident.
 *
 * Audited as a READ: we log WHO asked and which provider answered — never the
 * question text or the clinical values (metadata is field-names only).
 */

const AskBody = z.object({
  question: z.string().min(1).max(2000),
  residentId: z.string().min(1).max(40).optional(),
  lang: z.enum(['es', 'en']).optional(),
})

export async function copilotRoutes(app: FastifyInstance): Promise<void> {
  // Lets the frontend show whether the live AI (Claude) or the grounded
  // fallback is answering — no secrets, just the provider name.
  app.get(
    '/copilot/status',
    { preHandler: [requireAuth, requirePermission('copilot:ask')] },
    async () => ({ provider: activeProviderName() }),
  )

  app.post(
    '/copilot/ask',
    { preHandler: [requireAuth, requirePermission('copilot:ask')] },
    async (req) => {
      const { question, residentId, lang } = AskBody.parse(req.body)
      const user = req.user!

      if (residentId) await assertResidentInScope(req, residentId)

      const language: Lang = lang ?? (user.language === 'EN' ? 'en' : 'es')
      const ctx = await buildCopilotContext(user.orgId, language, residentId)

      // LFPDPPP gate: a resident's data may only reach Claude with an active
      // INTL_TRANSFER_AI consent. Resident-scoped → that resident; org-wide →
      // EVERY named resident. Missing consent forces the deterministic path
      // (no external transfer), never an error.
      const aiTransferBlocked = residentId
        ? !(await hasActiveConsent(user.orgId, residentId, ConsentType.INTL_TRANSFER_AI))
        : !(await allResidentsConsent(user.orgId, ConsentType.INTL_TRANSFER_AI))

      const result = await answerQuestion(question, ctx, { aiTransferBlocked })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.READ,
        entityType: 'Copilot',
        entityId: residentId ?? 'org',
        actorUserId: user.id,
        actorRole: user.role,
        // Provider + scope only — never the question or any clinical value.
        // aiTransferBlocked records the LFPDPPP decision (was an external AI
        // transfer withheld for lack of consent) — a compliance-relevant fact.
        metadata: { provider: result.provider, scope: residentId ? 'resident' : 'org', degraded: result.degraded ?? false, aiTransferBlocked },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return {
        answer: result.answer,
        provider: result.provider,
        model: result.model,
        degraded: result.degraded ?? false,
        grounding: {
          residents: ctx.residents.total,
          activeAlerts: ctx.alerts.active,
          criticalAlerts: ctx.alerts.bySeverity.CRITICAL,
        },
      }
    },
  )
}
