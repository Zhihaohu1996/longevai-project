/**
 * Manual §11 — «Calendario maestro del ciclo».
 *
 * The Manual prints a 16-row table with six columns: Sem · Geriatra ·
 * Méd. fam. · Fisio · Psico · Nutri · Hito.
 *
 * WHY THE COLUMNS ARE NOT A GUESS. The PDF flattens that table into a run of
 * bullets, so which discipline owns which mark is not readable from the text
 * alone. It does not have to be: each cuadernillo publishes its own cadence
 * (F-05 weeks 1, 8 and 16; F-04 every week; F-01 weeks 2, 6, 10, 14; F-03
 * weeks 2, 5, 8, 11, 14; F-02 weeks 2, 8, 14), and those five cadences
 * reproduce the Manual's per-week bullet counts exactly, week by week, with no
 * slack. The assignment below is forced by the documents rather than inferred
 * from them.
 *
 * Nothing here is ours. The unresolved frequency question is transcribed as
 * DECISION_FRECUENCIAS and left unresolved.
 */

export const SEMANAS_DEL_CICLO = 16

/** The six columns of the table, in its order. */
export const DISCIPLINAS = [
  { clave: 'GERIATRA', label: { es: 'Geriatra', en: 'Geriatrician' }, formato: 'F-05', semanas: [1, 8, 16] },
  {
    clave: 'MEDICO_FAMILIAR',
    label: { es: 'Méd. fam.', en: 'Family phys.' },
    formato: 'F-04',
    semanas: Array.from({ length: SEMANAS_DEL_CICLO }, (_, i) => i + 1),
  },
  { clave: 'FISIO', label: { es: 'Fisio', en: 'Physio' }, formato: 'F-01', semanas: [2, 6, 10, 14] },
  { clave: 'PSICO', label: { es: 'Psico', en: 'Psych' }, formato: 'F-03', semanas: [2, 5, 8, 11, 14] },
  { clave: 'NUTRI', label: { es: 'Nutri', en: 'Nutrition' }, formato: 'F-02', semanas: [2, 8, 14] },
]

/**
 * Marks the table prints beside a bullet. Week 8 for the geriatrician is the
 * only hollow one — «○ Corte» — which matches F-05's own header: «Semanas 1 y
 * 16 del ciclo. Corte intermedio en la semana 8.» It is a cut, not a full visit.
 */
export const ANOTACIONES = {
  '1:GERIATRA': { es: 'VGI', en: 'VGI' },
  '2:FISIO': { es: 'Basal', en: 'Baseline' },
  '2:PSICO': { es: 'Basal', en: 'Baseline' },
  '2:NUTRI': { es: 'Basal', en: 'Baseline' },
  '8:GERIATRA': { es: 'Corte', en: 'Cut' },
  '14:FISIO': { es: 'Final', en: 'Final' },
  '14:PSICO': { es: 'Final', en: 'Final' },
  '14:NUTRI': { es: 'Final', en: 'Final' },
  '16:GERIATRA': { es: 'Revisión', en: 'Review' },
}

/** The geriatrician's week 8 is the hollow bullet: a cut, not a visit. */
export const PARCIALES = new Set(['8:GERIATRA'])

/** «Hito» — the eight named milestones, on the weeks that carry one. */
export const HITOS = {
  1: { es: 'Cuadro de Prioridades', en: 'Cuadro de Prioridades' },
  2: { es: 'Planes activos', en: 'Plans active' },
  4: { es: 'Visita médica ampliada', en: 'Expanded medical visit' },
  8: { es: 'Corte medio del ciclo', en: 'Mid-cycle cut' },
  12: { es: 'Visita médica ampliada', en: 'Expanded medical visit' },
  14: { es: 'Cierre de disciplinas', en: 'Disciplines close' },
  15: { es: 'Consolidación de datos', en: 'Data consolidation' },
  16: { es: 'Informe a familia y reinicio', en: 'Family report and restart' },
}

/**
 * «DECISIÓN PENDIENTE SOBRE LAS FRECUENCIAS» — transcribed whole, because it is
 * the reason the calendar cannot yet be turned into a schedule, and because it
 * is Manual §12.1 decision 1.
 */
