import { Mic, Plus, CircleAlert } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import CaptureItem from './CaptureItem'

/**
 * Componente 6 — «Texto con frases sugeridas». Juicio clínico, comentarios.
 *
 * Spec (Manual §4): "De 3 a 5 frases tocables editables. Dictado por voz
 * disponible." And the capture rule behind it (Guía §2): "El especialista
 * edita, no redacta desde cero."
 *
 * Tapping a phrase appends it rather than replacing the field, because a
 * clinical judgement is usually one suggested sentence plus the specialist's
 * own qualifier — replacing would punish them for tapping second.
 *
 * `item.rechaza` is a wording the form must not accept. F-02 has one:
 * «el sistema no acepta "con las comidas". Si el suplemento se da junto a la
 * comida, desplaza la ingesta en lugar de sumarse a ella». It is a real
 * clinical rule, so it is enforced where the text is typed and not only
 * written in the help line, which nobody rereads.
 *
 * The microphone is rendered DISABLED on purpose. Voice dictation is named in
 * the spec, but the vendor is not selected, no data-processing agreement
 * exists, and the boundary between "the AI proposes" and "the system never
 * autocompletes a clinical value" (Manual §4) is still an open question with
 * leadership. Showing it greyed with the reason is more honest than hiding it:
 * the specialist can see it is planned, not missing.
 */
export default function SuggestedText({ item, value, onChange, showFieldId, disabled = false }) {
  const { lang } = useLanguage()
  const frases = item.frasesSugeridas ?? []

  const texto = value ?? ''
  const rechazado = item.rechaza && texto.trim() && new RegExp(item.rechaza.patron, 'i').test(texto)

  const append = (frase) => {
    if (disabled) return
    const texto = frase[lang] ?? frase.es
    const actual = (value ?? '').trim()
    onChange(actual ? `${actual} ${texto}` : texto)
  }

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={Boolean((value ?? '').trim())}>
      {frases.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {frases.map((f, i) => (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => append(f)}
              className="min-h-[44px] rounded-pill px-4 py-2 text-[13.5px] leading-snug bg-white/50 border border-white/70 text-ink hover:bg-white/70 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Plus className="w-3 h-3 text-brand-muted" />
              {f[lang] ?? f.es}
            </button>
          ))}
        </div>
      )}

      <div className={`glass-input p-1 ${rechazado ? 'border border-red-500/50' : ''}`}>
        <textarea
          rows={item.filas ?? 3}
          value={texto}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          maxLength={item.maxLargo ?? 500}
          // Same reason as NumberValidated: the fieldset legend names the
          // question, the control itself had no accessible name.
          aria-label={item.texto?.[lang] ?? item.texto?.es}
          aria-invalid={rechazado || undefined}
          placeholder={
            lang === 'en' ? 'Tap a phrase above, then edit…' : 'Toque una frase de arriba y edítela…'
          }
          className="w-full bg-transparent outline-none resize-y px-3 py-2 text-[14px] leading-relaxed text-ink placeholder:text-brand-muted/70"
        />
        <div className="flex items-center justify-between px-3 pb-1.5">
          <button
            type="button"
            disabled
            title={
              lang === 'en'
                ? 'Voice dictation: vendor not selected and capture criterion pending with leadership'
                : 'Dictado por voz: proveedor sin seleccionar y criterio de captura pendiente de Dirección'
            }
            className="inline-flex items-center gap-1.5 text-[11.5px] text-brand-muted/70 cursor-not-allowed"
          >
            <Mic className="w-3.5 h-3.5" />
            {lang === 'en' ? 'Dictation — pending' : 'Dictado — pendiente'}
          </button>
          <span className="text-[11px] text-brand-muted tabular-nums">
            {texto.length} / {item.maxLargo ?? 500}
          </span>
        </div>
      </div>

      {rechazado && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-snug text-red-800">
          <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {item.rechaza.motivo[lang] ?? item.rechaza.motivo.es}
        </p>
      )}
    </CaptureItem>
  )
}
