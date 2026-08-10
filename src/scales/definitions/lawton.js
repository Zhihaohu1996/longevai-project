/**
 * Lawton-Brody — Anexo B del cuadernillo (8 reactivos, 0 a 8).
 *
 * Transcrito literalmente del Anexo B, que publica los ocho reactivos con sus
 * dos opciones. «Aplicado por gerontología, cada ciclo». La decisión 4 del
 * Manual §12.1 («quién aplica Barthel y Lawton, y con qué frecuencia») sigue
 * abierta con Dirección de Enfermería.
 *
 * ⚠ SIN PUNTOS DE CORTE PUBLICADOS. F-05 sólo dice «a menor puntaje, mayor
 * dependencia»; ni el Anexo B ni el Manual publican estratos. Por eso
 * `puntosCorte` es null y la escala declara `puntosCorteNoPublicados` con quién
 * debe definirlos. El motor devuelve banda y semáforo nulos, y la pantalla
 * muestra el total sin veredicto — es preferible a un estrato inventado, que
 * es exactamente lo que la regla «hay un número y una referencia detrás»
 * existe para impedir.
 *
 * ⚠ SIN UMBRAL DE CAMBIO. El Anexo C no lista Lawton, así que
 * `cambioRelevante` es null y el motor reporta SIN_UMBRAL.
 *
 * Licencia: Manual §10, «uso libre con citación · incorporar sin restricción».
 */

const item = (id, es, en) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  opciones: [
    { valor: 1, label: { es: 'Independiente', en: 'Independent' } },
    { valor: 0, label: { es: 'Dependiente', en: 'Dependent' } },
  ],
})

export const LAWTON = {
  clave: 'LAWTON',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Lawton y Brody 1969 · Anexo B del cuadernillo',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'LIBRE_CON_CITACION', estado: 'OK', nota: 'Manual §10 — incorporar sin restricción' },
  aplicadoPor: { rol: 'GERONTOLOGIA', frecuencia: { es: 'cada ciclo', en: 'every cycle' }, decisionPendiente: 4 },

  rango: [0, 8],
  mayorEsMejor: true,
  cambioRelevante: null, // el Anexo C no lista Lawton
  vigenciaSemanas: 16,

  formula: { kind: 'SUM' },

  puntosCorte: null,
  puntosCorteNoPublicados: {
    interpretacionPublicada: {
      es: 'A menor puntaje, mayor dependencia (F-05, batería núcleo cuantitativa)',
      en: 'The lower the score, the greater the dependence (F-05, quantitative core battery)',
    },
    decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
    nota: {
      es: 'Ningún documento publica los estratos de Lawton. El sistema muestra el total y la tendencia, y no emite banda ni semáforo hasta que Dirección Clínica los defina.',
      en: 'No document publishes Lawton strata. The system shows the total and the trend, and issues no band or traffic light until Clinical Direction defines them.',
    },
  },

  disparadores: [],

  reactivos: [
    item('LAW-01', 'Uso del teléfono', 'Using the telephone'),
    item('LAW-02', 'Hacer compras', 'Shopping'),
    item('LAW-03', 'Preparación de la comida', 'Preparing meals'),
    item('LAW-04', 'Cuidado de la casa o su espacio', 'Housekeeping or caring for their own space'),
    item('LAW-05', 'Lavado de ropa', 'Doing the laundry'),
    item('LAW-06', 'Uso de transporte', 'Using transport'),
    item('LAW-07', 'Manejo de sus medicamentos', 'Managing their medication'),
    item('LAW-08', 'Manejo de su dinero', 'Managing their money'),
  ],
}
