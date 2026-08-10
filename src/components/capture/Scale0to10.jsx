import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'

const VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/**
 * Componente 2 — «Escala 0 a 10». Pain, intensity, effort.
 *
 * Spec: "Once botones en una fila, con etiqueta en los extremos. Nunca teclado."
 * Eleven 44 px targets need 484 px, which fits an iPad in portrait; below that
 * the row scrolls horizontally *inside its own container* rather than forcing
 * the page to scroll, since the capture rules forbid horizontal page scrolling.
 *
 * Clinical semantics are preserved per DESIGN.md: pain ≥ 4 is the threshold
 * that notifies the family physician (Manual §8, regla 9), so 4–6 reads amber
 * and 7–10 red. Those are status colours, not brand colours, and they carry a
 * text label rather than relying on hue alone.
 */
/** The one number the documents attach to this scale: «Dolor ≥ 4/10 al moverse»
 *  (F-01, Bloque 4) and «Dolor igual o mayor a 4 sostenido tres días» (Manual §8). */
const UMBRAL_PUBLICADO = 4

export default function Scale0to10({ item, value, onChange, showFieldId, disabled = false, extremos }) {
  const { lang } = useLanguage()
  const answered = value != null

  const low = extremos?.min?.[lang] ?? extremos?.min?.es ?? (lang === 'en' ? '0 = no pain' : '0 = sin dolor')
  const high =
    extremos?.max?.[lang] ?? extremos?.max?.es ?? (lang === 'en' ? '10 = worst imaginable' : '10 = el peor dolor imaginable')

  // No document publishes colour bands for the 0-10 scale. The only number any
  // of them names is 4, and only as a trigger. Painting 0-3 green, 4-6 amber
  // and 7-10 red invents three strata and hands the specialist a verdict the
  // instrument does not carry, so the selected button is simply selected —
  // except at the published trigger, which is worth seeing.
  const toneFor = (v, selected) => {
    if (!selected) return 'bg-white/50 border-white/70 text-ink hover:bg-white/70'
    return v >= UMBRAL_PUBLICADO
      ? 'bg-amber-500/18 border-amber-500/45 text-amber-800'
      : 'bg-turquesa/22 border-turquesa/50 text-ink'
  }

  const onKeyDown = (e) => {
    if (disabled) return
    const cur = value ?? 0
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(Math.min(10, cur + 1))
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(Math.max(0, cur - 1))
    }
  }

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={answered}>
      <div
        role="radiogroup"
        aria-label={item.texto?.[lang] ?? item.texto?.es}
        onKeyDown={onKeyDown}
        className="overflow-x-auto -mx-1 px-1"
      >
        <div className="flex gap-1.5 min-w-max">
          {VALUES.map((v) => {
            const selected = value === v
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected || (value == null && v === 0) ? 0 : -1}
                disabled={disabled}
                onClick={() => onChange(v)}
                className={[
                  'min-w-[44px] min-h-[44px] rounded-xl border font-display font-semibold text-[15px] tabular-nums',
                  'transition-colors duration-150 disabled:opacity-50',
                  'focus:outline-none focus-visible:ring-3 focus-visible:ring-turquesa/40',
                  toneFor(v, selected),
                ].join(' ')}
              >
                {v}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-1.5 flex justify-between text-[11.5px] text-brand-muted">
        <span>{low}</span>
        <span>{high}</span>
      </div>

      {value != null && value >= UMBRAL_PUBLICADO && (
        <p className="mt-2 text-[12px] text-amber-700">
          {lang === 'en'
            ? 'Pain ≥ 4 on movement opens a directed joint examination and a notice to the family physician (F-01, Block 4). Suspending progression of the physiotherapy plan is a different rule: it needs pain ≥ 4 SUSTAINED FOR THREE DAYS (Manual §8), which requires the per-shift nursing capture of F-06. Neither is running: this prototype has no server, so raise them yourself.'
            : 'Dolor ≥ 4 al moverse abre exploración articular dirigida y aviso al médico familiar (F-01, Bloque 4). Suspender la progresión del plan de fisioterapia es otra regla: exige dolor ≥ 4 SOSTENIDO TRES DÍAS (Manual §8), lo que requiere la captura por turno de F-06. Ninguna de las dos está funcionando: este prototipo no tiene servidor, avise usted mismo.'}
        </p>
      )}
    </CaptureItem>
  )
}
