import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, FinanceKind, FinanceCategory } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { badRequest } from '../../lib/errors.js'
import { centavosToDecimalString, pesosToCentavos } from '../../lib/money.js'
import { requireAuth, requirePermission } from '../rbac/guard.js'
import { buildFinanceSummary, REVENUE_CATEGORIES, EXPENSE_CATEGORIES, type FinanceSummary } from './summary.js'

/**
 * Finance (Financial Control dashboard) — the P&L, margin, cost-per-resident
 * and budget-variance summary DERIVED from the ledger. Money crosses the wire
 * as decimal STRINGS in centavos-precision (BigInt is not JSON-safe); the
 * client formats with money.js formatMXN.
 */

const MonthsQuery = z.object({
  months: z.coerce.number().int().min(1).max(24).default(6),
})

// A positive peso amount as a "1234.56" string (or number). Validated HERE so a
// malformed amount ("1,234.56", "10.999", "", Infinity) is a clean 422 — never
// a 500 from pesosToCentavos throwing RangeError deep inside the handler.
const AmountPesos = z.union([z.string(), z.number()]).refine(
  (v) => {
    try {
      return pesosToCentavos(v) > 0n
    } catch {
      return false
    }
  },
  { message: 'amountPesos must be a positive amount with at most 2 decimals (e.g. "1234.56")' },
)

const EntryBody = z
  .object({
    periodMonth: z.coerce.date(),
    kind: z.nativeEnum(FinanceKind),
    category: z.nativeEnum(FinanceCategory),
    amountPesos: AmountPesos,
    note: z.string().max(255).optional(),
  })
  // A revenue entry must carry a revenue category and an expense entry an expense
  // category — otherwise the P&L kind total and the category breakdown diverge
  // (the entry counts toward one but is invisible in the other).
  .superRefine((val, ctx) => {
    const validCats = val.kind === FinanceKind.REVENUE ? REVENUE_CATEGORIES : EXPENSE_CATEGORIES
    if (!validCats.includes(val.category)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['category'],
        message: `category ${val.category} does not belong to kind ${val.kind}`,
      })
    }
  })

const firstOfMonth = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
const c2s = (c: bigint) => centavosToDecimalString(c)

// BigInt → decimal-string at the JSON edge, walking the summary shape.
function serialize(s: FinanceSummary) {
  return {
    latestMonth: s.latestMonth,
    months: s.months.map((m) => ({
      month: m.month,
      revenue: c2s(m.revenueCentavos),
      expense: c2s(m.expenseCentavos),
      profit: c2s(m.profitCentavos),
      marginPct: m.marginPct,
      byCategory: Object.fromEntries(Object.entries(m.byCategory).map(([k, v]) => [k, c2s(v)])),
    })),
    revenueMix: s.revenueMix.map((i) => ({ category: i.category, amount: c2s(i.amountCentavos), pct: i.pct })),
    costBreakdown: s.costBreakdown.map((i) => ({ category: i.category, amount: c2s(i.amountCentavos), pct: i.pct })),
    kpis: {
      revenue: c2s(s.kpis.revenueCentavos),
      revenuePrev: c2s(s.kpis.revenuePrevCentavos),
      marginPct: s.kpis.marginPct,
      marginPrevPct: s.kpis.marginPrevPct,
      occupancyPct: s.kpis.occupancyPct,
      bedsOccupied: s.kpis.bedsOccupied,
      bedsTotal: s.kpis.bedsTotal,
      costPerResidentDay: c2s(s.kpis.costPerResidentDayCentavos),
    },
    budgetVsActual: s.budgetVsActual.map((b) => ({
      department: b.department,
      budget: c2s(b.budgetCentavos),
      actual: c2s(b.actualCentavos),
      variancePct: b.variancePct,
      status: b.status,
    })),
    totalBudget: c2s(s.totalBudgetCentavos),
    totalActual: c2s(s.totalActualCentavos),
    closedMonths: s.closedMonths,
  }
}

/** True when the month's period has been month-end closed (ledger locked). */
async function isMonthClosed(orgId: string, month: Date): Promise<boolean> {
  const p = await prisma.financePeriod.findUnique({
    where: { orgId_periodMonth: { orgId, periodMonth: month } },
    select: { closedAt: true },
  })
  return !!p?.closedAt
}

