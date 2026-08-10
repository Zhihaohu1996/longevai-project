import { Quote } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'

/**
 * Componente 8 — «Cita del residente». Voz del residente, metas, preferencias.
 *
 * Spec (Manual §4): "Se guarda entre comillas y se reproduce literal en el
 * informe a la familia."
 *
 * That word — literal — is the whole point of this control existing separately
 * from the free-text one, so it is enforced rather than decorated: no suggested
 * phrases, because a suggestion would put the institution's words in the
 * resident's mouth. The quotation marks are drawn by the control and are not
 * part of the stored value, so the report can render them itself without
 * doubling them.
 *
 * The Manual's worked example is FIS-ENT-06 «¿Qué actividad le gustaría volver
 * a hacer?», recorded from Sr. Gustavo as "quiero salir de aquí caminando" —
 * the field the Manual calls the one that best predicts adherence to the plan,
 * and the sentence the family report must open with rather than a score.
 */
export default function ResidentQuote({ item, value, onChange, showFieldId, disabled = false }) {
  const { lang } = useLanguage()
  const texto = (value ?? '').trim()

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={Boolean(texto)}>
      <div className="glass-input flex gap-2 px-3 py-2.5">
        <Quote className="w-4 h-4 text-turquesa-txt shrink-0 mt-1" />
        <textarea
          rows={item.filas ?? 2}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          maxLength={item.maxLargo ?? 300}
          aria-label={item.texto?.[lang] ?? item.texto?.es}
          placeholder={lang === 'en' ? 'In their own words…' : 'En sus palabras…'}
          className="w-full bg-transparent outline-none resize-y text-[15px] leading-relaxed text-ink italic placeholder:not-italic placeholder:text-brand-muted/70"
        />
      </div>

      <p className="mt-1.5 text-[11.5px] text-brand-muted">
        {lang === 'en'
          ? 'Stored in quotation marks and reproduced verbatim in the family report — do not paraphrase.'
          : 'Se guarda entre comillas y se reproduce literal en el informe a la familia — no parafrasear.'}
      </p>

      {texto && (
        <p className="mt-2 px-3 py-2 rounded-2xl bg-turquesa/12 border border-turquesa/35 text-[14px] text-ink">
          «{texto}»
        </p>
      )}
    </CaptureItem>
  )
}