export const DECISION_FRECUENCIAS = {
  numero: 1,
  decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
  texto: {
    es: 'Con las frecuencias actuales, psicología (cada 3 semanas) y nutrición (cada 6 semanas) no caben en múltiplos exactos de 16: 16 ÷ 3 = 5.33 y 16 ÷ 6 = 2.67. Si se agenda por intervalo puro, cada ciclo las visitas se desfasan y en tres o cuatro ciclos ya no se sabe qué visita corresponde a qué fase, lo que rompe la comparabilidad entre residentes. Recomendación: anclar las visitas a las semanas del ciclo, aceptando un intervalo un poco mayor en el cruce entre ciclos. Alternativa más limpia para nutrición: cada 8 semanas, exactamente dos visitas por ciclo.',
    en: 'With the current frequencies, psychology (every 3 weeks) and nutrition (every 6 weeks) do not fit exact multiples of 16: 16 ÷ 3 = 5.33 and 16 ÷ 6 = 2.67. Scheduling by pure interval drifts each cycle, and within three or four cycles it is no longer clear which visit belongs to which phase, which breaks comparability between residents. Recommendation: anchor visits to the weeks of the cycle, accepting a slightly longer interval at the crossing between cycles. A cleaner alternative for nutrition: every 8 weeks, exactly two visits per cycle.',
  },
  notaAdicional: {
    es: 'La arquitectura de LongevAI describe a la nutrióloga con monitoreo diario y reporte bimestral, mientras que la operación actual es cada 6 semanas. Conviene unificar el criterio en un solo documento antes de programar la agenda.',
    en: 'The LongevAI architecture describes the nutritionist with daily monitoring and a bimonthly report, while current operations run every 6 weeks. The criterion should be unified in a single document before the agenda is programmed.',
  },
}

const clave = (semana, disciplina) => `${semana}:${disciplina}`

/** Everything the table says about one week. */
export function semanaDelCalendario(semana) {
  if (!Number.isInteger(semana) || semana < 1 || semana > SEMANAS_DEL_CICLO) return null
  const visitas = DISCIPLINAS.filter((d) => d.semanas.includes(semana)).map((d) => ({
    disciplina: d.clave,
    formato: d.formato,
    anotacion: ANOTACIONES[clave(semana, d.clave)] ?? null,
    parcial: PARCIALES.has(clave(semana, d.clave)),
  }))
  return { semana, visitas, hito: HITOS[semana] ?? null }
}

/** The whole calendar, week 1 to 16. */
export function calendarioMaestro() {
  return Array.from({ length: SEMANAS_DEL_CICLO }, (_, i) => semanaDelCalendario(i + 1))
}

/**
 * Whether the five published cadences still reproduce the Manual's own bullet
 * counts. If a cadence is ever edited, this stops holding and the column
 * assignment above is no longer forced by the documents — which is exactly when
 * somebody must go back and read the table again.
 */
export const MARCAS_POR_SEMANA_DEL_MANUAL = {
  1: 2, 2: 4, 3: 1, 4: 1, 5: 2, 6: 2, 7: 1, 8: 4,
  9: 1, 10: 2, 11: 2, 12: 1, 13: 1, 14: 4, 15: 1, 16: 2,
}

/**
 * «Fecha de la próxima visita programada (autocalculada por el sistema)» — el
 * reactivo de cierre que los cinco cuadernillos imprimen y que ninguno llenaba.
 *
 * Todo lo que hace falta está publicado: §11 fija las semanas de cada
 * disciplina (la tabla DISCIPLINAS de arriba es su transcripción) y el ciclo
 * del residente da la fecha de inicio. La semana se deriva con la MISMA
 * fórmula que el servidor — floor(días / 7) + 1 — para que la pantalla y la
 * API nunca discrepen en un día.
 *
 * Devuelve siempre el porqué, no sólo la fecha: sin ciclo activo no hay
 * calendario que consultar, y después de la última semana publicada la
 * siguiente visita pertenece al ciclo que aún no ha empezado.
 */
export function proximaVisita({ formato, cycle, ahora }) {
  const disciplina = DISCIPLINAS.find((d) => d.formato === formato)
  if (!disciplina) return { estado: 'SIN_DISCIPLINA' }
  if (!cycle?.startDate || ahora == null) return { estado: 'SIN_CICLO', semanas: disciplina.semanas }

  const inicio = Date.parse(`${String(cycle.startDate).slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(inicio)) return { estado: 'SIN_CICLO', semanas: disciplina.semanas }

  const largo = cycle.lengthWeeks ?? SEMANAS_DEL_CICLO
  const hoyUtc = Date.parse(`${fechaISO(ahora)}T00:00:00Z`)
  const dias = Math.floor((hoyUtc - inicio) / 86_400_000)
  const semanaActual = Math.min(Math.max(Math.floor(dias / 7) + 1, 1), largo)

  const siguiente = disciplina.semanas.find((w) => w > semanaActual)
  if (siguiente == null) {
    return { estado: 'FUERA_DEL_CICLO', semanaActual, semanas: disciplina.semanas, ultima: disciplina.semanas[disciplina.semanas.length - 1] }
  }
  return {
    estado: 'PROGRAMADA',
    semanaActual,
    semana: siguiente,
    semanas: disciplina.semanas,
    // La semana N empieza a los (N-1)*7 días del inicio, la misma convención
    // que usa currentWeek en el servidor.
    fecha: fechaISO(inicio + (siguiente - 1) * 7 * 86_400_000),
    anotacion: ANOTACIONES[clave(siguiente, disciplina.clave)] ?? null,
    parcial: PARCIALES.has(clave(siguiente, disciplina.clave)),
  }
}

/** UTC calendar date of a timestamp, as the cycle stores it. */
function fechaISO(ms) {
  const d = new Date(ms)
  const p2 = (n) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`
}
