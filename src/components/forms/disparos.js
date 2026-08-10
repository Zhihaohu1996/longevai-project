/**
 * Manual §8 — «Reglas de disparo cruzado entre especialistas».
 *
 * «Esta tabla es la que convierte cinco consultas paralelas en un programa. Son
 *  reglas automáticas: no dependen de que un especialista se acuerde de
 *  avisarle a otro.»
 *
 * Eleven rules, transcribed verbatim. Each one carries its published condition,
 * its published action, and a predicate — or `null` where the data the rule
 * needs does not exist yet, with the blocker named.
 *
 * The predicates are here rather than in a screen for the reason the scale
 * engine is: this is what the server will have to run when there is one. The
 * Manual §12.2 route says not to build that backend before the pilot ends, so
 * today the rules evaluate the capture in front of the specialist and say
 * plainly that nothing was sent — «no dependen de que un especialista se
 * acuerde de avisarle a otro» is precisely what is NOT true yet.
 *
 * Nothing below is ours. Where a rule cannot be evaluated, it says so instead
 * of guessing a substitute condition.
 */

import { tamizajePositivo } from './tamizaje'

const r = (clave, condicionEs, condicionEn, accionEs, accionEn, extra = {}) => ({
  clave,
  condicion: { es: condicionEs, en: condicionEn },
  accion: { es: accionEs, en: accionEn },
  // `lee` returns the rule's input, or null/undefined when the platform cannot
  // supply it. `dispara` judges that input. Keeping them apart is what lets the
  // evaluator tell "did not fire" from "cannot tell" — a predicate that returns
  // false for a missing input silently reports every rule as clear.
  lee: null,
  dispara: null,
  bloqueadoPor: null,
  ...extra,
})

/**
 * The order is the table's own. Rules 1-9 come from the §8 page, 10-11 from its
 * continuation on the following page.
 */
