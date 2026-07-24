import { useState } from 'react'
import { ShieldAlert, AlertTriangle, Info, Check, Loader2, BellOff, ScanSearch } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import { useAlerts, useAcknowledgeAlert, useEvaluateResident } from '../data/alerts'

/**
 * Cross-role alerts panel. Renders the SAME live list the geriatrician, the
 * nurse and the CEO all read — a conflict the rule engine flags for one resident
 * surfaces here, on every clinical panel. Assumes the alerts API is live; the
 * parent dashboard decides whether to mount it (feature flag), mirroring how the
 * other migrated sections are gated.
 */

// Leadership's alert traffic-light: green (info) / yellow (watch) / red (critical).
const SEVERITY = {
  CRITICAL: { Icon: ShieldAlert, badge: 'bg-red-50 text-red-700 border-red-200', bar: 'bg-red-500', label: { es: 'Crítica', en: 'Critical' } },
  WARNING: { Icon: AlertTriangle, badge: 'bg-amber-50 text-amber-700 border-amber-200', bar: 'bg-amber-500', label: { es: 'Vigilar', en: 'Watch' } },
  INFO: { Icon: Info, badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', label: { es: 'Información', en: 'Info' } },
}

const STATUS_LABEL = {
  OPEN: { es: 'Abierta', en: 'Open' },
  ACKNOWLEDGED: { es: 'Reconocida', en: 'Acknowledged' },
  RESOLVED: { es: 'Resuelta', en: 'Resolved' },
  DISMISSED: { es: 'Descartada', en: 'Dismissed' },
}

function Shell({ children }) {
  return <div className="glass-card p-5">{children}</div>
}

export default function AlertsPanel({ residentIds = null }) {
  const { t, lang } = useLanguage()
  const { has } = useAuth()
  const { alerts, isLoading, isError } = useAlerts()
  const ack = useAcknowledgeAlert()
  const evaluate = useEvaluateResident()
  const canWrite = has('alert:write')
  const [checking, setChecking] = useState(false)
  const canCheck = canWrite && Array.isArray(residentIds) && residentIds.length > 0

  const runCheck = async () => {
    if (!canCheck) return
    setChecking(true)
    try {
      // Evaluate each resident; the engine dedups so this is safe to re-run.
      for (const id of residentIds) {
        try {
          await evaluate.mutateAsync(id)
        } catch {
          // one resident failing shouldn't abort the sweep
        }
      }
    } finally {
      setChecking(false)
    }
  }

  const fmtTime = (iso) =>
    new Date(iso).toLocaleString(lang === 'es' ? 'es-MX' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  const Header = (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div>
        <h3 className="text-sm font-bold text-brand-dark uppercase tracking-wide">
          {t({ es: 'Alertas de Coordinación', en: 'Coordination Alerts' })}
        </h3>
        <p className="text-xs text-brand-muted mt-0.5">
          {t({ es: 'Conflictos detectados para revisión del equipo', en: 'Detected conflicts for team review' })}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {canCheck && (
          <button
            onClick={runCheck}
            disabled={checking}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
              bg-brand-primary/10 border border-brand-primary/25 text-brand-primary hover:bg-brand-primary/20 disabled:opacity-50 transition-colors"
          >
            {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanSearch className="w-3.5 h-3.5" />}
            {checking ? t({ es: 'Analizando…', en: 'Checking…' }) : t({ es: 'Buscar conflictos', en: 'Check conflicts' })}
          </button>
        )}
        {alerts.length > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold tabular-nums">
            {alerts.length}
          </span>
        )}
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <Shell>
        {Header}
        <div className="flex items-center gap-2 text-brand-muted text-sm py-6 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t({ es: 'Cargando alertas…', en: 'Loading alerts…' })}
        </div>
      </Shell>
    )
  }

  if (isError) {
    return (
      <Shell>
        {Header}
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {t({ es: 'No se pudieron cargar las alertas.', en: 'Could not load alerts.' })}
        </div>
      </Shell>
    )
  }

  if (alerts.length === 0) {
    return (
      <Shell>
        {Header}
        <div className="flex flex-col items-center gap-2 text-brand-muted text-sm py-8">
          <BellOff className="w-6 h-6 opacity-40" />
          {t({ es: 'Sin alertas activas.', en: 'No active alerts.' })}
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      {Header}
      <ul className="flex flex-col gap-3">
        {alerts.map((a) => {
          const sev = SEVERITY[a.severity] ?? SEVERITY.INFO
          const busy = ack.isPending && ack.variables?.id === a.id
          return (
            <li
              key={a.id}
              className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-white/60 pl-4 pr-4 py-3"
            >
              <span className={`absolute left-0 top-0 bottom-0 w-1 ${sev.bar}`} />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${sev.badge}`}>
                    <sev.Icon className="w-3 h-3" />
                    {t(sev.label)}
                  </span>
                  <span className="text-xs text-slate-500">
                    {t(STATUS_LABEL[a.status] ?? { es: a.status, en: a.status })}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap">{fmtTime(a.createdAt)}</span>
              </div>

              <p className="mt-2 text-sm font-semibold text-brand-dark">{a.residentName}</p>
              <p className="text-sm text-slate-700">{t(a.title)}</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{t(a.detail)}</p>

              {canWrite && (a.status === 'OPEN' || a.status === 'ACKNOWLEDGED') && (
                <div className="mt-3 flex items-center gap-2">
                  {a.status === 'OPEN' && (
                    <button
                      disabled={busy}
                      onClick={() => ack.mutate({ id: a.id, status: 'ACKNOWLEDGED' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                        bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t({ es: 'Reconocer', en: 'Acknowledge' })}
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => ack.mutate({ id: a.id, status: 'RESOLVED' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                      bg-brand-accent/10 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/20 disabled:opacity-50 transition-colors"
                  >
                    {t({ es: 'Resolver', en: 'Resolve' })}
                  </button>
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </Shell>
  )
}
