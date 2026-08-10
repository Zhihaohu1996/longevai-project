import { Check } from 'lucide-react'
import { claveDeOpcion } from '../../scales/engine'
import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'

/**
 * Componente 1 — «Opción única grande». Every scored reactivo in the five forms.
 *
 * The capture rules are specific and are the reason this is not just a styled
 * <select>: "Toda pregunta con puntaje es de opción única y de toque grande
 * (mínimo 44 × 44 px). Nada de teclado si se puede evitar", the score shows
 * "en gris a la derecha", and "un toque avanza".
 *
 * Semantics are a real radiogroup: arrow keys move the selection and Space
 * picks it, so the control is usable without a touchscreen during review.
 */
export default function OptionSingle({
  item,
  value,
  onChange,
  showFieldId,
  autoAdvance,
  disabled = false,
  // True for scale reactivos (scored by definition) and for the standalone
  // reactivos whose booklet prints a number beside each option.
  puntuado: puntuadoProp,
}) {
  const { lang } = useLanguage()
  const puntuado = puntuadoProp ?? item.puntuado === true
  const answered = value != null

  const pick = (valor) => {
    if (disabled) return
    onChange(valor)
    // "Un toque avanza" — the parent decides what advancing means (next item,
    // next block); the control only reports that a choice was made.
    //
    // Hoy NADIE lo pasa: ni ScaleForm ni ItemList, que son los dos únicos
    // renderizadores de reactivos. El gancho está y no se dispara nunca, y eso
    // es deliberado, no un olvido — el §4 publica la frase pero no publica
    // hasta dónde avanza: al siguiente reactivo, al siguiente bloque, o sólo
    // dentro de una escala. Elegirlo cambia por dónde se mueve la mano del
    // especialista durante toda la captura, así que es de Dirección. Mientras
    // tanto la pantalla lo declara (ver `avisoUnToqueAvanza`) en lugar de
    // callarlo.
    if (autoAdvance) autoAdvance()
  }

  const onKeyDown = (e, idx) => {
    const opts = item.opciones
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault()
      pick(claveDeOpcion(opts[(idx + 1) % opts.length]))
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault()
      pick(claveDeOpcion(opts[(idx - 1 + opts.length) % opts.length]))
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      pick(claveDeOpcion(opts[idx]))
    }
  }

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={answered}>
      <div role="radiogroup" aria-label={item.texto?.[lang] ?? item.texto?.es} className="grid gap-2 sm:grid-cols-2">
        {item.opciones.map((o, idx) => {
          const selected = value === claveDeOpcion(o)
          return (
            <button
              key={claveDeOpcion(o)}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected || (value == null && idx === 0) ? 0 : -1}
              disabled={disabled}
              onClick={() => pick(claveDeOpcion(o))}
              onKeyDown={(e) => onKeyDown(e, idx)}
              className={[
                // 44 px is the floor the spec sets; padding takes the real
                // target above it on every option, one or two lines of text.
                'min-h-[44px] w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left',
                'border transition-colors duration-150 disabled:opacity-50',
                'focus:outline-none focus-visible:ring-3 focus-visible:ring-turquesa/40',
                selected
                  ? 'bg-turquesa/22 border-turquesa/55 text-ink'
                  : 'bg-white/50 border-white/70 text-ink hover:bg-white/70',
              ].join(' ')}
            >
              <span
                aria-hidden
                className={[
                  'shrink-0 w-5 h-5 rounded-full border flex items-center justify-center',
                  selected ? 'bg-turquesa-txt border-turquesa-txt' : 'border-brand-muted/45',
                ].join(' ')}
              >
                {selected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
              </span>

              <span className="flex-1 text-[14.5px] leading-snug">{o.label?.[lang] ?? o.label?.es}</span>

              {/* "El valor entre paréntesis es el puntaje que suma" — muted,
                  never competing with the option text.

                  Shown only where the cuadernillo prints a number. The old
                  condition was `typeof o.valor === 'number'`, and since
                  `op(valor, es, en)` always fills `valor`, every machine key
                  became a visible score: the safety screening read «No 0 · A
                  veces 1 · Sí, con frecuencia 2», inventing a graded
                  suicide-risk scale in the one block that raises an immediate
                  red alert. Scales pass `puntuado` (they are scored by
                  definition); a standalone reactivo declares it. */}
              {puntuado && typeof o.valor === 'number' && (
                <span className="shrink-0 font-mono text-[13px] tabular-nums text-brand-muted">{o.valor}</span>
              )}
            </button>
          )
        })}
      </div>
    </CaptureItem>
  )
}
