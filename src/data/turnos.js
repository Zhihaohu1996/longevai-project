/**
 * The nursing shifts, in one place.
 *
 * What the documents publish: F-06's cadence is «Cada turno, todos los días del
 * ciclo», its duration «Menos de 2 minutos por residente por turno», its main
 * view «tarjetas del turno», and reactivo ENF-DIA-02 reads «Líquidos totales
 * del turno». F-01's FIS-PLAN-06 names «el turno nocturno» and F-02 names «turno
 * vespertino». So the shift is a published dimension of the work, and two of the
 * three names are printed in the cuadernillos.
 *
 * ✚ OURS: the hour boundaries below. No leadership document states where a
 * shift starts or ends — they come from the nursing dashboard this platform
 * already runs. Anything keyed by them inherits that, and says so on screen.
 *
 * Kept as one module because the catalog had already been written out three
 * separate times (the card store's boundaries, the plan editor's options, the
 * shift board's labels). Three copies of a list is a divergence waiting for the
 * first person to edit one of them.
 */

export const TURNOS = [
  { valor: 'MATUTINO', label: { es: 'Matutino', en: 'Morning' }, desde: 6, hasta: 14 },
  { valor: 'VESPERTINO', label: { es: 'Vespertino', en: 'Afternoon' }, desde: 14, hasta: 22 },
  { valor: 'NOCTURNO', label: { es: 'Nocturno', en: 'Night' }, desde: 22, hasta: 6 },
]

/** In the order a day runs. */
export const TURNOS_ORDEN = TURNOS.map((t) => t.valor)

export const TURNO_LABEL = Object.fromEntries(TURNOS.map((t) => [t.valor, t.label]))

/** The shift an hour-of-day falls in. Nocturno wraps midnight. */
export function turnoDe(horas) {
  for (const t of TURNOS) {
    if (t.desde < t.hasta ? horas >= t.desde && horas < t.hasta : horas >= t.desde || horas < t.hasta) {
      return t.valor
    }
  }
  return TURNOS[TURNOS.length - 1].valor
}

/**
 * The LOCAL calendar date, never toISOString().
 *
 * A shift that starts at 22:00 in Mexico is already the next day in UTC, so an
 * ISO date would file the night shift's work under tomorrow. This bug already
 * happened once, on a real machine, to a nursing card.
 */
export function fechaLocal(ms) {
  const d = new Date(ms)
  const p2 = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}

/**
 * Which capture instance a moment belongs to: «cada turno, todos los días».
 *
 * The night shift spanning midnight files under the day it STARTED — a nurse
 * working 22:00–06:00 is doing one shift, not two, and splitting their capture
 * at midnight would strand the first two hours in a record nobody reopens.
 */
export function instanciaDe(ms) {
  const d = new Date(ms)
  const turno = turnoDe(d.getHours())
  const inicioDeNoche = turno === 'NOCTURNO' && d.getHours() < 6
  // Before 06:00 the night shift began yesterday.
  const base = inicioDeNoche ? ms - 24 * 3_600_000 : ms
  return { fecha: fechaLocal(base), turno }
}
