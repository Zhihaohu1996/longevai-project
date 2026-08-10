/**
 * Índice de Barthel — Anexo A del cuadernillo (10 reactivos, 0 a 100).
 *
 * Transcrito literalmente del Anexo A, que sí publica los diez reactivos con el
 * valor de cada opción. No se inventó ningún reactivo ni ningún valor.
 *
 * Quién lo aplica: el Anexo A dice «aplicado por enfermería, mensual», y añade
 * que «este anexo se captura fuera de la entrevista del especialista. Es lo que
 * permite que fisioterapia y geriatría lean el dato ya precargado y no gasten
 * sus 15 minutos en obtenerlo». El Manual §12.1 mantiene abierta la decisión 4,
 * «quién aplica Barthel y Lawton, y con qué frecuencia» (Dirección de
 * enfermería), por lo que `aplicadoPor` queda declarado pero no bloquea nada.
 *
 * ⚠ CONFLICTO ENTRE DOCUMENTOS — puntos de corte.
 *   · Anexo A publica cinco estratos: menos de 20 total · 20-35 severa ·
 *     40-55 moderada · 60-95 leve · 100 independiente.
 *   · F-05 Geriatría publica tres: menos de 60 dependencia severa · 60-90
 *     moderada · más de 90 leve.
 * Los dos vienen de Dirección y no coinciden. Aquí se usan los del Anexo A —
 * es el anexo propio del instrumento y es el que acompaña al umbral de cambio
 * del Anexo C — y el desacuerdo se declara en `conflictoPuntosCorte`, se
 * muestra en pantalla y está en la Solicitud de Definiciones. No corresponde a
 * ingeniería elegir cuál rige.
 *
 * ⚠ El semáforo (🟢🟡🔴) NO está publicado para ninguna escala. El Manual §5 lo
 * lista como atributo del objeto escala («regla que traduce el rango a
 * 🟢🟡🔴») pero nunca da la regla. El mapeo de abajo es nuestro, conservador
 * —ninguna banda con dependencia se pinta de verde— y está marcado con
 * `semaforoDerivado`. Ver SEMAFORO_NO_PUBLICADO en src/scales/index.js.
 *
 * Licencia: Manual §10, «uso libre con citación · incorporar sin restricción».
 */

const item = (id, es, en, opciones) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  opciones: opciones.map(([valor, oes, oen]) => ({ valor, label: { es: oes, en: oen } })),
})

export const BARTHEL = {
  clave: 'BARTHEL',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Mahoney y Barthel 1965 · Anexo A del cuadernillo',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'LIBRE_CON_CITACION', estado: 'OK', nota: 'Manual §10 — incorporar sin restricción' },
  aplicadoPor: { rol: 'ENFERMERIA', frecuencia: { es: 'mensual', en: 'monthly' }, decisionPendiente: 4 },

  rango: [0, 100],
  // Barthel sólo produce múltiplos de 5: los puntos de corte publicados
  // (35→40, 55→60, 95→100) se apoyan en esa retícula, no en enteros sueltos.
  incremento: 5,
  mayorEsMejor: true,
  cambioRelevante: 5, // Anexo C
  vigenciaSemanas: 4,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 15, key: 'TOTAL', label: { es: 'Dependencia total', en: 'Total dependence' }, semaforo: 'RED' },
    { min: 20, max: 35, key: 'SEVERA', label: { es: 'Dependencia severa', en: 'Severe dependence' }, semaforo: 'RED' },
    { min: 40, max: 55, key: 'MODERADA', label: { es: 'Dependencia moderada', en: 'Moderate dependence' }, semaforo: 'AMBER' },
    { min: 60, max: 95, key: 'LEVE', label: { es: 'Dependencia leve', en: 'Mild dependence' }, semaforo: 'AMBER' },
    { min: 100, max: 100, key: 'INDEPENDIENTE', label: { es: 'Independiente', en: 'Independent' }, semaforo: 'GREEN' },
  ],

  conflictoPuntosCorte: {
    usados: 'Anexo A',
    alternativa: {
      fuente: 'F-05 Geriatría, batería núcleo cuantitativa',
      texto: {
        es: 'menos de 60 dependencia severa · 60-90 moderada · más de 90 leve',
        en: 'under 60 severe dependence · 60-90 moderate · over 90 mild',
      },
    },
    decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
    nota: {
      es: 'Dos documentos de Dirección publican estratos distintos para el mismo instrumento. Se aplican los del Anexo A y se pide confirmación antes del uso asistencial.',
      en: 'Two documents from Direction publish different strata for the same instrument. Anexo A is applied and confirmation is requested before clinical use.',
    },
  },

  disparadores: [],

  reactivos: [
    item('BAR-01', 'Comer', 'Feeding', [
      [10, 'Independiente', 'Independent'],
      [5, 'Necesita ayuda', 'Needs help'],
      [0, 'Dependiente', 'Dependent'],
    ]),
    item('BAR-02', 'Trasladarse entre la cama y la silla', 'Transferring between bed and chair', [
      [15, 'Independiente', 'Independent'],
      [10, 'Mínima ayuda', 'Minimal help'],
      [5, 'Gran ayuda', 'Major help'],
      [0, 'Dependiente', 'Dependent'],
    ]),
    item('BAR-03', 'Aseo personal: lavarse la cara, peinarse, afeitarse', 'Grooming: washing the face, combing, shaving', [
      [5, 'Independiente', 'Independent'],
      [0, 'Dependiente', 'Dependent'],
    ]),
    item('BAR-04', 'Uso del retrete', 'Toilet use', [
      [10, 'Independiente', 'Independent'],
      [5, 'Necesita ayuda', 'Needs help'],
      [0, 'Dependiente', 'Dependent'],
    ]),
    item('BAR-05', 'Bañarse', 'Bathing', [
      [5, 'Independiente', 'Independent'],
      [0, 'Dependiente', 'Dependent'],
    ]),
    item('BAR-06', 'Desplazarse', 'Mobility', [
      // Anexo A prints exactly «Independiente 50 m» — not «más de 50 m». The
      // paraphrase read better and was still a violation of the strict rule.
      [15, 'Independiente 50 m', 'Independent 50 m'],
      [10, 'Con ayuda de una persona', 'With help from one person'],
      [5, 'Independiente en silla de ruedas', 'Independent in a wheelchair'],
      [0, 'Inmóvil', 'Immobile'],
    ]),
    item('BAR-07', 'Subir y bajar escaleras', 'Climbing stairs', [
      [10, 'Independiente', 'Independent'],
      [5, 'Necesita ayuda', 'Needs help'],
      [0, 'Incapaz', 'Unable'],
    ]),
    item('BAR-08', 'Vestirse y desvestirse', 'Dressing and undressing', [
      [10, 'Independiente', 'Independent'],
      [5, 'Necesita ayuda', 'Needs help'],
      [0, 'Dependiente', 'Dependent'],
    ]),
    item('BAR-09', 'Control de heces', 'Bowel control', [
      [10, 'Continente', 'Continent'],
      [5, 'Accidente ocasional', 'Occasional accident'],
      [0, 'Incontinente', 'Incontinent'],
    ]),
    item('BAR-10', 'Control de orina', 'Bladder control', [
      [10, 'Continente', 'Continent'],
      [5, 'Accidente ocasional', 'Occasional accident'],
      [0, 'Incontinente o sondado', 'Incontinent or catheterised'],
    ]),
  ],
}
