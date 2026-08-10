/**
 * Manual §9 — «Salida automática: el informe que hoy se hace a mano».
 *
 * «Hoy los informes mensuales se diseñan uno por uno. Es trabajo de alto costo
 *  y baja trazabilidad, y es donde se cuelan los errores de fecha y de
 *  transcripción. El módulo genera esos documentos a partir de los datos ya
 *  capturados.»
 *
 * Six documents, transcribed with their trigger, contents and recipient. None
 * can be generated: every one of them reads from signed, persisted assessments,
 * and nothing is persisted. `bloqueadoPor` says what each one is waiting for,
 * per document rather than as one blanket excuse — they are not all waiting for
 * the same thing.
 *
 * Nothing here is ours.
 */

export const SALIDAS_AUTOMATICAS = [
  {
    clave: 'NOTA_VALORACION',
    documento: { es: 'Nota de valoración por especialista', en: 'Specialist assessment note' },
    cuando: { es: 'Al firmar', en: 'On signing' },
    contiene: { es: 'El formato completo con puntajes, plan y firma', en: 'The complete form with scores, plan and signature' },
    recibe: { es: 'Expediente', en: 'The clinical record' },
    bloqueadoPor: {
      es: 'La firma no está habilitada: falta que Dirección y Legal definan si exige cédula profesional capturada y si un formato firmado puede enmendarse.',
      en: 'Signing is not enabled: Direction and Legal have yet to define whether it requires a captured professional licence number and whether a signed form may be amended.',
    },
  },
  {
    clave: 'RESUMEN_VISUAL',
    documento: { es: 'Resumen visual del residente', en: 'Resident visual summary' },
    cuando: { es: 'Mensual', en: 'Monthly' },
    contiene: {
      es: 'Gráficas de las escalas, semáforo por dominio, logros concretos',
      en: 'Scale charts, a traffic light per domain, concrete achievements',
    },
    recibe: { es: 'Familia', en: 'The family' },
    bloqueadoPor: {
      es: 'Las gráficas necesitan la serie histórica de cada escala por residente, que no se persiste. El semáforo por dominio necesita además la regla de color, que el Manual §5 lista como atributo de cada escala pero nunca publica.',
      en: 'The charts need each scale’s historical series per resident, which is not persisted. The per-domain traffic light also needs the colour rule, which Manual §5 lists as an attribute of every scale but never publishes.',
    },
  },
  {
    clave: 'CORTE_SEMANA_8',
    documento: { es: 'Corte de la semana 8', en: 'Week 8 cut' },
    cuando: { es: 'Semana 8', en: 'Week 8' },
    contiene: { es: 'Comparativo contra la línea base y ajustes de plan', en: 'Comparison against the baseline and plan adjustments' },
    recibe: { es: 'Comité interdisciplinario', en: 'The interdisciplinary committee' },
    bloqueadoPor: {
      es: 'El comparativo exige la línea base de la semana 2 firmada y persistida. El motor de umbrales del Anexo C ya está implementado y decidiría qué cambio se reporta como mejora en cuanto haya con qué comparar.',
      en: 'The comparison requires week 2’s baseline signed and persisted. The Anexo C threshold engine is already implemented and would decide which change is reported as improvement as soon as there is something to compare against.',
    },
  },
  {
    clave: 'CIERRE_CICLO',
    documento: { es: 'Informe de cierre del ciclo', en: 'Cycle closing report' },
    cuando: { es: 'Semana 16', en: 'Week 16' },
    contiene: {
      es: 'Los cinco problemas con su estado final, deltas y plan del siguiente ciclo',
      en: 'The five problems with their final state, deltas and next cycle’s plan',
    },
    recibe: { es: 'Familia y dirección', en: 'The family and direction' },
    bloqueadoPor: {
      es: 'Los cinco problemas son el Cuadro de Prioridades de F-05, que hoy sólo vive en el navegador. Además el §7.3 bloquea este cierre mientras haya valoraciones vencidas sin justificar.',
      en: 'The five problems are F-05’s Cuadro de Prioridades, which today lives only in the browser. §7.3 also blocks this closure while there are unjustified overdue assessments.',
    },
  },
  {
    clave: 'TABLERO_ESPECIALIDAD',
    documento: { es: 'Tablero por especialidad', en: 'Per-specialty dashboard' },
    cuando: { es: 'Continuo', en: 'Continuous' },
    contiene: { es: 'Sus residentes, sus pendientes, su cumplimiento', en: 'Their residents, their pending items, their compliance' },
    recibe: { es: 'Cada especialista', en: 'Each specialist' },
    bloqueadoPor: {
      es: '«Sus pendientes» y «su cumplimiento» son los estados del §7, que necesitan valoraciones programadas con fecha objetivo. El motor de estados está implementado en cumplimiento.js; lo que falta es la agenda.',
      en: '"Their pending items" and "their compliance" are the §7 states, which need scheduled assessments with a target date. The state machine is implemented in cumplimiento.js; what is missing is the agenda.',
    },
  },
  {
    clave: 'TABLERO_DIRECCION',
    documento: { es: 'Tablero de dirección', en: 'Direction dashboard' },
    cuando: { es: 'Continuo', en: 'Continuous' },
    contiene: {
      es: 'Índice de bienestar, cumplimiento del programa, alertas escaladas',
      en: 'Wellbeing index, programme compliance, escalated alerts',
    },
    recibe: { es: 'CEO', en: 'The CEO' },
    bloqueadoPor: {
      es: 'El índice de bienestar compuesto no se puede calcular: su ponderación es la decisión pendiente 5, con Dirección Clínica y el CEO. Sin ella, cualquier número sería una ponderación inventada por ingeniería.',
      en: 'The composite wellbeing index cannot be computed: its weighting is pending decision 5, with Clinical Direction and the CEO. Without it, any number would be a weighting invented by engineering.',
    },
  },
]

/**
 * «SOBRE EL INFORME A LA FAMILIA» — the boxed writing rule. It is the reason
 * GER-VOZ-01 is mandatory in F-05 and why the resident's quote is stored
 * verbatim rather than summarised.
 */
export const REGLA_INFORME_FAMILIA = {
  es: 'El informe a la familia debe abrir con la voz del residente, no con un puntaje. La frase «quiero salir de aquí caminando» comunica más que un SPPB de 5. El número va después, como respaldo, y siempre con su umbral: no se afirma mejora sin cambio relevante.',
  en: 'The family report must open with the resident’s voice, not with a score. The phrase "I want to walk out of here" says more than an SPPB of 5. The number comes afterwards, as backing, and always with its threshold: improvement is not claimed without a relevant change.',
}

/** Which of the six a given moment would produce. */
export function salidasDe(cuando) {
  return SALIDAS_AUTOMATICAS.filter((s) => s.cuando.es === cuando)
}

/** None of them, today. Kept as a function so the answer changes with the data. */
export function salidasGenerables() {
  return SALIDAS_AUTOMATICAS.filter((s) => s.bloqueadoPor == null)
}
