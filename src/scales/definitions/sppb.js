/**
 * SPPB — Batería Corta de Desempeño Físico (0 a 12 puntos).
 *
 * F-01 Fisioterapia, Bloque 3.1. The cuadernillo calls it the core scale
 * "porque mide equilibrio, marcha y fuerza en una sola prueba y detecta cambios
 * de 1 punto".
 *
 * ⚠ PROVISIONAL. The item wording below is the cuadernillo's operational
 * phrasing, not the validated Spanish version. The Manual is explicit that
 * "modificar la redacción de un reactivo invalida los puntos de corte
 * publicados", so this definition must be replaced — as a NEW version row,
 * never edited in place — once Dirección Clínica supplies the validated text
 * and its registered reference.
 */

/** Timed items convert a stopwatch reading into a score. Bands are ordered
 *  best-first and read as "hasta este límite superior". `null` upper bound
 *  means unbounded; the stopwatch component walks the list and takes the first
 *  band the elapsed time falls under. */
const marchaBands = [
  { hasta: 4.82, valor: 4 },
  { hasta: 6.21, valor: 3 },
  { hasta: 8.71, valor: 2 },
  { hasta: null, valor: 1 },
]

/**
 * «No puede o tarda más de 60 s → 0 · 16.70 s o más → 1 · De 13.70 a 16.69 → 2 ·
 *  De 11.20 a 13.69 → 3 · 11.19 s o menos → 4».
 *
 * `hasta` is an exclusive upper bound, which matches every published boundary
 * stated with two decimals. The 60 s boundary is the exception: the booklet says
 * «más de 60 s», so exactly 60.00 s is NOT a zero — it belongs to «16.70 s o
 * más». Written as an exclusive 60.0 it scored 0, taking a point off a resident
 * who finished on the second.
 */
const fuerzaBands = [
  { hasta: 11.2, valor: 4 },
  { hasta: 13.7, valor: 3 },
  { hasta: 16.7, valor: 2 },
  { hasta: 60.0, inclusive: true, valor: 1 },
  { hasta: null, valor: 0 },
]

