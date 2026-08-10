/**
 * GDS-15 — Escala de Depresión Geriátrica de Yesavage (0 a 15 puntos).
 *
 * F-03 Psicología, Bloque 3.1. Fifteen yes/no questions about the last week,
 * 5 to 7 minutes. "El sistema puntúa solo: la respuesta marcada con asterisco
 * suma 1 punto."
 *
 * Which answer scores is NOT uniform — item 1 scores on "No", item 2 scores on
 * "Sí". That asymmetry is the instrument, so it lives in the data: each item
 * declares the value of each option and the engine just adds them. Encoding it
 * as a "reverse-scored" flag on a subset of items would invite someone to
 * change the subset later without changing the version.
 *
 * Con punto de corte de 5 o más, las validaciones en español reportan alrededor
 * de 85 % de sensibilidad y 85 % de especificidad frente a criterios
 * diagnósticos formales.
 *
 * ⚠ PROVISIONAL wording. Manual §10: free use, but the validated Spanish
 * adaptation must be used and its version and reference registered.
 */

/** `puntuaSi` names the answer that adds a point — the cuadernillo's asterisk. */
const item = (id, es, en, puntuaSi) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  opciones: [
    { valor: puntuaSi === 'SI' ? 1 : 0, label: { es: 'Sí', en: 'Yes' } },
    { valor: puntuaSi === 'NO' ? 1 : 0, label: { es: 'No', en: 'No' } },
  ],
})

export const GDS_15 = {
  clave: 'GDS_15',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Yesavage — versión corta de 15 reactivos',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'LIBRE', nota: 'Usar adaptación validada al español y registrar versión y referencia', estado: 'OK' },

  rango: [0, 15],
  mayorEsMejor: false, // a higher score is more depressive symptomatology
  cambioRelevante: 2, // Anexo C: "2 puntos o cambio de categoría"
  estratoCuentaComoSustancial: true,
  vigenciaSemanas: 3,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 4, key: 'SIN_DEPRESION', label: { es: 'Sin depresión', en: 'No depression' }, semaforo: 'GREEN' },
    { min: 5, max: 9, key: 'PROBABLE', label: { es: 'Probable depresión', en: 'Probable depression' }, semaforo: 'AMBER' },
    { min: 10, max: 15, key: 'ESTABLECIDA', label: { es: 'Depresión establecida', en: 'Established depression' }, semaforo: 'RED' },
  ],

  disparadores: [
    {
      sobre: 'total',
      op: 'gte',
      valor: 10,
      abreModulo: 'VALORACION_AMPLIADA',
      motivo: {
        es: 'GDS-15 ≥ 10 — valoración ampliada e interconsulta a médico para revisión de antidepresivo',
        en: 'GDS-15 ≥ 10 — extended assessment and medical consult for antidepressant review',
      },
    },
  ],

  reactivos: [
    item('PSI-GDS-01', '¿Está usted satisfecho(a) con su vida?', 'Are you satisfied with your life?', 'NO'),
    item('PSI-GDS-02', '¿Ha dejado muchas de sus actividades e intereses?', 'Have you dropped many of your activities and interests?', 'SI'),
    item('PSI-GDS-03', '¿Siente que su vida está vacía?', 'Do you feel that your life is empty?', 'SI'),
    item('PSI-GDS-04', '¿Se aburre con frecuencia?', 'Are you often bored?', 'SI'),
    item('PSI-GDS-05', '¿Está de buen ánimo la mayor parte del tiempo?', 'Are you in good spirits most of the time?', 'NO'),
    item('PSI-GDS-06', '¿Tiene miedo de que algo malo le vaya a pasar?', 'Are you afraid something bad is going to happen to you?', 'SI'),
    item('PSI-GDS-07', '¿Se siente feliz la mayor parte del tiempo?', 'Do you feel happy most of the time?', 'NO'),
    item('PSI-GDS-08', '¿Se siente con frecuencia desamparado(a) o sin apoyo?', 'Do you often feel helpless?', 'SI'),
    item('PSI-GDS-09', '¿Prefiere quedarse en su cuarto en lugar de salir y hacer cosas nuevas?', 'Do you prefer to stay in your room rather than go out and do new things?', 'SI'),
    item('PSI-GDS-10', '¿Siente que tiene más problemas de memoria que la mayoría de la gente?', 'Do you feel you have more memory problems than most?', 'SI'),
    item('PSI-GDS-11', '¿Piensa que es maravilloso estar vivo(a)?', 'Do you think it is wonderful to be alive?', 'NO'),
    item('PSI-GDS-12', '¿Se siente inútil o que no vale nada tal como está ahora?', 'Do you feel worthless the way you are now?', 'SI'),
    item('PSI-GDS-13', '¿Se siente lleno(a) de energía?', 'Do you feel full of energy?', 'NO'),
    item('PSI-GDS-14', '¿Siente que su situación no tiene esperanza?', 'Do you feel your situation is hopeless?', 'SI'),
    item('PSI-GDS-15', '¿Cree que la mayoría de la gente está mejor que usted?', 'Do you think most people are better off than you?', 'SI'),
  ],
}

/**
 * Soledad — three items, 1 to 3 each (F-03 §3.3). "6 o más sugiere soledad
 * significativa."
 *
 * ⚠ No published threshold in Anexo C, so the engine reports SIN_UMBRAL rather
 * than judging improvement — same reasoning as FES-I.
 */
const sol = (id, es, en) => ({
  id,
  tipo: 'OPTION_SINGLE',
  texto: { es, en },
  opciones: [
    { valor: 1, label: { es: 'Casi nunca', en: 'Hardly ever' } },
    { valor: 2, label: { es: 'Algunas veces', en: 'Some of the time' } },
    { valor: 3, label: { es: 'Muchas veces', en: 'Often' } },
  ],
})

export const SOLEDAD = {
  clave: 'SOLEDAD',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Escala breve de soledad (3 reactivos)',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'POR_CONFIRMAR', estado: 'PENDIENTE', nota: 'Términos no detallados en el Manual §10' },

  rango: [3, 9],
  mayorEsMejor: false,
  cambioRelevante: null, // sin umbral publicado en el Anexo C
  vigenciaSemanas: 3,

  formula: { kind: 'SUM' },

  semaforoDerivado: true,
  puntosCorte: [
    { min: 3, max: 5, key: 'BAJA', label: { es: 'Sin soledad significativa', en: 'No significant loneliness' }, semaforo: 'GREEN' },
    { min: 6, max: 9, key: 'SIGNIFICATIVA', label: { es: 'Soledad significativa', en: 'Significant loneliness' }, semaforo: 'AMBER' },
  ],

  disparadores: [
    {
      sobre: 'total',
      op: 'gte',
      valor: 6,
      abreModulo: 'PLAN_VINCULACION',
      motivo: {
        es: 'Soledad ≥ 6 — plan de vinculación y actividad significativa con Gerontología',
        en: 'Loneliness ≥ 6 — bonding and meaningful-activity plan with Gerontology',
      },
    },
  ],

  reactivos: [
    sol('PSI-SOL-01', '¿Con qué frecuencia siente que le falta compañía?', 'How often do you feel you lack companionship?'),
    sol('PSI-SOL-02', '¿Con qué frecuencia se siente excluido(a) o dejado(a) de lado?', 'How often do you feel left out?'),
    sol('PSI-SOL-03', '¿Con qué frecuencia se siente aislado(a) de los demás?', 'How often do you feel isolated from others?'),
  ],
}