export async function financeRoutes(app: FastifyInstance): Promise<void> {
  // The derived financial summary for the last N months (default 6).
  app.get(
    '/finance/summary',
    { preHandler: [requireAuth, requirePermission('finance:read')] },
    async (req) => {
      const user = req.user!
      const { months } = MonthsQuery.parse(req.query)
      // Window: first day of (this month − (months−1)).
      const now = new Date()
      const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1))

      const [entries, budgets, periods] = await Promise.all([
        prisma.financeEntry.findMany({
          where: { orgId: user.orgId, periodMonth: { gte: from } },
          select: { periodMonth: true, kind: true, category: true, amountCentavos: true },
        }),
        prisma.budget.findMany({
          where: { orgId: user.orgId, periodMonth: { gte: from } },
          select: { periodMonth: true, department: true, amountCentavos: true },
        }),
        prisma.financePeriod.findMany({
          where: { orgId: user.orgId, periodMonth: { gte: from } },
          select: { periodMonth: true, bedsTotal: true, bedsOccupied: true, closedAt: true },
        }),
      ])
      return serialize(buildFinanceSummary(entries, budgets, periods))
    },
  )

  // Record a ledger entry (FINANCE / OWNER). Upserts the month+kind+category
  // line is intentionally NOT unique (multiple entries per category allowed),
  // so this always creates. Amount is audited as a code path, not the value.
  app.post(
    '/finance/entries',
    { preHandler: [requireAuth, requirePermission('finance:write')] },
    async (req, reply) => {
      const body = EntryBody.parse(req.body)
      const user = req.user!
      const month = firstOfMonth(body.periodMonth)
      if (await isMonthClosed(user.orgId, month)) throw badRequest('This month is closed; no new ledger entries')
      const created = await prisma.financeEntry.create({
        data: {
          orgId: user.orgId,
          periodMonth: month,
          kind: body.kind,
          category: body.category,
          amountCentavos: pesosToCentavos(body.amountPesos),
          note: body.note,
          createdById: user.id,
        },
        select: { id: true, periodMonth: true, kind: true, category: true, amountCentavos: true },
      })
      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'FinanceEntry',
        entityId: created.id,
        metadata: { kind: body.kind, category: body.category },
      })
      return reply.status(201).send({ ...created, amount: c2s(created.amountCentavos), amountCentavos: undefined })
    },
  )

  // Set/update a department's budget for a month (FINANCE / OWNER). Upsert on the
  // (org, month, department) unique key — budgets are the baseline for variance.
  const BudgetBody = z.object({
    periodMonth: z.coerce.date(),
    department: z.nativeEnum(FinanceCategory).refine((d) => EXPENSE_CATEGORIES.includes(d), 'department must be an expense department'),
    amountPesos: AmountPesos,
  })
  app.post(
    '/finance/budgets',
    { preHandler: [requireAuth, requirePermission('finance:write')] },
    async (req, reply) => {
      const body = BudgetBody.parse(req.body)
      const user = req.user!
      const month = firstOfMonth(body.periodMonth)
      if (await isMonthClosed(user.orgId, month)) throw badRequest('This month is closed; budgets can no longer be edited')
      const b = await prisma.budget.upsert({
        where: { orgId_periodMonth_department: { orgId: user.orgId, periodMonth: month, department: body.department } },
        create: { orgId: user.orgId, periodMonth: month, department: body.department, amountCentavos: pesosToCentavos(body.amountPesos), createdById: user.id },
        update: { amountCentavos: pesosToCentavos(body.amountPesos) },
        select: { id: true, periodMonth: true, department: true, amountCentavos: true },
      })
      await appendAuditFromReq(req, { action: AuditAction.UPDATE, entityType: 'Budget', entityId: b.id, metadata: { department: b.department } })
      return reply.status(200).send({ id: b.id, periodMonth: b.periodMonth, department: b.department, amount: c2s(b.amountCentavos) })
    },
  )

  // Set a month's bed occupancy (feeds occupancy % + cost/resident/day).
  const PeriodBody = z
    .object({
      periodMonth: z.coerce.date(),
      bedsTotal: z.coerce.number().int().min(0).max(10000),
      bedsOccupied: z.coerce.number().int().min(0).max(10000),
    })
    .refine((p) => p.bedsOccupied <= p.bedsTotal, { message: 'bedsOccupied cannot exceed bedsTotal', path: ['bedsOccupied'] })
  app.post(
    '/finance/periods',
    { preHandler: [requireAuth, requirePermission('finance:write')] },
    async (req, reply) => {
      const body = PeriodBody.parse(req.body)
      const user = req.user!
      const month = firstOfMonth(body.periodMonth)
      if (await isMonthClosed(user.orgId, month)) throw badRequest('This month is closed; occupancy can no longer be edited')
      const p = await prisma.financePeriod.upsert({
        where: { orgId_periodMonth: { orgId: user.orgId, periodMonth: month } },
        create: { orgId: user.orgId, periodMonth: month, bedsTotal: body.bedsTotal, bedsOccupied: body.bedsOccupied },
        update: { bedsTotal: body.bedsTotal, bedsOccupied: body.bedsOccupied }, // never touches closedAt
        select: { id: true, periodMonth: true, bedsTotal: true, bedsOccupied: true },
      })
      await appendAuditFromReq(req, { action: AuditAction.UPDATE, entityType: 'FinancePeriod', entityId: p.id, metadata: { bedsTotal: p.bedsTotal, bedsOccupied: p.bedsOccupied } })
      return reply.status(200).send(p)
    },
  )

  // Month-end close: lock a month so no further entries/budgets/occupancy edits.
  // Idempotent — re-closing keeps it closed. Creates an empty period if none yet.
  const CloseBody = z.object({ periodMonth: z.coerce.date() })
  app.post(
    '/finance/periods/close',
    { preHandler: [requireAuth, requirePermission('finance:write')] },
    async (req) => {
      const { periodMonth } = CloseBody.parse(req.body)
      const user = req.user!
      const month = firstOfMonth(periodMonth)
      const p = await prisma.financePeriod.upsert({
        where: { orgId_periodMonth: { orgId: user.orgId, periodMonth: month } },
        create: { orgId: user.orgId, periodMonth: month, bedsTotal: 0, bedsOccupied: 0, closedAt: new Date() },
        update: { closedAt: new Date() },
        select: { id: true, periodMonth: true, closedAt: true },
      })
      await appendAuditFromReq(req, { action: AuditAction.UPDATE, entityType: 'FinancePeriod', entityId: p.id, metadata: { action: 'close', month: p.periodMonth.toISOString().slice(0, 7) } })
      return { id: p.id, periodMonth: p.periodMonth, closedAt: p.closedAt?.toISOString() ?? null }
    },
  )
}
