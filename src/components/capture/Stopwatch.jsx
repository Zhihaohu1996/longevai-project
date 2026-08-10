import { useEffect, useRef, useState } from 'react'
import { Play, Square, RotateCcw, Check } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'

const t = (o, lang) => (o ? o[lang] ?? o.es : '')
import { scoreFromTime, gaitSpeed } from '../../scales/definitions/sppb'

/**
 * Componente 5 — «Cronómetro integrado». SPPB, TUG, prueba de silla.
 *
 * Spec (Manual §4): "Botón de inicio y paro dentro del formato. El tiempo se
 * convierte solo a puntaje." The specialist never picks a band by hand — they
 * stop the clock and the score appears, which is what removes the arithmetic
 * (and the transcription error) from a timed test.
 *
 * F-01 FIS-SPPB-04 records "el mejor de dos intentos"; the item declares how
 * many attempts it takes and whether better means faster, so this control does
 * not hard-code SPPB's rules.
 */
export default function Stopwatch({ item, value, onChange, showFieldId, disabled = false }) {
  const { lang } = useLanguage()

  const intentos = item.intentos ?? 1
  const [times, setTimes] = useState(() => Array(intentos).fill(null))
  const [running, setRunning] = useState(null) // index of the attempt in flight
  const [elapsed, setElapsed] = useState(0)
  // Mirrored in a ref so stop() can read the reading without calling the clock
  // itself: the timing lives entirely inside the effect below, which is what
  // keeps the component body pure.
  const elapsedRef = useRef(0)
  const frame = useRef(0)

  useEffect(() => {
    if (running == null) return undefined
    const t0 = performance.now()
    const tick = () => {
      const secs = (performance.now() - t0) / 1000
      elapsedRef.current = secs
      setElapsed(secs)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.current)
  }, [running])

  // "Se registra el mejor de dos intentos" — the item says which direction
  // better runs in, so a future test where slower is better still works.
  const bestTime = (list) => {
    const done = list.filter((t) => t != null)
    if (!done.length) return null
    return item.mejor === 'MAYOR' ? Math.max(...done) : Math.min(...done)
  }

  // El cuadernillo puede imprimir un hueco libre junto a los tiempos —
  // FIS-SPPB-04 trae «Auxiliar usado:». Viaja en la lectura, no en el puntaje.
  const [campoLibre, setCampoLibre] = useState('')

  const commit = (list, libre = campoLibre) => {
    setTimes(list)
    const best = bestTime(list)
    onChange(best == null ? null : scoreFromTime(item, best), {
      tiempos: list,
      mejor: best,
      ...(item.campoLibre ? { [item.campoLibre.clave]: libre } : {}),
    })
  }

  const start = (i) => {
    if (disabled) return
    elapsedRef.current = 0
    setElapsed(0)
    setRunning(i)
  }

  const stop = () => {
    const list = [...times]
    list[running] = Math.round(elapsedRef.current * 100) / 100
    setRunning(null)
    setElapsed(0)
    commit(list)
  }

  const reset = () => {
    setRunning(null)
    elapsedRef.current = 0
    setElapsed(0)
    commit(Array(intentos).fill(null))
  }

  /** The "no puede" options carry `sinTiempo` — they score without a reading. */
  const sinTiempo = item.opciones?.filter((o) => o.sinTiempo) ?? []
  const pickSinTiempo = (o) => {
    setTimes(Array(intentos).fill(null))
    onChange(o.valor, { tiempos: [], mejor: null, sinTiempo: true })
  }

  const best = bestTime(times)
  const speed = item.distanciaM ? gaitSpeed(item, best) : null
  const fragilidad = item.derivadas?.find((d) => d.umbralFragilidad)?.umbralFragilidad
  const bajaResistencia = item.derivadas?.find((d) => d.umbralSegundos)?.umbralSegundos

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={value != null}>
      <div className="grid gap-2 sm:grid-cols-2">
        {Array.from({ length: intentos }, (_, i) => {
          const t = times[i]
          const live = running === i
          return (
            <div
              key={i}
              className="min-h-[44px] flex items-center gap-3 rounded-2xl px-4 py-3 bg-white/50 border border-white/70"
            >
              <span className="text-[12px] text-brand-muted shrink-0">
                {intentos > 1 ? `${lang === 'en' ? 'Attempt' : 'Intento'} ${i + 1}` : lang === 'en' ? 'Time' : 'Tiempo'}
              </span>

              <span className="flex-1 font-display font-semibold text-[18px] tabular-nums text-ink">
                {live ? elapsed.toFixed(1) : t != null ? t.toFixed(2) : '—'}
                <span className="text-[12px] font-normal text-brand-muted ml-0.5">s</span>
              </span>

              {live ? (
                <button
                  type="button"
                  onClick={stop}
                  className="min-h-[44px] min-w-[44px] px-4 rounded-pill bg-red-500/18 border border-red-500/45 text-red-800 font-medium text-[13px] inline-flex items-center gap-1.5"
                >
                  <Square className="w-3.5 h-3.5" fill="currentColor" />
                  {lang === 'en' ? 'Stop' : 'Parar'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => start(i)}
                  disabled={disabled || running != null}
                  className="min-h-[44px] min-w-[44px] px-4 rounded-pill glass-btn text-[13px] font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Play className="w-3.5 h-3.5" fill="currentColor" />
                  {t != null ? (lang === 'en' ? 'Repeat' : 'Repetir') : lang === 'en' ? 'Start' : 'Iniciar'}
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Score derived from the clock — never picked by hand. */}
      {value != null && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-turquesa/22 border border-turquesa/55 text-ink">
            <Check className="w-3.5 h-3.5 text-turquesa-txt" strokeWidth={3} />
            {lang === 'en' ? 'Score' : 'Puntaje'} <b className="tabular-nums">{value}</b>
            {best != null && (
              <span className="text-brand-muted">
                · {lang === 'en' ? 'best' : 'mejor'} {best.toFixed(2)} s
              </span>
            )}
          </span>

          {speed != null && (
            <span
              className={[
                'px-3 py-1.5 rounded-pill border tabular-nums',
                fragilidad && speed < fragilidad
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-800'
                  : 'bg-white/50 border-white/70 text-brand-muted',
              ].join(' ')}
            >
              {speed.toFixed(2)} m/s
              {fragilidad && speed < fragilidad && (
                <span className="ml-1">
                  · {lang === 'en' ? 'frailty marker' : 'marcador de fragilidad'}
                </span>
              )}
            </span>
          )}

          {bajaResistencia && best != null && best > bajaResistencia && (
            <span className="px-3 py-1.5 rounded-pill bg-amber-500/15 border border-amber-500/40 text-amber-800">
              {lang === 'en' ? 'low muscular endurance' : 'baja resistencia muscular'}
            </span>
          )}

          <button type="button" onClick={reset} className="glass-btn px-3 py-1.5 text-[12px] inline-flex items-center gap-1.5">
            <RotateCcw className="w-3 h-3" />
            {lang === 'en' ? 'Clear' : 'Limpiar'}
          </button>
        </div>
      )}

      {item.campoLibre && (
        <label className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-brand-muted">{t(item.campoLibre.label, lang)}</span>
          <span className="glass-input min-h-[44px] flex items-center px-3 flex-1 min-w-[180px]">
            <input
              value={campoLibre}
              maxLength={item.campoLibre.maxLargo}
              disabled={disabled}
              onChange={(e) => {
                setCampoLibre(e.target.value)
                commit(times, e.target.value)
              }}
              className="w-full bg-transparent outline-none text-[14px] text-ink"
              aria-label={t(item.campoLibre.label, lang)}
            />
          </span>
        </label>
      )}

      {sinTiempo.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {sinTiempo.map((o) => (
            <button
              key={o.valor}
              type="button"
              disabled={disabled}
              onClick={() => pickSinTiempo(o)}
              className={[
                'min-h-[44px] rounded-pill px-4 py-2 text-[13.5px] border transition-colors',
                value === o.valor && !times.some((t) => t != null)
                  ? 'bg-turquesa/22 border-turquesa/55 text-ink font-medium'
                  : 'bg-white/50 border-white/70 text-ink hover:bg-white/70',
              ].join(' ')}
            >
              {o.label?.[lang] ?? o.label?.es}
              <span className="ml-2 font-mono text-[12px] text-brand-muted">{o.valor}</span>
            </button>
          ))}
        </div>
      )}
    </CaptureItem>
  )
}
