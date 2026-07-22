import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, AlertStatus, Prisma, Role, RiskLevel } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound, badRequest } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { ALERT_SELECT, toAlertDTO } from '../alerts/service.js'
import { sendMail, listDeliveries, activeMailProvider } from '../../lib/mailer/index.js'

/**
 * Resident report — a point-in-time clinical snapshot assembled from real data
 * (vitals, meal intake, medications, active alerts, risk). The frontend renders
 * it into a printable / downloadable document; this endpoint just returns the
 * structured payload (codes + values, localized at the edge).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const VITALS_SCAN = 60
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
  app.get(
    '/residents/:residentId/report',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: {
          id: true, firstName: true, lastName: true, room: true, riskLevel: true,
          birthDate: true, admittedAt: true, isSynthetic: true,
        },
      })
      if (!resident) throw notFound('Resident not found')

      const [vitalRows, meals, medications, alertRows] = await Promise.all([
        prisma.vitalSign.findMany({
          where: { residentId, orgId: user.orgId },
          orderBy: { measuredAt: 'desc' },
          take: VITALS_SCAN,
          select: { type: true, value: true, unit: true, measuredAt: true },
        }),
        prisma.mealAdherence.findMany({
          where: { residentId, orgId: user.orgId },
          orderBy: { date: 'desc' },
          take: MEALS_RECENT,
          select: { date: true, mealType: true, percent: true },
        }),
        prisma.medication.findMany({
          where: { residentId, orgId: user.orgId, isActive: true },
          select: { code: true, name: true, doseMg: true, frequencyPerDay: true, route: true },
        }),
        prisma.alert.findMany({
          where: { residentId, orgId: user.orgId, status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] } },
          orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
          select: ALERT_SELECT,
        }),
      ])

      // Latest reading per vital type.
      const latest = new Map<string, (typeof vitalRows)[number]>()
      for (const v of vitalRows) if (!latest.has(v.type)) latest.set(v.type, v)
      const vitals = [...latest.values()].map((v) => ({
        type: v.type,
        value: v.value.toNumber(),
        unit: v.unit,
        measuredAt: v.measuredAt,
      }))

      const avgAdherence =
        meals.length > 0
          ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length)
          : null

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

  // SEND — deliver a family-safe wellbeing summary to the resident's relatives
  // (or an explicit recipient). Writes to the outbox until SMTP is configured.
  app.post(
    '/residents/:residentId/report/send',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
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

      // Resolve the recipient: an explicit address, else the linked family
      // members. Never send a resident's summary to an unrelated inbox.
      let toEmail = recipientEmail
      let lang: 'es' | 'en' = user.language === 'EN' ? 'en' : 'es'
      if (!toEmail) {
        const links = await prisma.residentAccess.findMany({ where: { residentId }, select: { userId: true } })
        const family = await prisma.user.findMany({
          where: { id: { in: links.map((l) => l.userId) }, orgId: user.orgId, role: Role.FAMILY, isActive: true },
          select: { email: true, language: true },
        })
        if (family.length === 0) {
          throw badRequest('No family recipient linked to this resident; pass recipientEmail explicitly.')
        }
        toEmail = family[0]!.email
        lang = family[0]!.language === 'EN' ? 'en' : 'es'
      }

      const meals = await prisma.mealAdherence.findMany({
        where: { residentId, orgId: user.orgId },
        orderBy: { date: 'desc' },
        take: MEALS_RECENT,
        select: { percent: true },
      })
      const mealAvg = meals.length > 0 ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length) : null

      const { subject, text } = buildFamilySummary(resident, mealAvg, lang, note)
      const delivery = await sendMail(
        user.orgId,
        { to: toEmail, subject, text, meta: { residentId, kind: 'family-wellbeing' } },
        user.id,
      )

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.EXPORT,
        entityType: 'ReportDelivery',
        entityId: delivery.id,
        actorUserId: user.id,
        actorRole: user.role,
        // Recipient + provider only — never the summary contents.
        metadata: { residentId, to: toEmail, provider: delivery.provider },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return delivery
    },
  )

  // LIST — delivery history for a resident (what was sent, when, to whom).
  app.get(
    '/residents/:residentId/report/deliveries',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const deliveries = await listDeliveries(user.orgId, residentId)
      return { provider: activeMailProvider(), deliveries }
    },
  )
}
