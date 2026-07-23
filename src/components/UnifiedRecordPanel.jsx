import { useState } from 'react'
import { FolderOpen, Loader2, Database, ShieldCheck, ShieldOff, BellRing, Utensils } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidents } from '../data/nursing'
import { useResidentReport } from '../data/report'
import { useLatestAssessments } from '../data/assessments'
import { useResidentConsents } from '../data/consents'
import { useAlerts } from '../data/alerts'

const RISK_STYLE = {
  GREEN: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700',
  YELLOW: 'bg-amber-500/10 border-amber-500/30 text-amber-700',
  RED: 'bg-red-500/10 border-red-500/30 text-red-700',
}
const RISK_LABEL = {
  GREEN: { es: 'Riesgo bajo', en: 'Low risk' },
  YELLOW: { es: 'Riesgo medio', en: 'Medium risk' },
  RED: { es: 'Riesgo alto', en: 'High risk' },
}
const CONSENT_LABEL = {
  PRIVACY_NOTICE: { es: 'Aviso de privacidad', en: 'Privacy notice' },
  DATA_PROCESSING: { es: 'Tratamiento de datos', en: 'Data processing' },
  INTL_TRANSFER_AI: { es: 'Transferencia IA', en: 'AI transfer' },
}
const SCALE_TILES = [
  { type: 'BARTHEL', label: 'Barthel', max: '/100' },
  { type: 'GDS', label: 'GDS', max: '/15' },
  { type: 'WHOQOL', label: 'WHOQOL', max: '/100' },
  { type: 'TUG', label: 'TUG', max: ' s' },
]

/**
 * REAL unified resident record — demographics, risk, latest scale scores,
 * meal adherence, open alerts and consent status read from the same DB the
 * report/copilot consume. The real counterpart of the mock 360° hero card.
 */
export default function UnifiedRecordPanel() {
  const { t, lang } = useLanguage()
  const { residents, isLoading: residentsLoading } = useResidents()
  const [selected, setSelected] = useState('')
  const residentId = selected || residents[0]?.id || null
  const loc = lang === 'es' ? 'es-MX' : 'en-US'

  const { report, isLoading: reportLoading, isError: reportError } = useResidentReport(residentId)
  const { latest: scales, isLoading: scalesLoading } = useLatestAssessments(residentId)
  const { status: consents } = useResidentConsents(residentId)
  // Server-side resident filter — the org-wide first page is capped at scale.
  const { alerts: openAlerts, isLoading: alertsLoading } = useAlerts({ residentId, enabled: !!residentId })

  const r = report?.resident
  const critical = openAlerts.filter((a) => a.severity === 'CRITICAL').length
  // Disabled queries (roster still loading) report isLoading=false — gate on
  // the roster too or the panel flashes 'no record' before data exists.
  const loading = residentsLoading || !residentId || reportLoading || scalesLoading || alertsLoading

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <FolderOpen className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Expediente unificado — datos reales', en: 'Unified record — live data' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Mismo expediente que el reporte clínico y el Copiloto', en: 'Same record the clinical report and Copilot read' })}
            </p>
          </div>
        </div>
        <select
          value={residentId ?? ''}
          onChange={(e) => setSelected(e.target.value)}
          className="glass-input text-xs text-brand-dark px-3 py-1.5 rounded-lg"
        >
          {residents.map((res) => (
            <option key={res.id} value={res.id}>{res.name}{res.room !== '—' ? ` · ${res.room}` : ''}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-32 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : reportError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar el expediente real. Reintente más tarde.', en: 'Could not load the live record. Retry later.' })}
        </p>
      ) : !r ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin expediente disponible.', en: 'No record available.' })}</p>
      ) : (
        <div className="space-y-4">
          {/* Identity + risk + alerts strip */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[180px]">
              <p className="text-lg font-bold text-brand-dark">{r.firstName} {r.lastName}</p>
              <p className="text-[11px] text-brand-muted">
                {/* admittedAt is date-only (UTC midnight) — force UTC to avoid a day/month shift west of Greenwich */}
                {t({ es: 'Hab.', en: 'Rm' })} {r.room ?? '—'} · {r.age} {t({ es: 'años', en: 'yrs' })} · {t({ es: 'Ingreso', en: 'Admitted' })} {new Date(r.admittedAt).toLocaleDateString(loc, { month: 'short', year: 'numeric', timeZone: 'UTC' })}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full border text-[10px] font-bold uppercase ${RISK_STYLE[r.riskLevel] ?? RISK_STYLE.GREEN}`}>
              {t(RISK_LABEL[r.riskLevel] ?? RISK_LABEL.GREEN)}
            </span>
            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-bold ${critical > 0 ? RISK_STYLE.RED : openAlerts.length > 0 ? RISK_STYLE.YELLOW : RISK_STYLE.GREEN}`}>
              <BellRing className="w-3 h-3" />
              {openAlerts.length} {openAlerts.length === 1
                ? t({ es: 'alerta activa', en: 'active alert' })
                : t({ es: 'alertas activas', en: 'active alerts' })}
            </span>
            {report.meals?.averagePct != null && (
              <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-bold ${report.meals.averagePct >= 70 ? RISK_STYLE.GREEN : RISK_STYLE.YELLOW}`}>
                <Utensils className="w-3 h-3" />
                {report.meals.averagePct}% {t({ es: 'ingesta', en: 'intake' })}
              </span>
            )}
          </div>

          {/* Latest scale scores */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {SCALE_TILES.map((s) => {
              const row = scales[s.type]
              return (
                <div key={s.type} className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                  <p className="text-[10px] text-brand-muted">{s.label}</p>
                  {row ? (
                    <>
                      <p className="text-sm font-bold text-brand-dark">{row.score}<span className="text-[10px] font-normal text-brand-muted">{s.max}</span></p>
                      <p className="text-[9px] text-brand-muted">{new Date(row.assessedAt).toLocaleDateString(loc, { month: 'short', day: 'numeric' })}</p>
                    </>
                  ) : (
                    <p className="text-xs text-brand-muted">—</p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Consent status */}
          {consents && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] text-brand-muted font-semibold">{t({ es: 'Consentimientos:', en: 'Consents:' })}</span>
              {Object.entries(CONSENT_LABEL).map(([type, label]) => {
                const c = consents[type]
                const ok = c?.granted
                return (
                  <span key={type} className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${ok ? RISK_STYLE.GREEN : RISK_STYLE.RED}`}>
                    {ok ? <ShieldCheck className="w-3 h-3" /> : <ShieldOff className="w-3 h-3" />}
                    {t(label)}
                  </span>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
