/**
 * Safety-screening logic for F-03 §3.2, kept apart from the component so it can
 * be unit-tested without a DOM and reused by anything that needs to know a
 * resident is at risk.
 */

/**
 * True when the screening is positive.
 *
 * The cuadernillo's protocol fires on "cualquier respuesta afirmativa en el
 * tamizaje de seguridad", and its own heading names which two: «PROTOCOLO
 * AUTOMÁTICO SI PSI-SEG-02 O PSI-SEG-03 SON AFIRMATIVOS». PSI-SEG-01 ("ya no
 * vale la pena seguir") is graded rather than affirmative and does NOT fire the
 * protocol on its own — but it is still a mandatory answer, so it is checked for
 * completeness separately.
 *
 * The comparison is against the published LABEL key, not the number 1: these
 * three reactivos print no scores in the booklet, so carrying numeric keys put
 * an invented risk gradation on the screen of the one block that raises an
 * immediate red alert.
 */
export function tamizajePositivo(responses = {}) {
  return responses['PSI-SEG-02'] === 'SI' || responses['PSI-SEG-03'] === 'SI'
}

/** Mandatory screening items still unanswered — the form cannot be signed. */
export function tamizajeIncompleto(items = [], responses = {}) {
  return items.filter((i) => !i.muestraSi && responses[i.id] == null).map((i) => i.id)
}