export const DISPAROS_CRUZADOS = [
  r(
    'SARC_F_4',
    'SARC-F igual o mayor a 4 en nutrición',
    'SARC-F 4 or more in nutrition',
    'Abre plan proteico y notifica a fisioterapia para trabajo de fuerza. Ambos quedan vinculados al mismo problema.',
    'Opens a protein plan and notifies physiotherapy for strength work. Both are linked to the same problem.',
    { lee: (c) => c.escalas?.SARC_F, dispara: (v) => v >= 4 },
  ),
  r(
    'SPPB_6',
    'SPPB igual o menor a 6 en fisioterapia',
    'SPPB 6 or less in physiotherapy',
    'Solicita a nutrición revisar aporte proteico y a medicina revisar fármacos que afectan la marcha.',
    'Asks nutrition to review protein intake and medicine to review drugs that affect gait.',
    { lee: (c) => c.escalas?.SPPB, dispara: (v) => v <= 6 },
  ),
  r(
    'PESO_5PCT',
    'Pérdida de peso mayor a 5 % en 3 meses',
    'Weight loss greater than 5 % in 3 months',
    'Alerta roja, revisión médica en menos de 72 horas y valoración nutricional adelantada.',
    'Red alert, medical review within 72 hours and a nutritional assessment brought forward.',
    {
      bloqueadoPor: {
        es: 'Requiere la curva de peso del residente unida a esta valoración. El peso se registra como signo vital, pero las valoraciones no se persisten, así que no hay contra qué comparar. La regla en sí está implementada en antropometria.js (alertaPeso) y dispara en cuanto exista el histórico.',
        en: 'Requires the resident’s weight curve joined to this assessment. Weight is recorded as a vital sign, but assessments are not persisted, so there is nothing to compare against. The rule itself is implemented in antropometria.js (alertaPeso) and fires as soon as history exists.',
      },
    },
  ),
  r(
    'GDS_15_10',
    'GDS-15 igual o mayor a 10',
    'GDS-15 10 or more',
    'Notifica a médico familiar para revisión de antidepresivo y a gerontología para plan de vinculación.',
    'Notifies the family physician to review the antidepressant and gerontology for a connection plan.',
    { lee: (c) => c.escalas?.GDS_15, dispara: (v) => v >= 10 },
  ),
  r(
    'TAMIZAJE_SEGURIDAD',
    'Respuesta afirmativa en el tamizaje de seguridad psicológica',
    'An affirmative answer in the psychological safety screening',
    'Alerta roja inmediata a geriatría, medicina y dirección clínica. Plan de seguridad el mismo día.',
    'Immediate red alert to geriatrics, medicine and clinical direction. Safety plan the same day.',
    {
      // Available once either of the two affirmative items has been answered;
      // a negative screening is a real answer, not a missing one.
      lee: (c) => {
        const r = c.respuestas ?? {}
        return r['PSI-SEG-02'] == null && r['PSI-SEG-03'] == null ? null : r
      },
      dispara: (r) => tamizajePositivo(r),
    },
  ),
  r(
    'EAT_10_3',
    'EAT-10 igual o mayor a 3',
    'EAT-10 3 or more',
    'Cambia la textura en el MRP de cocina, avisa a enfermería y solicita valoración de deglución.',
    'Changes the texture in the kitchen MRP, notifies nursing and requests a swallowing assessment.',
    { lee: (c) => c.escalas?.EAT_10, dispara: (v) => v >= 3 },
  ),
  r(
    'MASTICACION',
    'Problema de masticación o prótesis',
    'A chewing or denture problem',
    'Genera interconsulta odontológica y ajuste de textura.',
    'Generates a dentistry referral and a texture adjustment.',
    {
      lee: (c) => c.respuestas?.['NUT-ENT-02'],
      dispara: (v) => v !== 'SIN_PROBLEMA',
    },
  ),
  r(
    'CAIDA',
    'Registro de una caída',
    'A recorded fall',
    'Adelanta la valoración de fisioterapia, dispara revisión farmacológica y entra al Morning Briefing del día siguiente.',
    'Brings the physiotherapy assessment forward, triggers a medication review and enters the next day’s Morning Briefing.',
    { lee: (c) => c.respuestas?.['ENF-EVT-01'], dispara: (v) => v === 'CAIDA' },
  ),
  r(
    'DOLOR_4_TRES_DIAS',
    'Dolor igual o mayor a 4 sostenido tres días',
    'Pain 4 or more sustained for three days',
    'Notifica al médico familiar y suspende progresión del plan de fisioterapia.',
    'Notifies the family physician and suspends progression of the physiotherapy plan.',
    {
      bloqueadoPor: {
        es: 'Requiere la serie diaria de dolor de F-06 (ENF-DIA-05) sobre tres días. F-06 ya captura el dolor por turno, pero nada lo persiste, así que la condición «sostenido tres días» no se puede evaluar. Un dolor de 4 en una sola captura NO cumple esta regla.',
        en: 'Requires F-06’s daily pain series (ENF-DIA-05) over three days. F-06 already captures pain per shift, but nothing persists it, so the "sustained for three days" condition cannot be evaluated. A single reading of 4 does NOT meet this rule.',
      },
    },
  ),
  r(
    'ADHERENCIA_60',
    'Adherencia menor a 60 % en cualquier plan',
    'Adherence under 60 % in any plan',
    'Notifica al especialista antes de su siguiente visita, con el motivo más frecuente de incumplimiento.',
    'Notifies the specialist before their next visit, with the most frequent reason for non-compliance.',
    {
      // Evaluable since the Manual §6 plan engine landed: F-01 generates the
      // cards, F-06 records the marks, and adherence is computed from them
      // (planes.js). `lee` receives { pct, motivoFrecuente } from the caller,
      // or null while no marks exist — no marks is SIN_DATOS, not "compliant".
      lee: (c) => (c.adherencia?.pct != null ? c.adherencia : null),
      dispara: (a) => a.pct < 60,
    },
  ),
  r(
    'POLIFARMACIA_5',
    'Cinco o más fármacos activos',
    'Five or more active drugs',
    'Marca polifarmacia y agenda revisión estructurada en la visita ampliada del médico familiar.',
    'Flags polypharmacy and schedules a structured review at the family physician’s expanded visit.',
    {
      lee: (c) => c.farmacosActivos,
      dispara: (v) => v >= 5,
      parcial: {
        es: 'El conteo se calcula, pero el contenido de la «revisión estructurada» es STOPP/START, un conjunto de criterios con derechos de autor cuya autorización está solicitada a Legal.',
        en: 'The count is computed, but the content of the "structured review" is STOPP/START, a copyrighted criteria set whose authorisation is requested from Legal.',
      },
    },
  ),
]

/** How many of the eleven the platform can evaluate at all today. */
export function disparosEvaluables() {
  return DISPAROS_CRUZADOS.filter((d) => d.dispara != null)
}

/**
 * Evaluate the whole table against what is on screen right now.
 *
 * `contexto` carries only what the caller actually has: `respuestas` (the
 * current capture), `escalas` (totals already computed by the form) and
 * `farmacosActivos`. A rule whose inputs are absent reports SIN_DATOS rather
 * than false — "we cannot tell" and "it did not fire" are different answers,
 * and collapsing them is how a cross-trigger table quietly stops working.
 */
export function evaluarDisparos(contexto = {}) {
  return DISPAROS_CRUZADOS.map((d) => {
    if (d.dispara == null) return { regla: d, estado: 'NO_COMPUTABLE' }
    const valor = d.lee(contexto)
    if (valor == null || Number.isNaN(valor)) return { regla: d, estado: 'SIN_DATOS' }
    return { regla: d, estado: d.dispara(valor) ? 'DISPARADA' : 'NO_DISPARADA', valor }
  })
}

/** Only the rules that fired, for the panel that has to be read in a hurry. */
export function disparadas(contexto = {}) {
  return evaluarDisparos(contexto).filter((e) => e.estado === 'DISPARADA')
}
