import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'
import { toggleChip } from './chips'

/**
 * Componente 3 — «Selección múltiple». Symptoms, notification targets, selected
 * exercises. Spec: "Chips que se marcan y desmarcan."
 *
 * Some option sets carry an exclusive value — FIS-PLAN-05 «Sin cambios»,
 * MED-02 «Ninguno», PSI-ENT-05 «Nada en particular». Picking it clears the
 * rest, and picking anything else clears it: "ninguno" plus three findings is
 * a contradiction the record should not be able to hold.
 *
 * The OPTION is the cuadernillo's; the BEHAVIOUR is ours. No document says
 * «Ninguno» clears the other chips — it is our reading of what the word means,
 * and it silently deletes answers the specialist already gave, so the screen
 * says whose rule it is instead of just doing it.
 */
export default function ChipMulti({ item, value, onChange, showFieldId, disabled = false }) {
  const { lang } = useLanguage()
  const selected = Array.isArray(value) ? value : []
  const answered = selected.length > 0
  const excluyente = item.opciones.find((o) => o.exclusivo) ?? null

  const toggle = (o) => {
    if (disabled) return
    onChange(toggleChip(item.opciones, selected, o.valor))
  }

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={answered}>
      <div className="flex flex-wrap gap-2">
        {item.opciones.map((o) => {
          const on = selected.includes(o.valor)
          return (
            <button
              key={o.valor}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={disabled}
              onClick={() => toggle(o)}
              className={[
                'min-h-[44px] rounded-pill px-4 py-2 text-[14px] leading-snug border',
                'transition-colors duration-150 disabled:opacity-50',
                'focus:outline-none focus-visible:ring-3 focus-visible:ring-turquesa/40',
                on ? 'bg-turquesa/22 border-turquesa/55 text-ink font-medium' : 'bg-white/50 border-white/70 text-ink hover:bg-white/70',
              ].join(' ')}
            >
              {o.label?.[lang] ?? o.label?.es}
            </button>
          )
        })}
      </div>
      {excluyente && (
        <p className="mt-1.5 text-[11px] text-brand-muted">
          {lang === 'en'
            ? `✚ Our rule: «${excluyente.label?.en ?? excluyente.label?.es}» and the other options cancel each other out. The booklet publishes the option, not this behaviour.`
            : `✚ Regla nuestra: «${excluyente.label?.es}» y las demás opciones se cancelan entre sí. El cuadernillo publica la opción, no este comportamiento.`}
        </p>
      )}
    </CaptureItem>
  )
}
