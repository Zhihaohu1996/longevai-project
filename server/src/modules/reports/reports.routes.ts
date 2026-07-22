import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, AlertStatus, Prisma, Role, RiskLevel } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound, badRequest } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { ALERT_SELECT, toAlertDTO } from '../alerts/service.js'
import { latestVitalsPerType } from '../../lib/latest.js'
import { sendMail, listDeliveries, activeMailProvider } from '../../lib/mailer/index.js'
import { renderReportPdf } from '../../lib/pdf/report-pdf.js'
import { buildCopilotContext } from '../copilot/context.js'
import { answerQuestion } from '../copilot/service.js'
import { hasActiveConsent } from '../consents/service.js'
import { ConsentType } from '@prisma/client'

/**
 * Resident report — a point-in-time clinical snapshot assembled from real data
 * (vitals, meal intake, medications, active alerts, risk). The frontend renders
 * it into a printable / downloadable document; this endpoint just returns the
 * structured payload (codes + values, localized at the edge).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const MEALS_RECENT = 12

function ageFrom(birthDate: Date): number {
  const now = new Date()
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear()
  const m = now.getUTCMonth() - birthDate.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < birthDate.getUTCDate())) age -= 1
  return age
}

const SendBody = z.object({
  recipientEmail: z.string().email().max(190).optional(),
  note: z.string().max(500).optional(),
})

const PdfQuery = z.object({ lang: z.enum(['es', 'en']).default('es') })

/** The shared snapshot both the JSON report and the PDF are built from. */
async function assembleReport(orgId: string, residentId: string) {
  const resident = await prisma.resident.findFirst({
    where: { id: residentId, orgId },
    select: {
      id: true, firstName: true, lastName: true, room: true, riskLevel: true,
      birthDate: true, admittedAt: true, isSynthetic: true,
    },
  })
  if (!resident) throw notFound('Resident not found')

  const [vitals, meals, medications, alertRows] = await Promise.all([
    latestVitalsPerType(orgId, residentId),
    prisma.mealAdherence.findMany({
      where: { residentId, orgId },
      orderBy: { date: 'desc' },
      take: MEALS_RECENT,
      select: { date: true, mealType: true, percent: true },
    }),
    prisma.medication.findMany({
      where: { residentId, orgId, isActive: true },
      select: { code: true, name: true, doseMg: true, frequencyPerDay: true, route: true },
    }),
    prisma.alert.findMany({
      where: { residentId, orgId, status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] } },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
      select: ALERT_SELECT,
    }),
  ])

  const avgAdherence =
    meals.length > 0 ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length) : null

  return { resident, vitals, meals, medications, alertRows, avgAdherence }
}

const GENTLE_STATUS: Record<RiskLevel, { es: string; en: string }> = {
  [RiskLevel.GREEN]: { es: 'estable y tranquilo(a)', en: 'stable and settled' },
  [RiskLevel.YELLOW]: { es: 'en seguimiento cercano por el equipo', en: 'under close follow-up by the team' },
  [RiskLevel.RED]: { es: 'bajo atención especial del equipo de cuidado', en: 'receiving special attention from the care team' },
}

/**
 * A FAMILY-SAFE wellbeing summary — the content that goes to a relative. It
 * deliberately never carries raw clinical alerts or values: only identity, a
 * gentle status word, and meal adherence, mirroring the family portal boundary.
 */
function buildFamilySummary(
  r: { firstName: string; lastName: string; room: string | null; riskLevel: RiskLevel },
  mealAvg: number | null,
  lang: 'es' | 'en',
  note?: string,
): { subject: string; text: string } {
  const name = `${r.firstName} ${r.lastName}`
  const status = lang === 'es' ? GENTLE_STATUS[r.riskLevel].es : GENTLE_STATUS[r.riskLevel].en
  const meal = mealAvg != null ? `${mealAvg}%` : lang === 'es' ? 'en registro' : 'being recorded'
  const room = r.room ? (lang === 'es' ? `, habitación ${r.room}` : `, room ${r.room}`) : ''

  if (lang === 'es') {
    return {
      subject: `Resumen de bienestar — ${name}`,
      text: [
        'Estimada familia,',
        '',
        `Le compartimos un resumen del bienestar de ${name}${room}.`,
        `• Estado general: ${status}.`,
        `• Adherencia a comidas (promedio reciente): ${meal}.`,
        note ? `• Nota del equipo: ${note}` : '',
        '',
        `El equipo de LongevAi continúa acompañando a ${r.firstName} con cariño. Para cualquier consulta, puede responder a este correo.`,
        '',
        '— Equipo LongevAi · Amatista Life',
      ].filter((l) => l !== '').join('\n'),
    }
  }
  return {
    subject: `Wellbeing summary — ${name}`,
    text: [
      'Dear family,',
      '',
      `Here is a summary of ${name}'s wellbeing${room}.`,
      `• Overall status: ${status}.`,
      `• Meal adherence (recent average): ${meal}.`,
      note ? `• Note from the team: ${note}` : '',
      '',
      `The LongevAi team continues to care for ${r.firstName}. For any questions, simply reply to this email.`,
      '',
      '— LongevAi Team · Amatista Life',
    ].filter((l) => l !== '').join('\n'),
  }
}