export const SPPB = {
  clave: 'SPPB',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Guralnik 1994',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  /**
   * DOS documentos de Dirección publican la licencia del SPPB, y no dicen lo
   * mismo:
   *
   *   Manual §10, tabla de licencias (p.12, y=630.00)
   *     «Uso libre, desarrollada con fondos públicos» → «Escala núcleo de
   *     fisioterapia»
   *   Manual §5, cuadro «Atributo del objeto escala | Ejemplo con SPPB»
   *     (p.7, y=439.50)
   *     «licencia | Uso libre con citación»
   *
   * El §10 no menciona la citación; el §5 la impone. Un comentario anterior
   * aquí afirmaba que «LIBRE_CON_CITACION claimed an obligation the document
   * does not impose» — leyendo sólo el §10. El §5 sí la impone, así que la
   * afirmación era falsa y, peor, convertía en «resuelto» un desacuerdo entre
   * dos documentos de Dirección.
   *
   * Se aplica la MÁS restrictiva de las dos mientras Dirección no diga cuál
   * rige: citar es una obligación barata de cumplir y cara de incumplir, y el
   * criterio inverso —elegir la que menos ata— no es de ingeniería.
   */
  licencia: {
    tipo: 'LIBRE_CON_CITACION',
    nota: 'Manual §5 — uso libre con citación; §10 añade «desarrollada con fondos públicos · escala núcleo de fisioterapia»',
    estado: 'OK',
  },
  conflictoLicencia: {
    usada: 'Manual §5',
    alternativa: {
      fuente: 'Manual §10, tabla de licencias',
      texto: {
        es: 'uso libre, desarrollada con fondos públicos — sin cláusula de citación',
        en: 'free use, developed with public funds — no citation clause',
      },
    },
    decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
    nota: {
      es: 'El §5 exige citación y el §10 no la menciona. Se aplica la más restrictiva —citar— hasta que Dirección diga cuál rige.',
      en: '§5 requires citation and §10 does not mention it. The stricter one — citing — is applied until Direction says which governs.',
    },
  },

  rango: [0, 12],
  mayorEsMejor: true,
  cambioRelevante: 1, // Anexo C: "1 punto o más" es cambio sustancial
  vigenciaSemanas: 4,

  formula: {
    kind: 'SUM_OF_SUBTOTALS',
    groups: {
      equilibrio: ['FIS-SPPB-01', 'FIS-SPPB-02', 'FIS-SPPB-03'],
      marcha: ['FIS-SPPB-04'],
      fuerza: ['FIS-SPPB-05'],
    },
  },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 4, key: 'GRAVE', label: { es: 'Limitación grave', en: 'Severe limitation' }, semaforo: 'RED' },
    { min: 5, max: 6, key: 'MODERADA', label: { es: 'Limitación moderada', en: 'Moderate limitation' }, semaforo: 'AMBER' },
    { min: 7, max: 9, key: 'LEVE', label: { es: 'Limitación leve', en: 'Mild limitation' }, semaforo: 'AMBER' },
    { min: 10, max: 12, key: 'MINIMA', label: { es: 'Limitación mínima', en: 'Minimal limitation' }, semaforo: 'GREEN' },
  ],

  disparadores: [
    // F-01 Bloque 4 publishes «SPPB ≤ 6 o hubo al menos una caída en el ciclo
    // → Tinetti POMA completo». This engine only ever sees the scale's own
    // total, so it carries the SPPB half; the fall half is a clause on the
    // form's `disparador.o` (f01-fisioterapia.js), because it reads the nursing
    // event registry inside the resident's cycle rather than any answer here.

    {
      sobre: 'total',
      op: 'lte',
      valor: 6,
      abre: 'TINETTI_POMA',
      motivo: { es: 'SPPB ≤ 6 — se despliega Tinetti POMA', en: 'SPPB ≤ 6 — Tinetti POMA unfolds' },
    },
  ],

  reactivos: [
    {
      id: 'FIS-SPPB-01',
      grupo: 'equilibrio',
      tipo: 'OPTION_SINGLE',
      texto: { es: 'Equilibrio con los pies juntos, 10 segundos', en: 'Feet-together balance, 10 seconds' },
      opciones: [
        { valor: 1, label: { es: 'Se mantuvo 10 segundos', en: 'Held for 10 seconds' } },
        { valor: 0, label: { es: 'No lo logró o no lo intentó', en: 'Could not or did not attempt' } },
      ],
    },
    {
      id: 'FIS-SPPB-02',
      grupo: 'equilibrio',
      tipo: 'OPTION_SINGLE',
      texto: {
        es: 'Equilibrio en semi-tándem (un pie medio adelantado), 10 segundos',
        en: 'Semi-tandem balance (one foot half forward), 10 seconds',
      },
      opciones: [
        { valor: 1, label: { es: 'Se mantuvo 10 segundos', en: 'Held for 10 seconds' } },
        { valor: 0, label: { es: 'No lo logró', en: 'Could not' } },
      ],
    },
    {
      id: 'FIS-SPPB-03',
      grupo: 'equilibrio',
      tipo: 'OPTION_SINGLE',
      texto: {
        es: 'Equilibrio en tándem (un pie justo delante del otro)',
        en: 'Tandem balance (one foot directly in front of the other)',
      },
      opciones: [
        { valor: 2, label: { es: 'Se mantuvo 10 segundos', en: 'Held for 10 seconds' } },
        { valor: 1, label: { es: 'Se mantuvo entre 3 y 9.9 segundos', en: 'Held between 3 and 9.9 seconds' } },
        { valor: 0, label: { es: 'Menos de 3 segundos', en: 'Under 3 seconds' } },
      ],
    },
    {
      id: 'FIS-SPPB-04',
      grupo: 'marcha',
      tipo: 'TIMED',
      texto: {
        es: 'Velocidad de marcha: 4 metros a paso habitual. Se registra el mejor de dos intentos.',
        en: 'Gait speed: 4 metres at usual pace. The better of two attempts is recorded.',
      },
      intentos: 2,
      mejor: 'MENOR', // the better attempt is the faster one
      distanciaM: 4,
      // The system converts the time to m/s and charts it; below 0.8 m/s is a
      // frailty marker (F-01 note under FIS-SPPB-04).
      //
      // El Anexo C publica además los umbrales de CAMBIO de esta derivada, en
      // su propia fila, distinta de la del SPPB total (07_07 p.4, y=240.75;
      // los dos números viven en la línea de glifos desprendidos y se reanclan
      // por orden de content-stream, uno a cada lado de su «m/s»):
      //
      //   Indicador             | Cambio pequeño | Cambio sustancial
      //   Velocidad de marcha 4 m |   0.05 m/s   |     0.10 m/s
      //
      // Faltaban. La app calculaba y graficaba la velocidad, y la única regla
      // que le adjuntaba era el 0.8 de fragilidad — que dice en qué estado
      // está el residente, no si mejoró. Sin estos dos, el §5 («compara el
      // cambio contra el umbral publicado de cada escala») no se podía aplicar
      // a la velocidad de marcha, ni para reportar mejora ni para callarla.
      derivadas: [
        {
          clave: 'velocidadMs',
          umbralFragilidad: 0.8,
          cambioPequeno: 0.05,
          cambioRelevante: 0.1,
        },
      ],
      // 01_01 p.3 (y=2479) imprime TRES huecos en esta fila: «Tiempo del
      // intento 1 __ s | Tiempo del intento 2 __ s | Auxiliar usado: ___».
      // Los dos tiempos ya se registran; el tercero no existía, y es el que
      // dice si los 4 metros se caminaron con bastón, andadera o sin nada —
      // sin él la velocidad no es comparable entre visitas.
      campoLibre: {
        clave: 'auxiliarUsado',
        label: { es: 'Auxiliar usado', en: 'Walking aid used' },
        maxLargo: 60,
      },
      desdeTiempo: marchaBands,
      opciones: [
        { valor: 4, label: { es: 'Menos de 4.82 s', en: 'Under 4.82 s' } },
        { valor: 3, label: { es: 'De 4.82 a 6.20 s', en: '4.82 to 6.20 s' } },
        { valor: 2, label: { es: 'De 6.21 a 8.70 s', en: '6.21 to 8.70 s' } },
        { valor: 1, label: { es: 'Más de 8.70 s', en: 'Over 8.70 s' } },
        { valor: 0, label: { es: 'No puede caminar', en: 'Cannot walk' }, sinTiempo: true },
      ],
    },
    {
      id: 'FIS-SPPB-05',
      grupo: 'fuerza',
      tipo: 'TIMED',
      texto: {
        es: 'Fuerza de piernas: levantarse de la silla 5 veces sin usar los brazos, cronometrado',
        en: 'Leg strength: rise from the chair 5 times without using the arms, timed',
      },
      intentos: 1,
      // Over 15 seconds is low muscular endurance per the European sarcopenia
      // consensus (F-01 note under FIS-SPPB-05) — surfaced as a hint, not a score.
      derivadas: [{ clave: 'bajaResistencia', umbralSegundos: 15 }],
      desdeTiempo: fuerzaBands,
      opciones: [
        { valor: 4, label: { es: '11.19 s o menos', en: '11.19 s or less' } },
        { valor: 3, label: { es: 'De 11.20 a 13.69 s', en: '11.20 to 13.69 s' } },
        { valor: 2, label: { es: 'De 13.70 a 16.69 s', en: '13.70 to 16.69 s' } },
        { valor: 1, label: { es: '16.70 s o más', en: '16.70 s or more' } },
        { valor: 0, label: { es: 'No puede o tarda más de 60 s', en: 'Cannot, or takes over 60 s' }, sinTiempo: true },
      ],
    },
  ],
}

