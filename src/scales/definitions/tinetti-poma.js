/**
 * Tinetti POMA — Performance Oriented Mobility Assessment (0 a 28 puntos).
 *
 * F-01 Fisioterapia, Bloque 4.1–4.2. Conditional: it unfolds when SPPB ≤ 6 or
 * there was at least one fall in the cycle, and once unfolded it cannot be
 * skipped.
 *
 * Anexo C gives this instrument a two-part threshold — "3 puntos O cambio de
 * estrato de riesgo" — which is why `estratoCuentaComoSustancial` is true here
 * and false on SPPB: crossing from riesgo moderado into riesgo ALTO is a
 * clinically substantial event even when the arithmetic move is one point.
 *
 * ⚠ PROVISIONAL wording — see the note in sppb.js. Licence per Manual §10:
 * "uso libre con citación".
 */

const eq = (id, texto, opciones) => ({ id, grupo: 'equilibrio', tipo: 'OPTION_SINGLE', texto, opciones })
const ma = (id, texto, opciones) => ({ id, grupo: 'marcha', tipo: 'OPTION_SINGLE', texto, opciones })
const op = (valor, es, en) => ({ valor, label: { es, en } })

export const TINETTI_POMA = {
  clave: 'TINETTI_POMA',
  version: 'v0-provisional',
  provisional: true,
  fuente: 'Tinetti 1986',
  idiomaVersionValidada: { lang: 'es', referencia: null },
  licencia: { tipo: 'LIBRE_CON_CITACION', estado: 'OK' },

  rango: [0, 28],
  mayorEsMejor: true,
  cambioRelevante: 3, // Anexo C: "3 puntos o cambio de estrato de riesgo"
  estratoCuentaComoSustancial: true,
  vigenciaSemanas: 4,

  formula: {
    kind: 'SUM_OF_SUBTOTALS',
    groups: {
      equilibrio: ['FIS-TIN-01', 'FIS-TIN-02', 'FIS-TIN-03', 'FIS-TIN-04', 'FIS-TIN-05', 'FIS-TIN-06', 'FIS-TIN-07', 'FIS-TIN-08', 'FIS-TIN-09', 'FIS-TIN-10'],
      marcha: ['FIS-TIN-11', 'FIS-TIN-12', 'FIS-TIN-13', 'FIS-TIN-14', 'FIS-TIN-15', 'FIS-TIN-16', 'FIS-TIN-17', 'FIS-TIN-18', 'FIS-TIN-19', 'FIS-TIN-20'],
    },
  },

  /**
   * El cuadernillo NO imprime los veinte reactivos seguidos: los publica en dos
   * secciones numeradas, cada una con su encabezado y su subtotal.
   *
   *   F-01 p.5, y=198.00  «4.1 · Tinetti POMA — Equilibrio (16 puntos)»
   *   F-01 p.7, y=621.00  «Subtotal equilibrio Tinetti: /16»
   *   F-01 p.7, y=585.00  «4.2 · Tinetti POMA — Marcha (12 puntos)»
   *   F-01 p.8, y=440.30  «Subtotal marcha Tinetti: /12»
   *
   * Los reactivos ya llevaban `grupo`, pero sólo lo usaba la fórmula: en
   * pantalla salían los veinte de corrido bajo un único «4.1–4.2 · Tinetti
   * POMA» que fundía las dos secciones publicadas. El fisioterapeuta perdía el
   * corte entre equilibrio y marcha, y perdía los dos denominadores —16 y 12—
   * que son con los que se lee cada subtotal.
   */
  gruposPublicados: [
    {
      clave: 'equilibrio',
      titulo: { es: '4.1 · Tinetti POMA — Equilibrio (16 puntos)', en: '4.1 · Tinetti POMA — Balance (16 points)' },
      subtotal: { es: 'Subtotal equilibrio Tinetti', en: 'Tinetti balance subtotal' },
      sobre: 16,
    },
    {
      clave: 'marcha',
      titulo: { es: '4.2 · Tinetti POMA — Marcha (12 puntos)', en: '4.2 · Tinetti POMA — Gait (12 points)' },
      subtotal: { es: 'Subtotal marcha Tinetti', en: 'Tinetti gait subtotal' },
      sobre: 12,
    },
  ],

  semaforoDerivado: true,
  puntosCorte: [
    { min: 0, max: 18, key: 'ALTO', label: { es: 'Riesgo alto de caídas', en: 'High fall risk' }, semaforo: 'RED' },
    { min: 19, max: 24, key: 'MODERADO', label: { es: 'Riesgo moderado', en: 'Moderate risk' }, semaforo: 'AMBER' },
    { min: 25, max: 28, key: 'BAJO', label: { es: 'Riesgo bajo', en: 'Low risk' }, semaforo: 'GREEN' },
  ],

  disparadores: [],

  reactivos: [
    // 4.1 · Equilibrio (16 puntos)
    eq('FIS-TIN-01', { es: 'Equilibrio sentado', en: 'Sitting balance' }, [
      op(1, 'Firme y seguro', 'Steady and safe'),
      op(0, 'Se inclina o se desliza en la silla', 'Leans or slides in the chair'),
    ]),
    eq('FIS-TIN-02', { es: 'Levantarse de la silla', en: 'Rising from the chair' }, [
      op(2, 'Capaz sin usar los brazos', 'Able without using the arms'),
      op(1, 'Capaz usando los brazos', 'Able using the arms'),
      op(0, 'Incapaz sin ayuda', 'Unable without help'),
    ]),
    eq('FIS-TIN-03', { es: 'Intentos para levantarse', en: 'Attempts to rise' }, [
      op(2, 'Capaz al primer intento', 'Able on the first attempt'),
      op(1, 'Capaz pero necesita más de un intento', 'Able but needs more than one attempt'),
      op(0, 'Incapaz sin ayuda', 'Unable without help'),
    ]),
    eq('FIS-TIN-04', { es: 'Equilibrio inmediato de pie, primeros 5 segundos', en: 'Immediate standing balance, first 5 seconds' }, [
      op(2, 'Estable sin apoyo', 'Steady without support'),
      op(1, 'Estable pero se apoya', 'Steady but uses support'),
      op(0, 'Inestable', 'Unsteady'),
    ]),
    eq('FIS-TIN-05', { es: 'Equilibrio de pie sostenido', en: 'Sustained standing balance' }, [
      op(2, 'Base estrecha y sin apoyo', 'Narrow stance without support'),
      op(1, 'Estable con base amplia o con apoyo', 'Steady with wide stance or support'),
      op(0, 'Inestable', 'Unsteady'),
    ]),
    eq('FIS-TIN-06', { es: 'Respuesta a empujón suave en el esternón (tres veces)', en: 'Response to a gentle sternal nudge (three times)' }, [
      op(2, 'Se mantiene estable', 'Stays steady'),
      op(1, 'Se tambalea y se agarra', 'Staggers and grabs'),
      op(0, 'Empieza a caerse', 'Begins to fall'),
    ]),
    eq('FIS-TIN-07', { es: 'De pie con los ojos cerrados', en: 'Standing with eyes closed' }, [
      op(1, 'Estable', 'Steady'),
      op(0, 'Inestable', 'Unsteady'),
    ]),
    eq('FIS-TIN-08', { es: 'Giro de 360 grados — pasos', en: '360-degree turn — steps' }, [
      op(1, 'Pasos continuos', 'Continuous steps'),
      op(0, 'Pasos discontinuos', 'Discontinuous steps'),
    ]),
    eq('FIS-TIN-09', { es: 'Giro de 360 grados — estabilidad', en: '360-degree turn — stability' }, [
      op(1, 'Estable', 'Steady'),
      op(0, 'Inestable, se agarra', 'Unsteady, grabs'),
    ]),
    eq('FIS-TIN-10', { es: 'Sentarse', en: 'Sitting down' }, [
      op(2, 'Seguro y con movimiento suave', 'Safe, smooth movement'),
      op(1, 'Usa los brazos o el movimiento no es suave', 'Uses the arms, or the movement is not smooth'),
      op(0, 'Inseguro, calcula mal la distancia, cae en la silla', 'Unsafe, misjudges distance, drops into the chair'),
    ]),

    // 4.2 · Marcha (12 puntos)
    ma('FIS-TIN-11', { es: 'Inicio de la marcha', en: 'Initiation of gait' }, [
      op(1, 'Arranca sin dudar', 'Starts without hesitation'),
      op(0, 'Duda o titubea antes de arrancar', 'Hesitates before starting'),
    ]),
    ma('FIS-TIN-12', { es: 'Longitud del paso — pie derecho: ¿sobrepasa al izquierdo?', en: 'Step length — right foot: does it pass the left?' }, [
      op(1, 'Sí sobrepasa', 'Yes, it passes'),
      op(0, 'No sobrepasa', 'No, it does not'),
    ]),
    ma('FIS-TIN-13', { es: 'Altura del paso — pie derecho: ¿se despega del suelo?', en: 'Step height — right foot: does it clear the floor?' }, [
      op(1, 'Se despega completamente', 'Clears the floor completely'),
      op(0, 'Arrastra el pie', 'Drags the foot'),
    ]),
    ma('FIS-TIN-14', { es: 'Longitud del paso — pie izquierdo: ¿sobrepasa al derecho?', en: 'Step length — left foot: does it pass the right?' }, [
      op(1, 'Sí sobrepasa', 'Yes, it passes'),
      op(0, 'No sobrepasa', 'No, it does not'),
    ]),
    ma('FIS-TIN-15', { es: 'Altura del paso — pie izquierdo: ¿se despega del suelo?', en: 'Step height — left foot: does it clear the floor?' }, [
      op(1, 'Se despega completamente', 'Clears the floor completely'),
      op(0, 'Arrastra el pie', 'Drags the foot'),
    ]),
    ma('FIS-TIN-16', { es: 'Simetría del paso', en: 'Step symmetry' }, [
      op(1, 'La longitud es igual', 'Step lengths are equal'),
      op(0, 'La longitud es distinta entre un pie y otro', 'Step lengths differ between feet'),
    ]),
    ma('FIS-TIN-17', { es: 'Continuidad de los pasos', en: 'Step continuity' }, [
      op(1, 'Los pasos son continuos', 'Steps are continuous'),
      op(0, 'Se detiene o los pasos son discontinuos', 'Stops, or steps are discontinuous'),
    ]),
    ma('FIS-TIN-18', { es: 'Trayectoria al caminar 3 metros', en: 'Path over 3 metres' }, [
      op(2, 'Camina derecho sin auxiliar', 'Walks straight without an aid'),
      op(1, 'Desviación leve o necesita auxiliar', 'Mild deviation, or needs an aid'),
      op(0, 'Desviación marcada', 'Marked deviation'),
    ]),
    ma('FIS-TIN-19', { es: 'Tronco', en: 'Trunk' }, [
      op(2, 'Sin balanceo, sin flexión, sin abrir brazos', 'No sway, no flexion, arms not spread'),
      op(1, 'Flexiona rodillas o espalda, o abre los brazos', 'Flexes knees or back, or spreads the arms'),
      op(0, 'Se balancea marcadamente o necesita auxiliar', 'Marked sway, or needs an aid'),
    ]),
    ma('FIS-TIN-20', { es: 'Postura al caminar', en: 'Walking stance' }, [
      op(1, 'Los talones casi se tocan al caminar', 'Heels almost touch while walking'),
      op(0, 'Talones separados, base amplia', 'Heels apart, wide base'),
    ]),
  ],
}
