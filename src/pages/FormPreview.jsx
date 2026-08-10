import { useState } from 'react'
import { Activity, AlertTriangle, Eye, EyeOff, Trash2, ServerOff } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import FormRunner from '../components/forms/FormRunner'
import CalendarioMaestro from '../components/forms/CalendarioMaestro'
import { useFormDraft } from '../data/formDrafts'

/**
 * Any Módulo 3 format as a navigable prototype — Etapa 2.
 *
 * This is the Stage 2 deliverable the Manual §12.2 defines: "las cinco
 * pantallas clicables, sin backend", advanced when "un especialista completa un
 * formato de prueba sin ayuda". The page is deliberately form-agnostic: the
 * five formats share one engine, one set of capture components and one runner,
 * which is the whole point of "el especialista aprende una sola pantalla, no
 * cinco".
 *
 * It reads no resident data and posts nothing: answers live in this browser
 * only. That is deliberate — the Manual's firm recommendation is not to build
 * the backend before the pilot ends, because the pilot's most valuable output
 * is discovering which questions are unnecessary.
 */
export default function FormPreview({ form }) {
  const { lang } = useLanguage()
  const [showFieldId, setShowFieldId] = useState(false)
  const { responses, set, save, reset, savedAt } = useFormDraft(form.clave, 'demo')

  const t = (o) => (o ? o[lang] ?? o.es : '')
  const hora = savedAt ? new Date(savedAt).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'es-MX') : null

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <header className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-turquesa-txt" />
            <h1 className="font-display font-bold text-[22px] text-ink">
              {form.clave} · {t(form.titulo)}
            </h1>
          </div>
          <p className="text-[13px] text-brand-muted">
            {t(form.subtitulo)} · {t(form.cadencia.nota)} · {t(form.duracion)}
          </p>
        </header>

        <div className="mb-3 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-[12.5px] leading-relaxed text-amber-900">
            <b>Provisional.</b> La redacción de los reactivos es la operativa del cuadernillo, no la versión validada
            en español; sustituir la redacción invalida los puntos de corte publicados.
          </div>
        </div>

        <div className="mb-5 rounded-2xl border border-brand-muted/30 bg-white/40 px-4 py-3 flex gap-3">
          <ServerOff className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
          <div className="text-[12.5px] leading-relaxed text-brand-muted">
            {lang === 'en' ? (
              <>
                <b className="text-ink">Prototype without a backend.</b> Answers are stored only in this browser and are
                not sent to any server. The draft does not follow the specialist to another device.
              </>
            ) : (
              <>
                <b className="text-ink">Prototipo sin backend.</b> Las respuestas se guardan sólo en este navegador y no
                se envían a ningún servidor. El borrador no acompaña al especialista a otro dispositivo.
              </>
            )}
          </div>
        </div>

        <div className="mb-4">
          <CalendarioMaestro formato={form.clave} />
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowFieldId((v) => !v)}
            className="glass-btn min-h-[44px] px-3 text-[12.5px] inline-flex items-center gap-2"
          >
            {showFieldId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showFieldId ? 'Ocultar identificadores' : 'Mostrar identificadores'}
            <span className="text-brand-muted">· solo desarrollo</span>
          </button>
          <button
            type="button"
            onClick={reset}
            className="glass-btn min-h-[44px] px-3 text-[12.5px] inline-flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {lang === 'en' ? 'Discard draft' : 'Descartar borrador'}
          </button>
        </div>

        <div className="glass-card p-5">
          <FormRunner
            form={form}
            responses={responses}
            onChange={set}
            showFieldId={showFieldId}
            onSaveDraft={save}
            savedAt={hora}
          />
        </div>
      </div>
    </div>
  )
}
