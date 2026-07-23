import { useState } from 'react'
import { CalendarRange, CheckCircle2, Clock, Circle, AlertCircle, FileText, Loader2, Database } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidents } from '../data/nursing'
import { useResidentCareCycle } from '../data/carecycle'

// Progress-bar ticks the dashboards already show (W1/W4/W8/W12/W16).
const TICKS = [1, 4, 8, 12, 16]

const STATUS_META = {
  done: { icon: CheckCircle2, cls: 'text-emerald-600', badge: { es: 'Completado', en: 'Completed' } },
  current: { icon: Clock, cls: 'text-brand-accent', badge: { es: 'En curso', en: 'In progress' } },
  overdue: { icon: AlertCircle, cls: 'text-red-600', badge: { es: 'Vencido', en: 'Overdue' } },
  upcoming: { icon: Circle, cls: 'text-brand-muted', badge: { es: 'Próximo', en: 'Upcoming' } },
}

/**
 * REAL 16-week care cycle ("Modelo Plenitud") — current week, phase and
 * milestone status all derived server-side from the cycle start date. The real
 * counterpart of the scattered `week/16` mock counters.
 *
 * Pass `residentId` to embed it for an already-selected resident (no picker);
 * omit it for a standalone panel with its own real-resident selector.
 */
export default function CareCyclePanel({ residentId: fixedId = null }) {
  const { t, lang } = useLanguage()
  const { residents, isLoading: residentsLoading } = useResidents()
  const [selected, setSelected] = useState('')
  const standalone = !fixedId
  const residentId = fixedId || selected || residents[0]?.id || null
  const loc = lang === 'es' ? 'es-MX' : 'en-US'

  const { cycle, isLoading, isError } = useResidentCareCycle(residentId)
  // A disabled query (roster still loading → residentId null) reports
  // isLoading=false; gate on the roster too or the panel flashes 'no cycle'.
  const loading = residentsLoading || !residentId || isLoading

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <CalendarRange className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Ciclo de 16 semanas — datos reales', en: '16-week cycle — live data' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Modelo Plenitud — semana y fase derivadas del inicio del ciclo', en: 'Modelo Plenitud — week & phase derived from the cycle start' })}
            </p>
          </div>
        </div>
        {standalone && (
          <select
            value={residentId ?? ''}
            onChange={(e) => setSelected(e.target.value)}
            className="glass-input text-xs text-brand-dark px-3 py-1.5 rounded-lg"
          >
            {residents.map((r) => (
              <option key={r.id} value={r.id}>{r.name}{r.room !== '—' ? ` · ${r.room}` : ''}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="h-32 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar el ciclo real. Reintente más tarde.', en: 'Could not load the live cycle. Retry later.' })}
        </p>
      ) : !cycle ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">
          {t({ es: 'Este residente no tiene un ciclo activo.', en: 'This resident has no active cycle.' })}
        </p>
      ) : (
        <div className="space-y-4">
          {/* Week + phase headline */}
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-2xl font-bold text-brand-dark leading-none">
                {t({ es: 'Semana', en: 'Week' })} {cycle.currentWeek}<span className="text-sm font-normal text-brand-muted">/{cycle.lengthWeeks}</span>
              </p>
              <p className="text-[11px] text-brand-muted mt-1">
                {t({ es: 'Fase', en: 'Phase' })} {cycle.phase.index}/4 · <span className="font-semibold text-brand-accent">{t(cycle.phase.label)}</span>
                {cycle.weeksRemaining > 0 && <> · {cycle.weeksRemaining} {t({ es: 'semanas restantes', en: 'weeks left' })}</>}
              </p>
            </div>
            <span className="text-sm font-bold text-brand-accent">{cycle.progressPercent}%</span>
          </div>

          {/* Progress bar with week ticks */}
          <div>
            <div className="h-2.5 rounded-full bg-brand-primary/10 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-accent to-brand-primary transition-all" style={{ width: `${cycle.progressPercent}%` }} />
            </div>
            <div className="flex justify-between mt-1">
              {TICKS.map((w) => (
                <span key={w} className={`text-[9px] ${w <= cycle.currentWeek ? 'text-brand-accent font-semibold' : 'text-brand-muted'}`}>W{w}</span>
              ))}
            </div>
          </div>

          {/* Report readiness (Week 8 / Week 16 integral reports) */}
          <div className="flex flex-wrap gap-2">
            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-semibold ${cycle.reports.w8Ready ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700' : 'bg-white/40 border-white/60 text-brand-muted'}`}>
              <FileText className="w-3 h-3" />
              {t({ es: 'Reporte S8', en: 'Week 8 report' })}: {cycle.reports.w8Ready ? t({ es: 'disponible', en: 'ready' }) : t({ es: 'pendiente', en: 'pending' })}
            </span>
            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-semibold ${cycle.reports.w16Ready ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700' : 'bg-white/40 border-white/60 text-brand-muted'}`}>
              <FileText className="w-3 h-3" />
              {t({ es: 'Reporte S16', en: 'Week 16 report' })}: {cycle.reports.w16Ready ? t({ es: 'disponible', en: 'ready' }) : t({ es: 'pendiente', en: 'pending' })}
            </span>
          </div>

          {/* Milestone timeline */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-brand-dark">{t({ es: 'Hitos del ciclo', en: 'Cycle milestones' })}</p>
            {cycle.milestones.map((m) => {
              const meta = STATUS_META[m.status] ?? STATUS_META.upcoming
              const Icon = meta.icon
              return (
                <div key={m.id} className="flex items-start gap-3 rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                  <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${meta.cls}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-bold ${m.category === 'major' ? 'text-brand-accent' : 'text-brand-muted'}`}>{t({ es: 'Sem.', en: 'Wk' })} {m.week}</span>
                      <span className="text-xs font-semibold text-brand-dark">{t(m.title)}</span>
                      <span className={`ml-auto text-[9px] font-semibold ${meta.cls}`}>{t(meta.badge)}</span>
                    </div>
                    <p className="text-[10px] text-brand-muted mt-0.5">{t(m.detail)}</p>
                    {m.completedAt && (
                      <p className="text-[9px] text-emerald-600 mt-0.5">{t({ es: 'Completado', en: 'Completed' })} {new Date(m.completedAt).toLocaleDateString(loc, { month: 'short', day: 'numeric' })}</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
