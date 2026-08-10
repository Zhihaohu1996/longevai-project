import { FileClock, Lock, Info } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import {
  ESTADOS_VALORACION,
  REGLA_CUMPLIDA,
  VENTANA_SUGERIDA,
  DIAS_HABILES_NUESTRO,
  CALENDARIO_ALERTAS,
  BLOQUEOS_DUROS,
  JUSTIFICACIONES,
  KPIS,
  estadoDeValoracion,
  estadoInfo,
} from './cumplimiento'

/**
 * Manual §7 applied to the capture on screen.
 *
 * The engine — states, windows, escalation — is Etapa 5 of the §12.2 route and
 * needs persisted assessments, an agenda and a notifier. None exist. So the
 * panel does the one thing it honestly can: it names the state THIS capture is
 * in, using the specification's own vocabulary, and shows the rest of §7 as the
 * reference it is.
 *
 * The state it will almost always show is «En borrador», and that is the point.
 * «Una visita NO se marca como cumplida por haber ocurrido» — with signing
 * disabled pending Legal, nothing in this prototype can ever reach Cumplida,
 * and a specialist should see that rather than assume a finished capture counts.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function EstadoCumplimiento({ capturaIniciada = false, camposCompletos = false }) {
  const { lang } = useLanguage()

  // No target date exists without a persisted schedule, so the window and the
  // calendar cannot be evaluated — only the draft/complete axis can.
  const clave = estadoDeValoracion({ capturaIniciada, camposCompletos })
  const info = estadoInfo(clave)

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-3">
      <div className="flex items-center gap-2 mb-1">
        <FileClock className="w-4 h-4 text-turquesa-txt" />
        <span className="font-display font-semibold text-[13.5px] text-ink">
          {lang === 'en' ? 'Compliance state' : 'Estado de cumplimiento'}
        </span>
        <span className="text-[11px] text-brand-muted">Manual §7</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="px-3 py-1.5 rounded-pill bg-white/60 border border-white/70 text-[12.5px] font-medium text-ink">
          {t(info.label, lang)}
        </span>
        <span className="text-[12px] text-brand-muted">{t(info.significa, lang)}</span>
      </div>
      <p className="mt-1 text-[11.5px] text-brand-muted">
        {lang === 'en' ? 'Visible to' : 'Lo ve'}: {t(info.ve, lang)}
      </p>

      <p className="mt-2 text-[12px] leading-relaxed text-amber-900 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-3 py-2">
        {t(REGLA_CUMPLIDA, lang)}
      </p>

      <details className="mt-2">
        <summary className="text-[11.5px] text-brand-muted cursor-pointer min-h-[44px] flex items-center gap-1.5">
          <Lock className="w-3 h-3" />
          {lang === 'en'
            ? 'The rest of §7 — window, escalation, hard blocks and indicators — is specified but not running'
            : 'El resto del §7 —ventana, escalamiento, bloqueos duros e indicadores— está especificado pero no funciona'}
        </summary>

        <div className="mt-2 space-y-3">
          <div>
            <p className="font-display font-semibold text-[12.5px] text-ink mb-1">
              {lang === 'en' ? 'Window and escalation calendar' : 'Ventana y calendario de alertas'}
            </p>
            <p className="text-[11.5px] text-brand-muted mb-1.5">
              {lang === 'en'
                ? `Suggested window: ${VENTANA_SUGERIDA.habilesAntes} working days before and ${VENTANA_SUGERIDA.habilesDespues} after the target date, configurable per specialty — pending decision ${VENTANA_SUGERIDA.decisionPendiente.numero} with ${t(VENTANA_SUGERIDA.decisionPendiente.decide, lang)}.`
                : `Ventana sugerida: ${VENTANA_SUGERIDA.habilesAntes} días hábiles antes y ${VENTANA_SUGERIDA.habilesDespues} después de la fecha objetivo, configurable por especialidad — decisión pendiente ${VENTANA_SUGERIDA.decisionPendiente.numero} con ${t(VENTANA_SUGERIDA.decisionPendiente.decide, lang)}.`}
            </p>
            <p className="text-[11px] text-brand-muted mb-1.5">✚ {t(DIAS_HABILES_NUESTRO.nota, lang)}</p>
            <ul className="space-y-1">
              {CALENDARIO_ALERTAS.map((c) => (
                <li key={c.clave} className="flex gap-2 text-[11.5px] leading-snug">
                  <span className="font-mono text-brand-muted shrink-0 min-w-[44px]">{t(c.momento, lang)}</span>
                  <span>
                    <span className="text-ink">{t(c.accion, lang)}</span>
                    <span className="text-brand-muted"> · {t(c.aQuien, lang)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-display font-semibold text-[12.5px] text-ink mb-1">
              {lang === 'en' ? 'Hard blocks' : 'Bloqueos duros'}
            </p>
            <ul className="space-y-1">
              {BLOQUEOS_DUROS.map((b) => (
                <li key={b.clave} className="text-[11.5px] leading-snug text-brand-muted">
                  {t(b.texto, lang)}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11.5px] text-brand-muted">
              {lang === 'en' ? 'Closed catalog of justifications' : 'Catálogo cerrado de justificaciones'}:{' '}
              {JUSTIFICACIONES.map((j) => t(j.label, lang)).join(' · ')}
            </p>
          </div>

          <div>
            <p className="font-display font-semibold text-[12.5px] text-ink mb-1">
              {lang === 'en' ? 'The seven compliance indicators' : 'Los siete indicadores de cumplimiento'}
            </p>
            <ul className="space-y-1">
              {KPIS.map((k) => (
                <li key={k.clave} className="flex flex-wrap gap-x-2 text-[11.5px] leading-snug">
                  <span className="text-ink">{t(k.indicador, lang)}</span>
                  <span className="text-brand-muted">
                    {t(k.meta, lang)} · {t(k.frecuencia, lang)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 flex items-start gap-1.5 text-[11.5px] text-amber-700">
              <Info className="w-3 h-3 shrink-0 mt-0.5" />
              {lang === 'en'
                ? 'None of the seven is measured: every one counts over signed, persisted assessments, and nothing is persisted. They are shown as targets, not as results — a zero here would read as a failing score rather than an absent one.'
                : 'Ninguno de los siete se mide: todos cuentan sobre valoraciones firmadas y persistidas, y nada se persiste. Se muestran como metas, no como resultados — un cero aquí se leería como una calificación reprobatoria y no como una ausencia.'}
            </p>
          </div>

          <p className="text-[11.5px] text-brand-muted">
            {lang === 'en'
              ? `The seven states are ${ESTADOS_VALORACION.map((e) => t(e.label, lang)).join(', ')}. Only the draft axis can be evaluated here: without a persisted target date there is no window to be inside or past.`
              : `Los siete estados son ${ESTADOS_VALORACION.map((e) => t(e.label, lang)).join(', ')}. Aquí sólo se puede evaluar el eje del borrador: sin fecha objetivo persistida no hay ventana dentro o fuera de la cual estar.`}
          </p>
        </div>
      </details>
    </div>
  )
}
