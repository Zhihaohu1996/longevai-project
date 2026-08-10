/**
 * MED-06 «Ingesta e hidratación» — the traffic light F-04 requires the system
 * to derive rather than ask for: "semáforo tomado automáticamente del promedio
 * semanal de charola registrado por enfermería".
 *
 * Kept apart from the component so the arithmetic and the band boundaries are
 * unit-tested, and so the one inferred boundary is visible in one place.
 */

/**
 * F-02's Bloque 1 publishes a single cut-off for tray intake — "alerta
 * automática si promedio semanal menor a 75 %". The split between «disminuida»
 * and «muy disminuida» is NOT published anywhere in the cuadernillo; 50 % is
 * taken from the ENF-DIA-01 capture bands (<25 / 25-50 / 50-75 / >75) and is
 * marked `publicado: false` so the UI can say so instead of presenting an
 * inference as a rule.
 */
export const BANDAS_INGESTA = [
  { min: 75, key: 'ADECUADA', label: { es: 'Adecuada', en: 'Adequate' }, semaforo: 'GREEN', publicado: true },
  { min: 50, key: 'DISMINUIDA', label: { es: 'Disminuida', en: 'Reduced' }, semaforo: 'AMBER', publicado: false },
  { min: 0, key: 'MUY_DISMINUIDA', label: { es: 'Muy disminuida', en: 'Greatly reduced' }, semaforo: 'RED', publicado: false },
]

/** Manual §8, regla 11: five or more active drugs flags polypharmacy. */
export const UMBRAL_POLIFARMACIA = 5

/**
 * Average tray percentage over the most recent seven distinct recorded days.
 *
 * Days rather than rows, because a resident with three meals logged on one day
 * and one on another must not have the fuller day count more heavily than the
 * calendar suggests — and because "promedio semanal" is a week of days.
 */
export function promedioSemanal(entries = []) {
  if (!entries.length) return null
  const dias = [...new Set(entries.map((e) => e.date))].sort().slice(-7)
  if (!dias.length) return null
  // Mean of DAILY means — averaging rows let a three-meal day outvote a
  // one-meal day, which is exactly what the contract above rules out.
  const porDia = dias.map((d) => {
    const del = entries.filter((e) => e.date === d)
    return del.reduce((s, e) => s + e.percent, 0) / del.length
  })
  return porDia.reduce((s, x) => s + x, 0) / porDia.length
}

/** Distinct days present in the entries — shown so the average is readable. */
export function diasRegistrados(entries = []) {
  return new Set(entries.map((e) => e.date)).size
}

export function bandaIngesta(promedio) {
  if (promedio == null) return null
  return BANDAS_INGESTA.find((b) => promedio >= b.min) ?? BANDAS_INGESTA[BANDAS_INGESTA.length - 1]
}
