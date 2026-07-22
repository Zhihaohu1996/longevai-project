import { useState } from 'react'
import { TrendingDown, Flower2, Loader2, Database } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
} from 'recharts'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidents } from '../data/nursing'
import { useResidentAssessments } from '../data/assessments'

const DOMAIN_LABELS = {
  physical: { es: 'Físico', en: 'Physical' },
  psychological: { es: 'Psicológico', en: 'Psychological' },
  social: { es: 'Social', en: 'Social' },
  environment: { es: 'Entorno', en: 'Environment' },
}

/**
 * REAL assessment charts — the same DB series the copilot and the report read
 * (never the per-dashboard mock arrays). `show` picks the slice:
 *   'gds'    -> GDS trajectory line (0-15, clinical cutoff at 5)
 *   'whoqol' -> latest WHOQOL domain radar (0-100)
 */
export default function AssessmentPanel({ show = 'gds' }) {
  const { t, lang } = useLanguage()
  const { residents } = useResidents()
  const [selected, setSelected] = useState('')
  // Derived default: first real resident until the user picks one (no effect
  // needed — avoids a setState-in-effect cascade).
  const residentId = selected || residents[0]?.id || null

  const { assessments: gds, isLoading: gdsLoading } = useResidentAssessments(show === 'gds' ? residentId : null, 'GDS')
  const { assessments: whoqol, isLoading: whoLoading } = useResidentAssessments(show === 'whoqol' ? residentId : null, 'WHOQOL')

  const loc = lang === 'es' ? 'es-MX' : 'en-US'
  const gdsData = gds.map((a) => ({
    date: new Date(a.assessedAt).toLocaleDateString(loc, { month: 'short', day: 'numeric' }),
    score: a.score,
  }))
  const latestWhoqol = whoqol[whoqol.length - 1]
  const radarData = latestWhoqol?.detail
    ? Object.entries(latestWhoqol.detail).map(([k, v]) => ({
        domain: t(DOMAIN_LABELS[k] ?? { es: k, en: k }),
        value: v,
      }))
    : []

  const Icon = show === 'gds' ? TrendingDown : Flower2
  const title = show === 'gds'
    ? t({ es: 'Trayectoria GDS — datos reales', en: 'GDS trajectory — live data' })
    : t({ es: 'WHOQOL por dominio — datos reales', en: 'WHOQOL by domain — live data' })

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <Icon className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{title}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Misma serie que consume el Copiloto y el reporte', en: 'Same series the Copilot and the report read' })}
            </p>
          </div>
        </div>
        <select
          value={residentId ?? ''}
          onChange={(e) => setSelected(e.target.value)}
          className="glass-input text-xs text-brand-dark px-3 py-1.5 rounded-lg"
        >
          {residents.map((r) => (
            <option key={r.id} value={r.id}>{r.name}{r.room !== '—' ? ` · ${r.room}` : ''}</option>
          ))}
        </select>
      </div>

      {show === 'gds' && (
        gdsLoading ? (
          <div className="h-48 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : gdsData.length === 0 ? (
          <p className="h-24 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin evaluaciones GDS registradas.', en: 'No GDS assessments recorded.' })}</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={gdsData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis domain={[0, 15]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip />
                <ReferenceLine y={5} stroke="#f59e0b" strokeDasharray="4 4"
                  label={{ value: t({ es: 'Corte clínico (5)', en: 'Clinical cutoff (5)' }), fontSize: 9, fill: '#b45309', position: 'insideTopRight' }} />
                <Line type="monotone" dataKey="score" stroke="#8B3FD9" strokeWidth={2}
                  dot={{ r: 3, fill: '#8B3FD9' }} name="GDS" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )
      )}

      {show === 'whoqol' && (
        whoLoading ? (
          <div className="h-48 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : radarData.length === 0 ? (
          <p className="h-24 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin evaluación WHOQOL registrada.', en: 'No WHOQOL assessment recorded.' })}</p>
        ) : (
          <div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="72%">
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11, fill: '#6B5B95' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} stroke="#94a3b8" />
                  <Radar dataKey="value" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.25} strokeWidth={2}
                    name={t({ es: 'Actual', en: 'Current' })} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-brand-muted text-center mt-1">
              {t({ es: 'Global', en: 'Overall' })}: <span className="font-bold text-brand-dark">{latestWhoqol.score}/100</span>
            </p>
          </div>
        )
      )}
    </div>
  )
}
