import { AlertOctagon, ShieldAlert, PhoneOff } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import ItemList from './ItemList'
import { tamizajePositivo, tamizajeIncompleto } from './tamizaje'

/**
 * F-03 · 3.2 «Tamizaje de seguridad» — the only block in the whole system that
 * raises a red alert at the moment of capture.
 *
 * The cuadernillo is emphatic: "Este bloque no se puede omitir ni dejar en
 * blanco." An affirmative on PSI-SEG-02 or PSI-SEG-03 opens a six-step
 * protocol, reproduced verbatim below.
 *
 * ⚠ SAFETY-CRITICAL HONESTY. Stage 2 has no backend, so the alert is NOT sent
 * and nobody is notified. A clinician who believed the system had already
 * called Geriatrics could reasonably delay calling them personally — which is
 * exactly the harm this screen exists to prevent. The banner therefore says so
 * in the strongest terms available, and the protocol is presented as steps the
 * clinician must perform, not as steps the system has taken.
 *
 * Two things must be settled before this can ever be live (both are in the
 * Solicitud de Definiciones): which system role «Dirección Clínica» maps to —
 * none of our thirteen carries that name — and Legal's written requirements for
 * the pathway (who is accountable, response deadline, retention period).
 */

const PROTOCOLO = [
  {
    es: 'El sistema marca alerta roja y notifica en el momento a Geriatría, Médico Familiar y Dirección Clínica.',
    en: 'The system raises a red alert and immediately notifies Geriatrics, the Family Physician and Clinical Direction.',
  },
  {
    es: 'No se deja al residente solo hasta completar el plan de seguridad.',
    en: 'The resident is not left alone until the safety plan is complete.',
  },
  {
    es: 'Se abre el formato de plan de seguridad: retiro de medios de riesgo por enfermería, acompañamiento reforzado por turno, y contacto con la familia o representante.',
    en: 'The safety-plan form opens: removal of means by nursing, reinforced per-shift accompaniment, and contact with the family or representative.',
  },
  {
    es: 'Valoración médica el mismo día y revisión de psicofármacos.',
    en: 'Same-day medical assessment and psychotropic review.',
  },
  {
    es: 'Reevaluación psicológica en menos de 72 horas, sin esperar la siguiente visita programada.',
    en: 'Psychological re-evaluation within 72 hours, without waiting for the next scheduled visit.',
  },
  {
    es: 'El caso entra al Morning Briefing del día siguiente como primer punto.',
    en: 'The case enters the next day’s Morning Briefing as the first item.',
  },
]

export default function TamizajeSeguridad({ items, responses, onChange, showFieldId }) {
  const { lang } = useLanguage()
  const positivo = tamizajePositivo(responses)
  const sinResponder = tamizajeIncompleto(items, responses)

  return (
    <div>
      <div className="rounded-2xl border border-violeta/40 bg-violeta/10 px-4 py-3 flex gap-3 mb-4">
        <ShieldAlert className="w-4 h-4 text-violeta-txt shrink-0 mt-0.5" />
        <p className="text-[12.5px] leading-relaxed text-ink">
          {lang === 'en' ? (
            <>
              <b>Mandatory at every visit.</b> This block cannot be skipped or left blank. It is the only one in the
              system that raises a red alert at the moment of capture.
            </>
          ) : (
            <>
              <b>Obligatorio en cada visita.</b> Este bloque no se puede omitir ni dejar en blanco. Es el único del
              sistema que dispara alerta roja en el mismo momento de la captura.
            </>
          )}
        </p>
      </div>

      <ItemList items={items} responses={responses} onChange={onChange} showFieldId={showFieldId} />

      {sinResponder.length > 0 && (
        <p className="text-[12.5px] text-amber-700 mb-4">
          {lang === 'en'
            ? `${sinResponder.length} safety question(s) unanswered — the form cannot be signed.`
            : `Faltan ${sinResponder.length} pregunta(s) de seguridad — el formato no se puede firmar.`}
        </p>
      )}

      {positivo && (
        <div className="rounded-2xl border-2 border-red-500/60 bg-red-500/10 p-4">
          <div className="flex items-start gap-3 mb-3">
            <AlertOctagon className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-display font-bold text-[15px] text-red-900">
                Riesgo de autolesión — protocolo inmediato
              </p>
              <p className="text-[12.5px] text-red-800">
                Respuesta afirmativa en el tamizaje de seguridad (PSI-SEG-02 / PSI-SEG-03).
              </p>
            </div>
          </div>

          {/* The honest part. Do not soften this. */}
          <div className="rounded-xl border border-red-500/45 bg-white/70 px-3.5 py-3 mb-3 flex gap-2.5">
            <PhoneOff className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <p className="text-[12.5px] leading-relaxed text-red-900">
              {lang === 'en' ? (
                <>
                  <b>The system has NOT notified anyone.</b> This prototype sends no alerts: there is no server behind
                  it. Notify Geriatrics, the Family Physician and Clinical Direction yourself, now, and do not rely on
                  the system for this notice.
                </>
              ) : (
                <>
                  <b>El sistema NO ha notificado a nadie.</b> Este prototipo no envía alertas: no hay servidor detrás.
                  Avise usted mismo, ahora, a Geriatría, al Médico Familiar y a Dirección Clínica, y no se apoye en el
                  sistema para este aviso.
                </>
              )}
            </p>
          </div>

          <p className="text-[12px] font-semibold text-red-900 mb-1.5">
            {lang === 'en' ? 'Protocol to carry out:' : 'Protocolo a ejecutar:'}
          </p>
          <ol className="space-y-1.5">
            {PROTOCOLO.map((p, i) => (
              <li key={i} className="flex gap-2.5 text-[12.5px] leading-relaxed text-red-900">
                <span className="shrink-0 w-5 h-5 rounded-full bg-red-500/20 text-red-800 text-[11px] font-semibold flex items-center justify-center">
                  {i + 1}
                </span>
                <span>{p[lang] ?? p.es}</span>
              </li>
            ))}
          </ol>

          <p className="mt-3 pt-3 border-t border-red-500/25 text-[11.5px] text-red-800">
            Pendiente para que el paso 1 sea real: definir a qué rol del sistema corresponde «Dirección Clínica» —
            ninguno de los trece se llama así — y los requisitos escritos de Legal para esta ruta (responsable, plazo de
            respuesta y periodo de conservación). Ambos están en la Solicitud de Definiciones.
          </p>
        </div>
      )}
    </div>
  )
}