export async function reportRoutes(app: FastifyInstance): Promise<void> {
  // Staff-only: the report carries raw alerts/evidence, vitals values and
  // medication doses — exactly what the family-safe wellness boundary withholds
  // from FAMILY/RESIDENT users (they get GET /residents/:id/wellness instead).
  app.get(
    '/residents/:residentId/report',
    { preHandler: [requireAuth, requirePermission('report:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const { resident, vitals, meals, medications, alertRows, avgAdherence } =
        await assembleReport(user.orgId, residentId)

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.EXPORT,
        entityType: 'ResidentReport',
        entityId: resident.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return {
        generatedAt: new Date(),
        resident: {
          id: resident.id,
          firstName: resident.firstName,
          lastName: resident.lastName,
          room: resident.room,
          riskLevel: resident.riskLevel,
          age: ageFrom(resident.birthDate),
          admittedAt: resident.admittedAt,
          isSynthetic: resident.isSynthetic,
        },
        vitals,
        meals: {
          recent: meals.map((m) => ({
            date: m.date.toISOString().slice(0, 10),
            mealType: m.mealType,
            percent: m.percent,
          })),
          averagePct: avgAdherence,
        },
        medications: medications.map((m) => ({
          code: m.code,
          name: m.name,
          doseMg: new Prisma.Decimal(m.doseMg).toNumber(),
          frequencyPerDay: m.frequencyPerDay,
          route: m.route,
        })),
        alerts: alertRows.map(toAlertDTO),
      }
    },
  )

  // PDF — the same snapshot rendered server-side into a real document (Fase 4).
  // Staff-only; audited as its own EXPORT. Includes the AI clinical summary
  // (consent-gated exactly like the copilot: no INTL_TRANSFER_AI consent means
  // the deterministic explainer writes it — nothing leaves the server).
  app.get(
    '/residents/:residentId/report.pdf',
    { preHandler: [requireAuth, requirePermission('report:read')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { lang } = PdfQuery.parse(req.query)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const { resident, vitals, meals, medications, alertRows, avgAdherence } =
        await assembleReport(user.orgId, residentId)

      // Team notes (same shape the report page shows).
      const noteRows = await prisma.note.findMany({
        where: { residentId, orgId: user.orgId },
        orderBy: { createdAt: 'desc' },
        take: 12,
        select: { area: true, body: true, authorId: true, createdAt: true },
      })
      const authorIds = [...new Set(noteRows.map((n) => n.authorId).filter((x): x is string => !!x))]
      const authors = authorIds.length
        ? await prisma.user.findMany({ where: { id: { in: authorIds } }, select: { id: true, fullName: true } })
        : []
      const nameById = new Map(authors.map((a) => [a.id, a.fullName]))

      // AI narrative through the same consent gate as the copilot.
      const ctx = await buildCopilotContext(user.orgId, lang, residentId)
      const aiTransferBlocked = !(await hasActiveConsent(user.orgId, residentId, ConsentType.INTL_TRANSFER_AI))
      const narrative = await answerQuestion(
        lang === 'es'
          ? 'Redacta un resumen clínico breve del residente para el reporte'
          : 'Draft a brief clinical summary of the resident for the report',
        ctx,
        { aiTransferBlocked },
      )

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.EXPORT,
        entityType: 'ResidentReportPdf',
        entityId: resident.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId, lang },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      const doc = renderReportPdf({
        lang,
        generatedAt: new Date(),
        resident: {
          firstName: resident.firstName,
          lastName: resident.lastName,
          room: resident.room,
          age: ageFrom(resident.birthDate),
          riskLevel: resident.riskLevel,
          admittedAt: resident.admittedAt,
          isSynthetic: resident.isSynthetic,
        },
        narrative: narrative.answer,
        alerts: alertRows.map(toAlertDTO).map((a) => ({
          severity: a.severity,
          title: a.title[lang],
          detail: a.detail[lang],
        })),
        vitals,
        meals: { averagePct: avgAdherence, count: meals.length },
        medications: medications.map((m) => ({
          name: m.name,
          doseMg: new Prisma.Decimal(m.doseMg).toNumber(),
          frequencyPerDay: m.frequencyPerDay,
          route: m.route,
        })),
        notes: noteRows.map((n) => ({
          area: n.area,
          authorName: n.authorId ? nameById.get(n.authorId) ?? null : null,
          createdAt: n.createdAt,
          body: n.body,
        })),
      })

      const safe = `${resident.firstName}-${resident.lastName}`.normalize('NFD').replace(/[^\w-]/g, '')
      void reply
        .header('Content-Type', 'application/pdf')
        .header('Content-Disposition', `inline; filename="reporte-${safe}.pdf"`)
      doc.end()
      return reply.send(doc)
    },
  )

  // SEND — deliver a family-safe wellbeing summary to the resident's relatives
  // (or an explicit recipient). Writes to the outbox until SMTP is configured.
  // Staff-only (report:read): a FAMILY user must not be able to mail summaries
  // to arbitrary addresses.
  app.post(
    '/residents/:residentId/report/send',
    { preHandler: [requireAuth, requirePermission('report:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { recipientEmail, note } = SendBody.parse(req.body ?? {})
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: { id: true, firstName: true, lastName: true, room: true, riskLevel: true },
      })
      if (!resident) throw notFound('Resident not found')

      // Resolve recipients: an explicit address, else EVERY linked family
      // member (each in their own language) — one relative must not silently
      // shadow another. Never send a resident's summary to an unrelated inbox.
      let recipients: Array<{ email: string; lang: 'es' | 'en' }>
      if (recipientEmail) {
        // If the address belongs to a known user, honor THEIR language;
        // otherwise default to the org locale (es-MX), not the sender's UI.
        const known = await prisma.user.findFirst({
          where: { email: recipientEmail, orgId: user.orgId },
          select: { language: true },
        })
        recipients = [{ email: recipientEmail, lang: known?.language === 'EN' ? 'en' : 'es' }]
      } else {
        const links = await prisma.residentAccess.findMany({ where: { residentId }, select: { userId: true } })
        const family = await prisma.user.findMany({
          where: { id: { in: links.map((l) => l.userId) }, orgId: user.orgId, role: Role.FAMILY, isActive: true },
          orderBy: { createdAt: 'asc' },
          select: { email: true, language: true },
        })
        if (family.length === 0) {
          throw badRequest('No family recipient linked to this resident; pass recipientEmail explicitly.')
        }
        recipients = family.map((f) => ({ email: f.email, lang: f.language === 'EN' ? 'en' : 'es' }))
      }

      const meals = await prisma.mealAdherence.findMany({
        where: { residentId, orgId: user.orgId },
        orderBy: { date: 'desc' },
        take: MEALS_RECENT,
        select: { percent: true },
      })
      const mealAvg = meals.length > 0 ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length) : null

      const sent = []
      for (const r of recipients) {
        const { subject, text } = buildFamilySummary(resident, mealAvg, r.lang, note)
        const delivery = await sendMail(
          user.orgId,
          { to: r.email, subject, text, meta: { residentId, kind: 'family-wellbeing' } },
          user.id,
        )

        await appendAudit({
          orgId: user.orgId,
          action: AuditAction.EXPORT,
          entityType: 'ReportDelivery',
          entityId: delivery.id,
          actorUserId: user.id,
          actorRole: user.role,
          // Provider + resident linkage only — the recipient address is
          // itself personal data and lives in the delivery record, not here.
          metadata: { residentId, provider: delivery.provider },
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        })

        // Never expose the server filesystem path to the client.
        sent.push({
          id: delivery.id,
          to: delivery.to,
          subject: delivery.subject,
          status: delivery.status,
          provider: delivery.provider,
          sentAt: delivery.sentAt,
        })
      }

      return { sent }
    },
  )

  // LIST — delivery history for a resident (what was sent, when, to whom).
  app.get(
    '/residents/:residentId/report/deliveries',
    { preHandler: [requireAuth, requirePermission('report:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const deliveries = await listDeliveries(user.orgId, residentId)
      return { provider: activeMailProvider(), deliveries }
    },
  )
}
