import { Zap, Lock, CircleAlert, HelpCircle } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { evaluarDisparos, DISPAROS_CRUZADOS } from './disparos'

/**
 * Manual §8's cross-trigger table, evaluated against the capture on screen.
 *
 * It sits in Block 7 because that is where the specialist decides what alert to
 * leave for the team, and this is the list of things the system was supposed to
 * have raised on its own by then. «Son reglas automáticas: no dependen de que
 * un especialista se acuerde de avisarle a otro» — which is exactly what is not
 * true yet, and the panel says so where it matters rather than in a footnote.
 *
 * Three states are distinct on purpose:
 *   · DISPARADA — the condition is met right now, and nobody was told.
 *   · NO_COMPUTABLE — the rule needs data the platform does not hold.
 *   · SIN_DATOS — this form simply does not capture that rule's input.
 * The last two look alike on a screen that lumps them together, and they are
 * different problems: one is a gap in the platform, the other is just a rule
 * belonging to a different specialist.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function DisparosCruzados({ respuestas, escalas, farmacosActivos = null, adherencia = null }) {
  const { lang } = useLanguage()
  const estados = evaluarDisparos({ respuestas, escalas, farmacosActivos, adherencia })

  const disparadas = estados.filter((e) => e.estado === 'DISPARADA')
  const noComputables = estados.filter((e) => e.estado === 'NO_COMPUTABLE')

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-3">
      <div className="flex items-center gap-2 mb-1">
        <Zap className="w-4 h-4 text-turquesa-txt" />
        <span className="font-display font-semibold text-[13.5px] text-ink">
          {lang === 'en' ? 'Cross-specialist triggers' : 'Disparo cruzado entre especialistas'}
        </span>
        <span className="text-[11px] text-brand-muted">Manual §8</span>
      </div>
      <p className="text-[11.5px] text-brand-muted mb-2">
        {lang === 'en'
          ? `${DISPAROS_CRUZADOS.length} automatic rules. "They do not depend on one specialist remembering to tell another" — which is what is not true yet: nothing here has been sent.`
          : `${DISPAROS_CRUZADOS.length} reglas automáticas. «No dependen de que un especialista se acuerde de avisarle a otro» — que es justo lo que todavía no es cierto: nada de esto se ha enviado.`}
      </p>

      {disparadas.length === 0 ? (
        <p className="text-[12.5px] text-brand-muted">
          {lang === 'en'
            ? 'No rule is met by what is captured so far.'
            : 'Ninguna regla se cumple con lo capturado hasta ahora.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {disparadas.map(({ regla }) => (
            <li
              key={regla.clave}
              className="rounded-2xl border border-amber-500/40 bg-amber-500/12 px-3 py-2.5 flex gap-2"
            >
              <CircleAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-[12.5px] leading-relaxed">
                <b className="text-ink">{t(regla.condicion, lang)}</b>
                <div className="text-amber-900">{t(regla.accion, lang)}</div>
                {regla.parcial && <div className="text-[11.5px] text-brand-muted mt-0.5">{t(regla.parcial, lang)}</div>}
                {regla.clave === 'ADHERENCIA_60' && adherencia?.motivoFrecuente && (
                  <div className="text-[11.5px] text-brand-muted mt-0.5">
                    {lang === 'en' ? 'Most frequent reason' : 'Motivo más frecuente'}:{' '}
                    {t(adherencia.motivoFrecuente.label, lang)} ×{adherencia.motivoFrecuente.veces}
                  </div>
                )}
                <div className="text-[11.5px] text-ink mt-1">
                  <b>
                    {lang === 'en'
                      ? 'Not sent. Raise it yourself.'
                      : 'No se ha enviado. Levántelo usted mismo.'}
                  </b>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {noComputables.length > 0 && (
        <details className="mt-2">
          <summary className="text-[11.5px] text-brand-muted cursor-pointer min-h-[44px] flex items-center gap-1.5">
            <Lock className="w-3 h-3" />
            {lang === 'en'
              ? `${noComputables.length} of the ${DISPAROS_CRUZADOS.length} rules cannot be evaluated by the platform yet`
              : `${noComputables.length} de las ${DISPAROS_CRUZADOS.length} reglas todavía no las puede evaluar la plataforma`}
          </summary>
          <ul className="mt-1 space-y-1.5">
            {noComputables.map(({ regla }) => (
              <li key={regla.clave} className="flex gap-2 text-[11.5px] leading-snug">
                <HelpCircle className="w-3 h-3 text-brand-muted shrink-0 mt-0.5" />
                <span>
                  <span className="text-ink">{t(regla.condicion, lang)}</span>
                  <span className="text-amber-700"> — {t(regla.bloqueadoPor, lang)}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
