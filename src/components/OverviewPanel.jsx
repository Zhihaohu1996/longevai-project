import { Users, ShieldAlert, AlertTriangle, Activity, Loader2, CheckCircle2, BedDouble } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useOverview } from '../data/overview'

/**
 * Facility overview — the aggregate payoff of the conflict-detection engine.
 * A compact "command center" strip: headline stats + the residents who need
 * attention right now (worst-first), all from real data. Assumes the API is
 * live; the parent dashboard decides whether to mount it (feature flag).
 */

const RISK_DOT = { RED: 'bg-red-500', YELLOW: 'bg-amber-500', GREEN: 'bg-emerald-500' }

const SEV = {
  CRITICAL: { chip: 'bg-red-50 text-red-700 border-red-200', label: { es: 'Crítica', en: 'Critical' } },
  WARNING: { chip: 'bg-amber-50 text-amber-700 border-amber-200', label: { es: 'Vigilar', en: 'Watch' } },
  INFO: { chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: { es: 'Info', en: 'Info' } },
}

function Tile({ icon: Icon, value, label, tone }) {
  const tones = {
    brand: 'text-brand-primary',
    red: 'text-red-600',
    amber: 'text-amber-600',
    slate: 'text-slate-600',
  }
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/60 px-4 py-3">
      <div className="flex items-center gap-1.5 text-brand-muted">
        <Icon className={`w-3.5 h-3.5 ${tones[tone] ?? tones.slate}`} />
        <span className="text-[10px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${tones[tone] ?? 'text-brand-dark'}`}>{value}</p>
    </div>
  )
}

export default function OverviewPanel() {
  const { t } = useLanguage()
  const { overview, isLoading, isError } = useOverview()

  const Header = (
    <div className="mb-4">
      <h3 className="text-sm font-bold text-brand-dark uppercase tracking-wide">
        {t({ es: 'Panorama del Centro', en: 'Facility Overview' })}
      </h3>
      <p className="text-xs text-brand-muted mt-0.5">
        {t({ es: 'Quién necesita atención ahora — en tiempo real', en: 'Who needs attention now — live' })}
      </p>
    </div>
  )

  if (isLoading) {
    return (
      <div className="glass-card p-5">
        {Header}
        <div className="flex items-center justify-center gap-2 text-brand-muted text-sm py-6">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t({ es: 'Cargando panorama…', en: 'Loading overview…' })}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="glass-card p-5">
        {Header}
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {t({ es: 'No se pudo cargar el panorama.', en: 'Could not load the overview.' })}
        </div>
      </div>
    )
  }

  const { residents, alerts, attention } = overview

  return (
    <div className="glass-card p-5">
      {Header}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Tile icon={Users} tone="brand" value={residents.total} label={t({ es: 'Residentes', en: 'Residents' })} />
        <Tile icon={ShieldAlert} tone="red" value={residents.byRisk.RED} label={t({ es: 'Riesgo alto', en: 'High risk' })} />
        <Tile icon={Activity} tone="slate" value={alerts.active} label={t({ es: 'Alertas activas', en: 'Active alerts' })} />
        <Tile icon={AlertTriangle} tone="amber" value={alerts.bySeverity.CRITICAL} label={t({ es: 'Críticas', en: 'Critical' })} />
      </div>

      {/* Risk mix mini-legend */}
      <div className="flex items-center gap-4 mt-3 text-[11px] text-brand-muted">
        {['RED', 'YELLOW', 'GREEN'].map((r) => (
          <span key={r} className="inline-flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${RISK_DOT[r]}`} />
            {residents.byRisk[r]} {t({ RED: { es: 'rojo', en: 'red' }, YELLOW: { es: 'amarillo', en: 'yellow' }, GREEN: { es: 'verde', en: 'green' } }[r])}
          </span>
        ))}
      </div>

      {/* Needs-attention list */}
      <div className="mt-4">
        <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">
          {t({ es: 'Requieren atención', en: 'Needs attention' })}
        </p>
        {attention.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4" />
            {t({ es: 'Nadie requiere atención en este momento.', en: 'No one needs attention right now.' })}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {attention.map((a) => {
              const sev = SEV[a.severity] ?? SEV.INFO
              return (
                <li
                  key={a.residentId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/60 px-4 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${RISK_DOT[a.riskLevel] ?? 'bg-slate-400'}`} />
                    <span className="text-sm font-semibold text-brand-dark truncate">{a.name}</span>
                    {a.room && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-brand-muted flex-shrink-0">
                        <BedDouble className="w-3 h-3" /> {a.room}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-[11px] text-brand-muted tabular-nums">
                      {a.alertCount} {t({ es: 'alerta(s)', en: 'alert(s)' })}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${sev.chip}`}>
                      {t(sev.label)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
