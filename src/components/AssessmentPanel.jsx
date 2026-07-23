import { useState } from 'react'
import { TrendingDown, Flower2, Activity, Timer, Loader2, Database } from 'lucide-react'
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

// Line-chart scales. `cutoff` draws the amber clinical-threshold reference.
const LINE_SCALES = {
  gds: {
    type: 'GDS',
    icon: TrendingDown,
    domain: [0, 15],
    cutoff: 5,
    cutoffLabel: { es: 'Corte clínico (5)', en: 'Clinical cutoff (5)' },
    title: { es: 'Trayectoria GDS — datos reales', en: 'GDS trajectory — live data' },
    empty: { es: 'Sin evaluaciones GDS registradas.', en: 'No GDS assessments recorded.' },
    seriesName: 'GDS',
  },
  barthel: {
    type: 'BARTHEL',
    icon: Activity,
    domain: [0, 100],
    cutoff: 60,
    cutoffLabel: { es: 'Dependencia severa (<60)', en: 'Severe dependency (<60)' },
    title: { es: 'Índice de Barthel — datos reales', en: 'Barthel Index — live data' },
    empty: { es: 'Sin evaluaciones Barthel registradas.', en: 'No Barthel assessments recorded.' },
    seriesName: 'Barthel',
  },
  tug: {
    type: 'TUG',
    icon: Timer,
    domain: [0, 30],
    cutoff: 20,
    cutoffLabel: { es: 'Riesgo de caída (≥20 s)', en: 'Fall risk (≥20 s)' },
    title: { es: 'TUG (levántate y anda) — datos reales', en: 'TUG (timed up & go) — live data' },
    empty: { es: 'Sin pruebas TUG registradas.', en: 'No TUG tests recorded.' },
    seriesName: 'TUG (s)',
  },
}

/**
 * REAL assessment charts — the same DB series the copilot and the report read
 * (never the per-dashboard mock arrays). `show` picks the slice:
 *   'gds' | 'barthel' | 'tug' -> trajectory line with its clinical cutoff
 *   'whoqol'                  -> latest WHOQOL domain radar (0-100)
 */
export default function AssessmentPanel({ show = 'gds' }) {
  const { t, lang } = useLanguage()
  const { residents, isLoading: residentsLoading } = useResidents()
  const [selected, setSelected] = useState('')
  // Derived default: first real resident until the user picks one (no effect
  // needed — avoids a setState-in-effect cascade).
  const residentId = selected || residents[0]?.id || null

  const scale = LINE_SCALES[show] ?? null
  const { assessments: series, isLoading: seriesLoading, isError: seriesError } = useResidentAssessments(scale ? residentId : null, scale?.type)
  const { assessments: whoqol, isLoading: whoLoading, isError: whoError } = useResidentAssessments(show === 'whoqol' ? residentId : null, 'WHOQOL')
  // Disabled queries (roster loading → residentId null) report isLoading=false;
  // gate on the roster too or the panel flashes the empty state on mount.
  const booting = residentsLoading || !residentId
  const loadFailed = (
    <p className="h-24 flex items-center justify-center text-xs font-semibold text-red-600">
      {t({ es: 'No se pudieron cargar los datos reales. Reintente más tarde.', en: 'Could not load live data. Retry later.' })}
    </p>
  )

  const loc = lang === 'es' ? 'es-MX' : 'en-US'
  const lineData = series.map((a) => ({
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

  const Icon = scale?.icon ?? Flower2
  const title = scale
    ? t(scale.title)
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

      {scale && (
        booting || seriesLoading ? (
          <div className="h-48 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : seriesError ? loadFailed : lineData.length === 0 ? (
          <p className="h-24 flex items-center justify-center text-xs text-brand-muted">{t(scale.empty)}</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis domain={scale.domain} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip />
                <ReferenceLine y={scale.cutoff} stroke="#f59e0b" strokeDasharray="4 4"
                  label={{ value: t(scale.cutoffLabel), fontSize: 9, fill: '#b45309', position: 'insideTopRight' }} />
                <Line type="monotone" dataKey="score" stroke="#8B3FD9" strokeWidth={2}
                  dot={{ r: 3, fill: '#8B3FD9' }} name={scale.seriesName} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )
      )}

      {show === 'whoqol' && (
        booting || whoLoading ? (
          <div className="h-48 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : whoError ? loadFailed : radarData.length === 0 ? (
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
