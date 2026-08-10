import { LineChart, Line, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'
import { useLanguage } from '../../i18n/LanguageContext'

/**
 * The «gráfica» a Bloque 1 row asks for, at row scale.
 *
 * Two rows publish one: F-03's «GDS-15 de las visitas anteriores, con gráfica»
 * and F-04's «Signos vitales de los últimos 7 días con gráfica». Anexo C makes
 * the chart part of the rule rather than decoration — «Por debajo del umbral,
 * reporta "estable" y muestra la gráfica de tendencia» — so a row that reports
 * ESTABLE without the trend is not showing what the document asks for.
 *
 * Deliberately one series per chart. Vital signs are mmHg, bpm, % and °C: they
 * share no axis, so F-04 gets small multiples rather than four lines fighting
 * over one scale.
 *
 * The cut-off is drawn amber AND printed as text. Amber against this glass
 * surface measures ~2:1, below the 3:1 floor, so colour alone must not be what
 * tells a clinician where the threshold sits.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

const TRAZO = '#8B3FD9' // the same violeta the GDS trajectory chart already uses
const UMBRAL = '#f59e0b'

function Punto({ active, payload, lang, unidad }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-xl bg-white/95 border border-white/80 px-2.5 py-1.5 shadow-sm">
      <div className="text-[12px] font-semibold text-ink tabular-nums">
        {p.valor}
        {unidad ? ` ${unidad}` : ''}
      </div>
      {p.fecha && (
        <div className="text-[10.5px] text-brand-muted">
          {new Date(p.fecha).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-MX', {
            day: 'numeric',
            month: 'short',
          })}
        </div>
      )}
    </div>
  )
}

export default function MiniTendencia({ serie = [], dominio, corte = null, corteLabel = null, unidad = '', etiqueta = null }) {
  const { lang } = useLanguage()
  // One point is a reading, not a trend. Drawing a line through it would show a
  // flat trajectory that nothing in the record supports.
  if (serie.length < 2) return null

  return (
    <div className="mt-1.5">
      {etiqueta && <div className="text-[10.5px] text-brand-muted mb-0.5">{t(etiqueta, lang)}</div>}
      <div className="h-[52px] -ml-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={serie} margin={{ top: 6, right: 6, left: 0, bottom: 2 }}>
            <YAxis domain={dominio ?? ['dataMin', 'dataMax']} hide />
            <Tooltip content={<Punto lang={lang} unidad={unidad} />} cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }} />
            {corte != null && <ReferenceLine y={corte} stroke={UMBRAL} strokeDasharray="4 4" strokeWidth={1.5} />}
            <Line
              type="monotone"
              dataKey="valor"
              stroke={TRAZO}
              strokeWidth={2}
              dot={{ r: 2 }}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {/* The threshold in words, because its colour does not carry enough
          contrast on this surface to be the only thing that states it. */}
      {corte != null && corteLabel && (
        <div className="flex items-center gap-1.5 text-[10.5px] text-brand-muted">
          <span className="inline-block w-3 border-t-2 border-dashed" style={{ borderColor: UMBRAL }} />
          {t(corteLabel, lang)}
        </div>
      )}
    </div>
  )
}
