import { useLanguage } from '../../i18n/LanguageContext'
import { NUESTRO } from './nuestro'

/**
 * Shared shell for every capture component (Manual §4, "catálogo de componentes
 * de captura para iPad"). Holds the parts each of the eight controls repeats:
 * the prompt, the developer-facing field identifier, help text and the
 * unanswered marker.
 *
 * The field ID is hidden by default on purpose. The Guide's symbol legend says
 * of `FIS-SPPB-03`: "No se muestra al especialista, sí al desarrollador" — so
 * the prototype's dev banner turns it on, and a specialist piloting the form
 * never sees it.
 */
export default function CaptureItem({ item, showFieldId = false, required, answered = false, children }) {
  const { lang } = useLanguage()

  // «Obligatorio» is marked field by field in the cuadernillo. Defaulting every
  // reactivo to required told the specialist that fields Dirección never marked
  // could block a signature, which is both wrong and the kind of noise that
  // makes a real "obligatorio" stop registering.
  const esObligatorio = required ?? item.obligatorio === true
  const nuestro = item.nuestro ?? []

  return (
    <fieldset className="mb-5 border-0 p-0 m-0">
      <legend className="w-full mb-2 p-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          {showFieldId && (
            <span className="font-mono text-[10px] text-brand-muted/80 glass-chip px-2 py-0.5 shrink-0">{item.id}</span>
          )}
          <span className="font-display font-semibold text-[15px] leading-snug text-ink">
            {item.texto?.[lang] ?? item.texto?.es}
          </span>
          {/* Compact on purpose: seven vitals in a row each carrying the same
              sentence stopped being read after the first. The chip keeps the
              fact attached to its own field, with the full explanation in the
              tooltip. */}
          {nuestro.length > 0 && (
            <span
              className="shrink-0 text-[10.5px] text-brand-muted/90 glass-chip px-2 py-0.5"
              title={
                lang === 'en'
                  ? 'This part was authored by us and is not in the booklet; it is in the Solicitud de Definiciones.'
                  : 'Esta parte la redactamos nosotros y no está en el cuadernillo; está en la Solicitud de Definiciones.'
              }
            >
              ✚ {nuestro.map((k) => NUESTRO[k]?.[lang] ?? NUESTRO[k]?.es ?? k).join(' · ')}
            </span>
          )}
          {esObligatorio && !answered && (
            <span
              className="text-[11px] text-amber-700 shrink-0"
              title={lang === 'en' ? 'Required — the form cannot be signed while it is empty' : 'Obligatorio — el formato no se puede firmar vacío'}
            >
              {lang === 'en' ? 'required' : 'obligatorio'}
            </span>
          )}
        </div>
        {item.ayuda && (
          <p className="mt-1 text-[12.5px] leading-relaxed text-brand-muted">{item.ayuda[lang] ?? item.ayuda.es}</p>
        )}
      </legend>
      {children}
    </fieldset>
  )
}