/** Convert a stopwatch reading to this item's score. Kept here rather than in
 *  the component so the conversion travels with the version that defines it. */
export function scoreFromTime(item, segundos) {
  if (segundos == null || Number.isNaN(segundos)) return null
  for (const band of item.desdeTiempo) {
    if (band.hasta == null) return band.valor
    if (band.inclusive ? segundos <= band.hasta : segundos < band.hasta) return band.valor
  }
  return null
}

/** Gait speed in m/s, for the chart and the 0.8 frailty marker. */
export function gaitSpeed(item, segundos) {
  if (!segundos || segundos <= 0) return null
  return item.distanciaM / segundos
}

/**
 * Anexo C aplicado a la velocidad de marcha: «El sistema nunca reporta
 * "mejoró" con base en la impresión del profesional. Compara el cambio contra
 * un umbral publicado. Por debajo del umbral, reporta "estable" y muestra la
 * gráfica de tendencia.»
 *
 * Tres tramos, porque el Anexo publica DOS números para esta fila y no uno:
 * por debajo de 0.05 m/s no hay nada que reportar; de 0.05 a menos de 0.10 hay
 * un cambio pequeño, que no es mejora; desde 0.10 sí se reporta como mejora.
 * Ese tramo intermedio es la diferencia entre esta fila y las demás del Anexo
 * C, que sólo publican un umbral — colapsarlo a dos tramos habría reportado
 * como mejora un cambio que el documento llama pequeño.
 *
 * `>=` en los dos cortes, igual que deltaVsPrevious y que veredictoPeso:
 * alcanzar el umbral cuenta.
 *
 * Y ese `>=` hay que escribirlo a prueba de coma flotante. La velocidad sale de
 * una división (4 m ÷ segundos), así que un residente que pasa de 0.90 a 1.00
 * m/s da `1 - 0.9 = 0.09999999999999998`, que es MENOR que 0.10: justo la
 * mejora de 0.10 que el Anexo C manda reportar se habría reportado como cambio
 * pequeño. La tolerancia es de un orden muy por debajo de la precisión de los
 * umbrales publicados (dos decimales), así que no mueve ningún corte real.
 */
const EPS = 1e-9

export function veredictoVelocidad(actual, previa, derivada) {
  const umbralGrande = derivada?.cambioRelevante
  const umbralChico = derivada?.cambioPequeno
  if (actual == null || previa == null || umbralGrande == null || umbralChico == null) {
    return { veredicto: 'SIN_COMPARACION', sustancial: false, diff: null }
  }
  const diff = actual - previa
  const mag = Math.abs(diff)
  if (mag + EPS < umbralChico) return { veredicto: 'ESTABLE', sustancial: false, diff }
  if (mag + EPS < umbralGrande) {
    return { veredicto: diff > 0 ? 'PEQUENO_MEJORA' : 'PEQUENO_DETERIORO', sustancial: false, diff }
  }
  return { veredicto: diff > 0 ? 'MEJORA' : 'DETERIORO', sustancial: true, diff }
}
