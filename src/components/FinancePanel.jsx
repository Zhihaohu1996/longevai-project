import { Wallet, Loader2, Database, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { useLanguage } from '../i18n/LanguageContext'
import { useFinanceSummary } from '../data/finance'
import { formatMXN, formatMXNCompact } from '../lib/money'

const CAT_LABEL = {
  RESIDENT_FEES: { es: 'Cuotas de residentes', en: 'Resident fees' },
  SUBSIDIES: { es: 'Subsidios', en: 'Subsidies' },
  ACTIVITIES: { es: 'Actividades', en: 'Activities' },
  OTHER_REVENUE: { es: 'Otros', en: 'Other' },
  CLINICAL: { es: 'Personal clínico', en: 'Clinical staff' },
  NUTRITION: { es: 'Nutrición y cocina', en: 'Nutrition & kitchen' },
  THERAPY: { es: 'Terapias', en: 'Therapies' },
  ADMIN: { es: 'Administración', en: 'Administration' },
  FACILITIES: { es: 'Instalaciones', en: 'Facilities' },
}
const STATUS_STYLE = {
  NORMAL: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700',
  WATCH: 'bg-amber-500/10 border-amber-500/30 text-amber-700',
  ALERT: 'bg-red-500/10 border-red-500/40 text-red-700',
}
const STATUS_DOT = { NORMAL: 'bg-emerald-500', WATCH: 'bg-amber-500', ALERT: 'bg-red-500' }
const STATUS_LABEL = {
  NORMAL: { es: 'Normal', en: 'Normal' },
  WATCH: { es: 'Vigilar', en: 'Watch' },
  ALERT: { es: 'Alerta', en: 'Alert' },
}
const MARGIN_TARGET = 15 // % operating-margin target (our default — leadership pins no numeric margin)
const TOOLTIP_STYLE = { fontSize: 12, background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 12 }

function DeltaChip({ delta, suffix, lang }) {
  const up = delta > 0.05
  const down = delta < -0.05
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus
  return (
    <span className={`text-[10px] font-semibold flex items-center gap-1 ${up ? 'text-emerald-600' : down ? 'text-red-600' : 'text-brand-muted'}`}>
      <Icon className="w-3 h-3" />
      {delta > 0 ? '+' : ''}{delta.toLocaleString(lang === 'es' ? 'es-MX' : 'en-US', { maximumFractionDigits: 1 })}{suffix}
    </span>
  )
}

/**
 * The Financial Control panel — real P&L, operating margin, occupancy,
 * cost-per-resident and budget-vs-actual variance, all DERIVED from the finance
 * ledger (MXN centavos). The real counterpart of the mock KPI/P&L/budget cards.
 */
export default function FinancePanel() {
  const { t, lang } = useLanguage()
  const { summary, isLoading, isError } = useFinanceSummary()
  const k = summary.kpis

  const revenueDelta = Number(k.revenue) - Number(k.revenuePrev)
  const pnl = summary.months.map((m) => ({
    month: m.month.slice(5), // MM
    revenue: Number(m.revenue),
    expense: Number(m.expense),
  }))

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <Wallet className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Control financiero — datos reales', en: 'Financial control — live data' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'P&L, margen y varianza presupuestal derivados del libro contable', en: 'P&L, margin & budget variance derived from the ledger' })}
            </p>
          </div>
        </div>
        {!isLoading && !isError && summary.latestMonth && (
          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-brand-accent/10 border border-brand-accent/20 text-brand-accent">
            {summary.latestMonth}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="h-40 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar la información financiera real. Reintente más tarde.', en: 'Could not load the live financials. Retry later.' })}
        </p>
      ) : summary.months.length === 0 ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin registros financieros aún.', en: 'No financial records yet.' })}</p>
      ) : (
        <div className="space-y-4">
          {/* KPI tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
              <p className="text-[10px] text-brand-muted">{t({ es: 'Ingresos del mes', en: 'Monthly revenue' })}</p>
              <p className="text-sm font-bold text-brand-dark">{formatMXNCompact(k.revenue, lang)}</p>
              <DeltaChip delta={revenueDelta} suffix="" lang={lang} />
            </div>
            <div className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
              <p className="text-[10px] text-brand-muted">{t({ es: 'Margen operativo', en: 'Operating margin' })}</p>
              <p className="text-sm font-bold text-brand-dark">{k.marginPct}%<span className="text-[10px] font-normal text-brand-muted"> · {t({ es: 'meta', en: 'target' })} {MARGIN_TARGET}%</span></p>
              <DeltaChip delta={k.marginPct - k.marginPrevPct} suffix=" pts" lang={lang} />
            </div>
            <div className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
              <p className="text-[10px] text-brand-muted">{t({ es: 'Ocupación', en: 'Occupancy' })}</p>
              <p className="text-sm font-bold text-brand-dark">{k.occupancyPct}%</p>
              <p className="text-[10px] text-brand-muted">{k.bedsOccupied}/{k.bedsTotal} {t({ es: 'camas', en: 'beds' })}</p>
            </div>
            <div className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
              <p className="text-[10px] text-brand-muted">{t({ es: 'Costo/residente/día', en: 'Cost/resident/day' })}</p>
              <p className="text-sm font-bold text-brand-dark">{formatMXN(k.costPerResidentDay, lang)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* P&L: revenue vs expense over the window */}
            <div>
              <p className="text-[11px] font-semibold text-brand-dark mb-1">{t({ es: 'Ingresos vs. costos (6 meses)', en: 'Revenue vs. costs (6 months)' })}</p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pnl} margin={{ top: 6, right: 8, left: -6, bottom: 0 }} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 9 }} stroke="#94a3b8" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatMXNCompact(v, lang)} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="revenue" name={t({ es: 'Ingresos', en: 'Revenue' })} fill="#0E8C7E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name={t({ es: 'Costos', en: 'Costs' })} fill="#C8923A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Budget vs actual by department */}
            <div>
              <p className="text-[11px] font-semibold text-brand-dark mb-1">{t({ es: 'Presupuesto vs. real por departamento', en: 'Budget vs. actual by department' })}</p>
              <div className="space-y-1">
                {summary.budgetVsActual.map((b) => (
                  <div key={b.department} className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${STATUS_STYLE[b.status]}`}>
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_DOT[b.status]}`} />
                    <span className="text-xs font-medium text-brand-dark flex-1 min-w-0 truncate">{t(CAT_LABEL[b.department] ?? { es: b.department, en: b.department })}</span>
                    <span className="text-[10px] text-brand-muted">{formatMXNCompact(b.actual, lang)} / {formatMXNCompact(b.budget, lang)}</span>
                    <span className="text-xs font-bold min-w-[52px] text-right">
                      {b.variancePct == null
                        ? t({ es: 's/ppto', en: 'no budget' })
                        : `${b.variancePct > 0 ? '+' : ''}${b.variancePct}%`}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-brand-muted mt-1.5 text-right">
                {t({ es: 'Total real', en: 'Total actual' })}: <span className="font-bold text-brand-dark">{formatMXNCompact(summary.totalActual, lang)}</span> / {formatMXNCompact(summary.totalBudget, lang)}
              </p>
            </div>
          </div>

          {/* Revenue mix + cost breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-semibold text-brand-dark mb-1">{t({ es: 'Composición de ingresos', en: 'Revenue composition' })}</p>
              <div className="space-y-1">
                {summary.revenueMix.map((i) => (
                  <div key={i.category} className="flex items-center gap-2 text-xs">
                    <span className="text-brand-dark flex-1 truncate">{t(CAT_LABEL[i.category] ?? { es: i.category, en: i.category })}</span>
                    <span className="text-brand-muted">{formatMXNCompact(i.amount, lang)}</span>
                    <span className="font-bold text-brand-accent min-w-[42px] text-right">{i.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-brand-dark mb-1">{t({ es: 'Desglose de costos', en: 'Cost breakdown' })}</p>
              <div className="space-y-1">
                {summary.costBreakdown.map((i) => (
                  <div key={i.category} className="flex items-center gap-2 text-xs">
                    <span className="text-brand-dark flex-1 truncate">{t(CAT_LABEL[i.category] ?? { es: i.category, en: i.category })}</span>
                    <span className="text-brand-muted">{formatMXNCompact(i.amount, lang)}</span>
                    <span className="font-bold text-brand-dark min-w-[42px] text-right">{i.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
