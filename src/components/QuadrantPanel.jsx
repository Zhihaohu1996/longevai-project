import { Compass, Loader2, Database, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { useLanguage } from '../i18n/LanguageContext'
import { useCareCycleQuadrant } from '../data/carecycle'
import ResidentSelect from './ResidentSelect'
import { useResidentPicker } from '../data/useResidentPicker'

// Fixed series colors (validated palette: CVD-safe, fixed order, never cycled).
// The gold slot carries a contrast WARN → relieved by the legend + delta chips.
const DIM_COLOR = {
  physical: '#5B8DE5',
  nutritional: '#0E8C7E',
  emotional: '#8B3FD9',
  clinical: '#C8923A',
}

const TOOLTIP_STYLE = { fontSize: 12, background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 12 }

/**
 * The 4-quadrant evolution report — the flagship Geriatrician artifact of the
 * 16-week cycle (leadership doc: "the signature output of LongevAI").
 * Radar: Week-1 baseline vs. current vs. the KPI targets. Lines: the weekly
 * evolution of all four dimensions. Everything DERIVED server-side from the
 * real Barthel/GDS/meal/vitals series — never a stored or invented score.
 */
export default function QuadrantPanel() {
  const { t } = useLanguage()
  const { residents, residentsLoading, residentId, setSelected } = useResidentPicker()

  const { quadrant, isLoading, isError } = useCareCycleQuadrant(residentId)
  const loading = residentsLoading || !residentId || isLoading

  const dims = quadrant?.dimensions ?? []
  const radarData = dims.map((d) => ({
    dimension: t(d.label),
    baseline: d.baseline,
    current: d.current,
    target: d.target,
  }))
  const evolution = (quadrant?.evolution ?? []).map((r) => ({ ...r, label: `W${r.week}` }))
  const hasData = dims.some((d) => d.current !== null)
  // The radar reads a null vertex as 0 (dead-center) — indistinguishable from a
  // genuinely-worst score. Only draw it when every dimension has a value;
  // otherwise the delta chips (which show "—" honestly) carry the story.
  const radarComplete = dims.length === 4 && dims.every((d) => d.current !== null && d.baseline !== null)

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <Compass className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Evolución de 4 cuadrantes — datos reales', en: '4-quadrant evolution — live data' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Derivado de Barthel · GDS · ingesta · signos vitales del ciclo', en: 'Derived from the cycle’s Barthel · GDS · intake · vitals' })}
            </p>
          </div>
        </div>
        <ResidentSelect residents={residents} value={residentId} onChange={setSelected} />
      </div>

      {loading ? (
        <div className="h-48 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar el reporte real. Reintente más tarde.', en: 'Could not load the live report. Retry later.' })}
        </p>
      ) : !quadrant ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">
          {t({ es: 'Este residente no tiene un ciclo activo.', en: 'This resident has no active cycle.' })}
        </p>
      ) : !hasData ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">
          {t({ es: 'Aún no hay datos suficientes en este ciclo.', en: 'Not enough data in this cycle yet.' })}
        </p>
      ) : (
        <div className="space-y-4">
          {/* Delta chips — the demo-doc's "Physical ↑8 · Emotional ↓3" strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quadrant.dimensions.map((d) => {
              const up = d.delta !== null && d.delta > 0
              const down = d.delta !== null && d.delta < 0
              const DeltaIcon = up ? TrendingUp : down ? TrendingDown : Minus
              return (
                <div key={d.key} className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                  <p className="text-[10px] text-brand-muted flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ background: DIM_COLOR[d.key] }} />
                    {t(d.label)}
                  </p>
                  <p className="text-sm font-bold text-brand-dark">
                    {d.current ?? '—'}<span className="text-[10px] font-normal text-brand-muted">/100 · {t({ es: 'meta', en: 'target' })} {d.target}</span>
                  </p>
                  <p className={`text-[10px] font-semibold flex items-center gap-1 ${up ? 'text-emerald-600' : down ? 'text-red-600' : 'text-brand-muted'}`}>
                    <DeltaIcon className="w-3 h-3" />
                    {d.delta === null ? '—' : `${d.delta > 0 ? '+' : ''}${d.delta} ${t({ es: 'pts vs base', en: 'pts vs baseline' })}`}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Radar: baseline vs current vs targets */}
            <div>
              <p className="text-[11px] font-semibold text-brand-dark mb-1">
                {t({ es: 'Actual vs. línea base (Semana 1) vs. metas', en: 'Current vs. Week-1 baseline vs. targets' })}
              </p>
              {!radarComplete ? (
                <div className="h-64 flex items-center justify-center text-center px-6 text-xs text-brand-muted">
                  {t({ es: 'El radar se muestra cuando las 4 dimensiones tienen datos en el ciclo.', en: 'The radar appears once all 4 dimensions have data in the cycle.' })}
                </div>
              ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="70%">
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#6B5B95' }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} stroke="#94a3b8" />
                    <Radar dataKey="baseline" name={t({ es: 'Línea base', en: 'Baseline' })}
                      stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.12} strokeWidth={2} />
                    <Radar dataKey="current" name={t({ es: 'Actual', en: 'Current' })}
                      stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.25} strokeWidth={2} />
                    <Radar dataKey="target" name={t({ es: 'Meta', en: 'Target' })}
                      stroke="#C8923A" strokeDasharray="5 4" fill="none" fillOpacity={0} strokeWidth={2} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              )}
            </div>

            {/* Weekly evolution of the four dimensions */}
            <div>
              <p className="text-[11px] font-semibold text-brand-dark mb-1">
                {t({ es: 'Evolución semanal del ciclo', en: 'Weekly evolution over the cycle' })}
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={evolution} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#94a3b8" interval="preserveStartEnd" minTickGap={16} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    {/* dot r=2 so an isolated week (a new cycle's week 1, or a
                        sparse series) is visible — a lone point draws no line. */}
                    <Line type="monotone" dataKey="physical" name={t({ es: 'Físico', en: 'Physical' })}
                      stroke={DIM_COLOR.physical} strokeWidth={2} dot={{ r: 2 }} connectNulls />
                    <Line type="monotone" dataKey="nutritional" name={t({ es: 'Nutricional', en: 'Nutritional' })}
                      stroke={DIM_COLOR.nutritional} strokeWidth={2} dot={{ r: 2 }} connectNulls />
                    <Line type="monotone" dataKey="emotional" name={t({ es: 'Emocional', en: 'Emotional' })}
                      stroke={DIM_COLOR.emotional} strokeWidth={2} dot={{ r: 2 }} connectNulls />
                    <Line type="monotone" dataKey="clinical" name={t({ es: 'Clínico', en: 'Clinical' })}
                      stroke={DIM_COLOR.clinical} strokeWidth={2} dot={{ r: 2 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
