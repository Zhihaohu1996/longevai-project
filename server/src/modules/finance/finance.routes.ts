import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, FinanceKind, FinanceCategory } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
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
  }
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
          select: { periodMonth: true, bedsTotal: true, bedsOccupied: true },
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
      const created = await prisma.financeEntry.create({
        data: {
          orgId: user.orgId,
          periodMonth: firstOfMonth(body.periodMonth),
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
}
