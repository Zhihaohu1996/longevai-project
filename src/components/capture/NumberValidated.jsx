import { AlertTriangle, Ban, Info } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

/**
 * Componente 4 — «Número con validación». Peso, talla, tiempos, circunferencias.
 *
 * Spec (Manual §4): "Teclado numérico. Rango permitido. Avisa si el cambio
 * contra la medición previa es implausible."
 *
 * Both halves come from real findings in the Manual's diagnosis of the current
 * records, and they behave differently on purpose:
 *
 *  · Out of range is a HARD block — finding 3, "un peso de julio aparece como
 *    1.85 KG", answered by "un peso fuera de 25–200 kg no se puede guardar".
 *  · An implausible *change* is a WARNING that asks for confirmation, not a
 *    block — finding 6, "una pantorrilla pasa de 29 a 34 cm en un mes, sin nota
 *    que lo explique", answered by "cambio mayor a 2 cm en un mes exige
 *    confirmar la medición y responder si hay edema". The measurement may well
 *    be right; what the record was missing is the explanation.
 */
export default function NumberValidated({ item, value, onChange, previo, showFieldId, disabled = false }) {
  const { lang } = useLanguage()

  const [min, max] = item.rango ?? [-Infinity, Infinity]
  const num = value === '' || value == null ? null : Number(value)
  const fueraDeRango = num != null && !Number.isNaN(num) && (num < min || num > max)

  const salto = item.cambioImplausible
  const delta = num != null && previo != null && !Number.isNaN(num) ? Math.abs(num - previo) : null
  const cambioImplausible = salto && delta != null && delta > salto.delta
  // A published change-rule whose previous measurement the platform does not
  // store cannot fire. Saying so beats a control that looks like it is watching
  // and never is — the reactivo declares what the rule needs in `faltaPrevio`.
  const reglaSinInsumo = salto && item.faltaPrevio && previo == null

  const handle = (e) => {
    const raw = e.target.value
    if (raw === '') return onChange(null)
    const n = Number(raw)
    onChange(Number.isNaN(n) ? null : n)
  }

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={num != null && !fueraDeRango}>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={[
            'glass-input min-h-[44px] flex items-baseline gap-2 px-4 py-2',
            fueraDeRango ? 'border-red-500/55' : '',
          ].join(' ')}
        >
          <input
            type="number"
            // Numeric keypad on the iPad — the spec forbids a full keyboard
            // wherever it can be avoided.
            inputMode="decimal"
            step={item.paso ?? 'any'}
            value={value ?? ''}
            onChange={handle}
            disabled={disabled}
            aria-invalid={fueraDeRango || undefined}
            // The fieldset legend names the question, not the control. Without
            // this the input has no accessible name at all — it reads as a bare
            // spin button, which is also why nothing could address it by name.
            aria-label={`${item.texto?.[lang] ?? item.texto?.es}${item.unidad ? ` (${item.unidad})` : ''}`}
            className="w-28 bg-transparent outline-none font-display font-semibold text-[18px] tabular-nums text-ink"
          />
          {item.unidad && <span className="text-[13px] text-brand-muted">{item.unidad}</span>}
        </div>

        <span className="text-[11.5px] text-brand-muted">
          {lang === 'en' ? 'allowed' : 'permitido'} {min}–{max} {item.unidad}
          {reglaSinInsumo && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-amber-700">
              <Info className="w-3 h-3 shrink-0 mt-0.5" />
              {t(item.faltaPrevio, lang)}
            </p>
          )}
          {previo != null && (
            <>
              {' · '}
              {lang === 'en' ? 'previous' : 'anterior'}{' '}
              <span className="tabular-nums">
                {previo} {item.unidad}
              </span>
            </>
          )}
        </span>
      </div>

      {fueraDeRango && (
        <p className="mt-2 flex items-start gap-2 text-[12.5px] text-red-800">
          <Ban className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {lang === 'en'
            ? `Outside the permitted range (${min}–${max} ${item.unidad}). It cannot be saved — check the reading.`
            : `Fuera del rango permitido (${min}–${max} ${item.unidad}). No se puede guardar; verifique la medición.`}
        </p>
      )}

      {!fueraDeRango && cambioImplausible && (
        <div className="mt-2 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-3 py-2.5">
          <p className="flex items-start gap-2 text-[12.5px] text-amber-900">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              {lang === 'en'
                ? `A change of ${delta.toFixed(1)} ${item.unidad} against the previous measurement is implausible. Confirm the reading.`
                : `Un cambio de ${delta.toFixed(1)} ${item.unidad} contra la medición previa es implausible. Confirme la medición.`}
            </span>
          </p>
          {salto.exige && (
            <p className="mt-1 pl-5 text-[12px] text-amber-800">{salto.exige[lang] ?? salto.exige.es}</p>
          )}
        </div>
      )}
    </CaptureItem>
  )
}
