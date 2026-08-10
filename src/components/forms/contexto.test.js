import { describe, it, expect } from 'vitest'
import { FUENTES, resolverFila, filasVivas, caidasEnCiclo } from './contexto'
import { F01 } from '../../forms/f01-fisioterapia'
import { F02 } from '../../forms/f02-nutricion'
import { F03 } from '../../forms/f03-psicologia'
import { F04 } from '../../forms/f04-medico-familiar'

const filas = (form) => form.bloques.find((b) => b.clave === 'CONTEXTO')?.filas ?? []
const AHORA = new Date(2026, 7, 5, 12, 0).getTime()
const hace = (dias) => new Date(AHORA - dias * 86_400_000).toISOString()

/**
 * The API's real key sets. Every fixture below is built from these, because a
 * fixture that invents a field name makes a broken read look green — which is
 * exactly how the vitals date («takenAt», a field that does not exist) survived
 * a full suite and shipped a permanent "0 tomas graficadas en 7 días".
 *
 * The guard only works if each list is the COMPLETE DTO. Three of them used to
 * be the handful of fields the resolvers happened to touch, under a comment
 * claiming they were the whole response — so a resolver reaching for a real
 * field it had never used got `undefined` here and looked broken, and the
 * obvious repair was to append the name to this list without checking it. Each
 * list is now the full DTO of its route, and says which route, so the next
 * reader can re-derive it instead of trusting this comment:
 *
 *   vital       server/src/modules/vitals/vitals.routes.ts       → toDTO
 *   assessment  server/src/modules/assessments/assessments.routes.ts → toDTO
 *   incident    server/src/modules/incidents/incidents.routes.ts  → toIncidentDTO
 *   medication  server/src/modules/medications/medications.routes.ts → SELECT + toDTO
 *   note        server/src/modules/notes/notes.routes.ts         → SELECT + authorName
 *   meal        server/src/modules/meals/meals.routes.ts         → MEAL_SELECT (date → 'YYYY-MM-DD')
 */
export const CLAVES_API = {
  vital: ['id', 'measuredAt', 'note', 'recordedById', 'type', 'unit', 'value'],
  assessment: ['assessedAt', 'assessedById', 'detail', 'id', 'note', 'residentId', 'score', 'type'],
  incident: [
    'createdAt', 'description', 'id', 'location', 'occurredAt', 'reportedById', 'residentId',
    'residentName', 'resolution', 'resolvedAt', 'resolvedById', 'room', 'severity', 'status', 'type',
  ],
  medication: [
    'code', 'doseMg', 'endedAt', 'frequencyPerDay', 'id', 'isActive', 'name', 'note',
    'prescribedById', 'residentId', 'route', 'startedAt',
  ],
  note: ['area', 'authorId', 'authorName', 'body', 'createdAt', 'id', 'residentId'],
  meal: ['date', 'id', 'mealType', 'note', 'percent', 'recordedById'],
}

/**
 * The bundle uses the hooks' REAL shapes, not convenient ones:
 *   · useLatestVitals → an object keyed by type
 *   · useVitalSeries  → an object of type → chronological array
 *   · useLatestAssessments → an object keyed by type
 *   · useResidentAssessments(id,'BARTHEL') → chronological array, oldest first
 * Writing tests against imagined shapes is exactly how the golden-rule bug
 * survived a full green suite.
 */
const datos = (over = {}) => ({
  incidents: [],
  medications: [],
  meals: [],
  vitalesUltimos: {},
  vitalesSerie: {},
  notes: [],
  barthel: [],
  escalasUltimas: {},
  tarjetas: [],
  ahora: AHORA,
  ...over,
})

describe('every declared source exists', () => {
  it('resolves the `vivo` key of every row in every form', () => {
    for (const form of [F01, F02, F03, F04]) {
      for (const f of filas(form)) {
        if (!f.vivo) continue
        expect(FUENTES[f.vivo], `${form.clave} → ${f.vivo}`).toBeTypeOf('function')
      }
    }
  })

  it('wires the F-03 rows whose sources DO exist, and only those', () => {
    // This assertion used to claim none of F-03's sources existed. That was
    // wrong for three of the seven rows: the GDS series, the medication list
    // and the event registry were all live and reachable. The remaining four
    // really do wait on the F-06 per-shift capture, Module 6 participation
    // counts, Module 5's effective-contact metric and the VGI.
    // Como CONJUNTO: el ORDEN de las filas lo fija la tabla publicada y lo
    // comprueba forms.test.js. Atarlo también aquí hizo que restaurar el orden
    // del cuadernillo rompiera un test que no iba de eso.
    // ANIMO_SUENO se sumó al conectar la bitácora de enfermería: la fuente que
    // F-03 publica para esa fila —«Bitácora diaria de enfermería»— es F-06, que
    // captura ENF-DIA-03 y ENF-DIA-04 en cada turno y a la que nadie leía.
    expect(filas(F03).filter((f) => f.vivo).map((f) => f.vivo).sort()).toEqual(
      ['ANIMO_SUENO', 'EVENTOS', 'GDS', 'MEDICACION_SIN_CLASIFICAR'],
    )
    expect(filas(F03).filter((f) => !f.vivo)).toHaveLength(3)
  })
})

describe('F-01’s rows', () => {
  it('cuenta las caídas y admite las dos cosas que no puede dar', () => {
    // La fila publica «Caídas desde la última visita · Número + fecha + lugar +
    // lesión». Damos número, fecha y lugar; «lesión» no está modelada, y la
    // ventana es todo el registro porque el corte «desde la última visita»
    // depende de persistir las valoraciones.
    //
    // Antes devolvía VIVO y sin `falta`: la fila salía con punto verde y sin
    // una palabra, y el fisioterapeuta leía el número creyendo que era el de su
    // ventana. Las dos limitaciones estaban escritas… en un comentario.
    const r = FUENTES.CAIDAS(datos({ incidents: [{ id: '1', type: 'FALL', occurredAt: hace(3) }, { id: '2', type: 'OTHER', occurredAt: hace(1) }] }))
    expect(r).toMatchObject({ estado: 'PARCIAL', n: 1 })
    expect(r.falta.es).toMatch(/TODAS las caídas/)
    expect(r.falta.es).toMatch(/lesión/)
    expect(r.falta.en).toBeTypeOf('string')
    expect(FUENTES.CAIDAS(datos()).n).toBe(0)
  })

  it('reads Barthel newest-last and judges the change against Anexo C', () => {
    // The series arrives chronological, so current is the LAST row.
    const r = FUENTES.BARTHEL(datos({ barthel: [{ score: 60 }, { score: 70 }] }))
    expect(r.actual.score).toBe(70)
    expect(r.previo.score).toBe(60)
    expect(r.cambio).toMatchObject({ diff: 10, veredicto: 'MEJORA' })
    expect(r.umbral).toBe(5)
  })

  it('calls a change under the published threshold ESTABLE, never «mejoró»', () => {
    // «Por debajo del umbral, reporta "estable"» — Barthel's threshold is 5, so
    // a real +1 is stable. An up arrow here would be the unbacked improvement
    // the Manual forbids, and Miguel's record is exactly this case.
    const r = FUENTES.BARTHEL(datos({ barthel: [{ score: 54 }, { score: 55 }] }))
    expect(r.cambio).toMatchObject({ diff: 1, veredicto: 'ESTABLE', sustancial: false })
    expect(FUENTES.BARTHEL(datos({ barthel: [{ score: 60 }, { score: 55 }] })).cambio.veredicto).toBe('DETERIORO')
  })

  it('reports no comparison rather than a fake zero on a single reading', () => {
    const r = FUENTES.BARTHEL(datos({ barthel: [{ score: 70 }] }))
    expect(r.cambio).toMatchObject({ diff: null, veredicto: 'SIN_COMPARACION' })
    expect(FUENTES.BARTHEL(datos())).toBeNull()
  })

  it('hands over the drug list but keeps it PARCIAL — the classification is missing', () => {
    // Serves F-01's «affects gait» and F-03's «psychotropic» alike: the platform
    // holds names and doses, never a drug class.
    expect(FUENTES.MEDICACION_SIN_CLASIFICAR(datos())).toBeNull()
    const r = FUENTES.MEDICACION_SIN_CLASIFICAR(datos({ medications: [{ id: 'm1', name: 'Metformina' }] }))
    expect(r).toMatchObject({ estado: 'PARCIAL', n: 1 })
  })

  it('declares the previous-SPPB row as a gap — the enum cannot hold it', () => {
    // AssessmentType has no SPPB value, so «Resultados previos de esta escala»
    // can never be served. The old test fed a fixture with a type the API
    // cannot produce and called the row live; the row now declares the gap.
    const fila = filas(F01).find((f) => f.dato.es.includes('Resultados previos'))
    expect(fila.vivo).toBeUndefined()
    expect(fila.disponible).toBe(false)
    expect(fila.falta.es).toMatch(/no persiste resultados de SPPB/)
    expect(FUENTES.ESCALA_PREVIA).toBeUndefined()
  })

  it('separates «no plan yet» from «a plan nobody has marked»', () => {
    // Three different facts, and collapsing the middle one into the published
    // gap made the row claim the plan engine was missing while its own cards
    // were on screen.
    expect(FUENTES.ADHERENCIA(datos())).toBeNull()
    const sinMarcar = FUENTES.ADHERENCIA(datos({ tarjetas: [{ marcas: [] }] }))
    expect(sinMarcar).toMatchObject({ estado: 'PARCIAL', pct: null, sinMarcar: 1 })
    expect(sinMarcar.falta.es).toMatch(/aun no registra marcas|aún no registra marcas/)
    const r = FUENTES.ADHERENCIA(datos({ tarjetas: [{ marcas: [{ estado: 'HECHO' }, { estado: 'NO_HECHO', motivo: 'DOLOR' }] }] }))
    expect(r).toMatchObject({ estado: 'VIVO', pct: 50 })
  })
})

describe('F-02’s rows', () => {
  it('averages the tray and bands it, with the published 75 % cut', () => {
    // The real entry shape is { date, percent } — checked against ingesta.js,
    // not assumed. An invented shape is how a green suite hides a broken read.
    const meals = [
      { date: '2026-08-04', percent: 40 },
      { date: '2026-08-05', percent: 50 },
    ]
    const r = FUENTES.CHAROLA(datos({ meals }))
    expect(r.estado).toBe('VIVO')
    expect(r.promedio).toBe(45)
    expect(r.banda.semaforo).toBe('RED')
    expect(FUENTES.CHAROLA(datos())).toBeNull()
  })

  it('shows the last weight and stays PARCIAL — there is no weight series', () => {
    // The 6-month curve and the 5 %/3-month alert need a series the platform
    // does not expose; antropometria.js holds the rule, tested, waiting.
    expect(FUENTES.PESO(datos())).toBeNull()
    const r = FUENTES.PESO(datos({ vitalesUltimos: { WEIGHT: { value: 68.4, measuredAt: hace(10) } } }))
    expect(r).toMatchObject({ estado: 'PARCIAL' })
    expect(r.ultimo.value).toBe(68.4)
  })
})

describe('F-04’s rows', () => {
  it('reads the vitals from the latest-per-type map, not from a list', () => {
    expect(FUENTES.SIGNOS_7D(datos())).toBeNull()
    const r = FUENTES.SIGNOS_7D(
      datos({
        vitalesUltimos: {
          BP_SYSTOLIC: { value: 128 },
          BP_DIASTOLIC: { value: 76 },
          HEART_RATE: { value: 71 },
        },
      }),
    )
    expect(r.estado).toBe('VIVO')
    expect(r.sistolica.value).toBe(128)
    expect(r.spo2).toBeNull()
  })

  it('counts only charted readings inside the published 7-day window', () => {
    const r = FUENTES.SIGNOS_7D(
      datos({
        vitalesUltimos: { BP_SYSTOLIC: { value: 120 } },
        vitalesSerie: {
          BP_SYSTOLIC: [{ measuredAt: hace(2) }, { measuredAt: hace(6) }, { measuredAt: hace(30) }],
          HEART_RATE: [{ measuredAt: hace(1) }],
        },
      }),
    )
    expect(r.enVentana).toBe(3)
  })

  it('separates «one reading» from «no readings at all» in the window', () => {
    // A bare «0 tomas graficadas» reads as "this resident is fine". What it
    // actually says is that nobody has charted them in a week — the opposite.
    const v = (dias) => ({ type: 'BP_SYSTOLIC', value: 120, measuredAt: hace(dias) })
    const ninguna = FUENTES.SIGNOS_7D(
      datos({ vitalesUltimos: { BP_SYSTOLIC: v(30) }, vitalesSerie: { BP_SYSTOLIC: [v(30), v(40)] } }),
    )
    expect(ninguna.enVentana).toBe(0)
    expect(ninguna.conUnaSolaToma).toBe(0)
    expect(ninguna.series).toEqual({})
  })

  it('draws no trend from a single reading, and says so', () => {
    // The seeded record is exactly this case: one reading per type inside the
    // 7-day window. A line through one point would show a flat trajectory.
    const v = (dias) => ({ type: 'BP_SYSTOLIC', value: 120, measuredAt: hace(dias) })
    const uno = FUENTES.SIGNOS_7D(
      datos({ vitalesUltimos: { BP_SYSTOLIC: v(2) }, vitalesSerie: { BP_SYSTOLIC: [v(2), v(30)] } }),
    )
    expect(uno.series).toEqual({})
    expect(uno.conUnaSolaToma).toBe(1)

    const dos = FUENTES.SIGNOS_7D(
      datos({ vitalesUltimos: { BP_SYSTOLIC: v(2) }, vitalesSerie: { BP_SYSTOLIC: [v(2), v(4)] } }),
    )
    expect(dos.series.BP_SYSTOLIC).toHaveLength(2)
    expect(dos.conUnaSolaToma).toBe(0)
  })

  it('flags five or more active drugs, matching the published threshold', () => {
    const cinco = FUENTES.MEDICACION(datos({ medications: Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, name: 'x' })) }))
    expect(cinco.n).toBe(5)
    expect(FUENTES.MEDICACION(datos()).n).toBe(0)
  })

  it('keeps the specialist notes PARCIAL — the "since the last round" cut does not exist', () => {
    expect(FUENTES.NOTAS(datos())).toBeNull()
    expect(FUENTES.NOTAS(datos({ notes: [{ id: 'n1', createdAt: hace(1) }] }))).toMatchObject({ estado: 'PARCIAL', n: 1 })
  })
})

describe('resolving a whole block', () => {
  it('ignores rows with no source and never throws on a bad one', () => {
    expect(resolverFila({ dato: { es: 'x' } }, datos())).toBeNull()
    expect(resolverFila({ vivo: 'NO_EXISTE' }, datos())).toBeNull()
    // A source that blows up must not take the block down with it.
    expect(resolverFila({ vivo: 'BARTHEL' }, { barthel: null })).toBeNull()
  })

  it('counts F-01 with nothing on file as zero live rows', () => {
    // CAIDAS answers even with no falls (zero is a real answer), so an empty
    // platform still fills one row — and that is the honest count.
    expect(filasVivas(filas(F01), datos())).toBe(1)
  })

  it('fills more rows as the platform gains data', () => {
    const ricos = datos({
      incidents: [{ id: '1', type: 'FALL', occurredAt: hace(2) }],
      barthel: [{ score: 60 }, { score: 65 }],
      tarjetas: [{ marcas: [{ estado: 'HECHO' }] }],
      medications: [{ id: 'm1', name: 'Metformina' }],
    })
    expect(filasVivas(filas(F01), ricos)).toBe(4)
  })
})

describe('«o hubo al menos una caída en el ciclo» — F-01 Bloque 4', () => {
  const ciclo = { startDate: '2026-07-01' }

  it('says SI when a fall falls inside the cycle', () => {
    const r = caidasEnCiclo({
      incidents: [{ id: '1', type: 'FALL', occurredAt: hace(3) }],
      cycle: ciclo,
      ahora: AHORA,
    })
    expect(r).toMatchObject({ estado: 'SI', n: 1 })
  })

  it('ignores falls before the cycle started — the window is the cycle', () => {
    const r = caidasEnCiclo({
      incidents: [{ id: '1', type: 'FALL', occurredAt: '2026-06-20T10:00:00.000Z' }],
      cycle: ciclo,
      ahora: AHORA,
    })
    expect(r).toMatchObject({ estado: 'NO', n: 0 })
  })

  it('ignores events that are not falls', () => {
    const r = caidasEnCiclo({
      incidents: [{ id: '1', type: 'OTHER', occurredAt: hace(1) }],
      cycle: ciclo,
      ahora: AHORA,
    })
    expect(r.estado).toBe('NO')
  })

  it('ignores a fall stamped in the future — that is a data error, not a fall', () => {
    const r = caidasEnCiclo({
      incidents: [{ id: '1', type: 'FALL', occurredAt: new Date(AHORA + 86_400_000).toISOString() }],
      cycle: ciclo,
      ahora: AHORA,
    })
    expect(r.estado).toBe('NO')
  })

  it('reports SIN_DATOS rather than NO when it cannot tell', () => {
    // The difference is clinical: a resident whose fall history is unreadable
    // has NOT been shown to be fall-free, and Tinetti must not be withheld on
    // the strength of a blank.
    expect(caidasEnCiclo({ incidents: [], cycle: null, ahora: AHORA }).estado).toBe('SIN_DATOS')
    expect(caidasEnCiclo({ incidents: null, cycle: ciclo, ahora: AHORA }).estado).toBe('SIN_DATOS')
    expect(caidasEnCiclo({ incidents: [], cycle: ciclo, ahora: null }).estado).toBe('SIN_DATOS')
    expect(caidasEnCiclo({ incidents: [], cycle: { startDate: 'no-es-fecha' }, ahora: AHORA }).estado).toBe('SIN_DATOS')
  })
})

describe('F-03’s rows', () => {
  it('reads GDS newest-last and judges it by Anexo C, not by the sign', () => {
    // «GDS-15 — 2 puntos o cambio de categoría». Lower is better on GDS, so a
    // fall in the score is improvement — the opposite of Barthel.
    const r = FUENTES.GDS(datos({ gds: [{ score: 9 }, { score: 6 }] }))
    expect(r.actual.score).toBe(6)
    expect(r.cambio).toMatchObject({ diff: -3, veredicto: 'MEJORA' })
    expect(r.umbral).toBe(2)
    expect(r.corte).toBe(5)
    expect(r.rango).toEqual([0, 15])
  })

  it('calls a one-point move ESTABLE, unless it crosses a category', () => {
    expect(FUENTES.GDS(datos({ gds: [{ score: 8 }, { score: 7 }] })).cambio.veredicto).toBe('ESTABLE')
    // 5 → 4 is one point but crosses PROBABLE → SIN_DEPRESION, and Anexo C
    // publishes «o cambio de categoría» as substantial on its own.
    expect(FUENTES.GDS(datos({ gds: [{ score: 5 }, { score: 4 }] })).cambio.veredicto).toBe('MEJORA')
  })

  it('carries the series the row publishes a chart for', () => {
    const r = FUENTES.GDS(datos({ gds: [{ score: 9, assessedAt: hace(30) }, { score: 6, assessedAt: hace(2) }] }))
    expect(r.serie).toEqual([
      { fecha: hace(30), valor: 9 },
      { fecha: hace(2), valor: 6 },
    ])
    expect(FUENTES.GDS(datos())).toBeNull()
  })

  it('names the event kinds the registry cannot tell apart', () => {
    // The model types an incident FALL / MEDICATION_ERROR / BEHAVIORAL /
    // SKIN_INJURY / ELOPEMENT / OTHER. A row asking for duelo or a room change
    // must not report a count as though it had answered.
    const fila = { vivo: 'EVENTOS', tipos: ['duelo', 'hospitalizacion', 'caida', 'cambio de cuarto'] }
    const r = FUENTES.EVENTOS(datos({ incidents: [{ id: '1', type: 'FALL', occurredAt: hace(2) }] }), fila)
    expect(r.estado).toBe('PARCIAL')
    expect(r.sinModelar).toEqual(['duelo', 'hospitalizacion', 'cambio de cuarto'])
  })

  it('stays VIVO for a row that does not name kinds', () => {
    expect(FUENTES.EVENTOS(datos(), null).estado).toBe('VIVO')
    expect(FUENTES.EVENTOS(datos(), { vivo: 'EVENTOS', tipos: ['caida'] }).estado).toBe('VIVO')
  })
})

describe('the resolvers read fields that actually exist', () => {
  // Three separate bugs in this file's history were one thing: code reading a
  // field name nobody checked, with a fixture that invented the same name. The
  // guard is to build fixtures from the recorded key sets and assert the
  // resolver got a value out — a wrong name yields null or NaN, never a match.
  const fila = (clave, valores = {}) =>
    Object.fromEntries(CLAVES_API[clave].map((k) => [k, valores[k] ?? null]))

  it('reads a vital’s date from the field the API sends', () => {
    const v = fila('vital', { type: 'BP_SYSTOLIC', value: 128, measuredAt: hace(2) })
    expect(v.takenAt).toBeUndefined() // the field that does not exist
    const r = FUENTES.SIGNOS_7D(
      datos({ vitalesUltimos: { BP_SYSTOLIC: v }, vitalesSerie: { BP_SYSTOLIC: [v, { ...v, measuredAt: hace(1) }] } }),
    )
    expect(r.enVentana).toBe(2)
    expect(r.series.BP_SYSTOLIC).toHaveLength(2)
    expect(r.series.BP_SYSTOLIC[0].fecha).toBe(hace(2))
  })

  it('reads an assessment’s score and date from the fields the API sends', () => {
    const a = (score, dias) => fila('assessment', { type: 'GDS', score, assessedAt: hace(dias) })
    const r = FUENTES.GDS(datos({ gds: [a(9, 30), a(6, 2)] }))
    expect(r.serie).toEqual([
      { fecha: hace(30), valor: 9 },
      { fecha: hace(2), valor: 6 },
    ])
    expect(r.cambio.diff).toBe(-3)
  })

  it('reads an incident’s type and date from the fields the API sends', () => {
    const i = fila('incident', { id: '1', type: 'FALL', occurredAt: hace(3) })
    expect(FUENTES.CAIDAS(datos({ incidents: [i] })).n).toBe(1)
    expect(caidasEnCiclo({ incidents: [i], cycle: { startDate: '2026-07-01' }, ahora: AHORA }).estado).toBe('SI')
  })

  it('reads a medication’s name and a note’s date', () => {
    const m = fila('medication', { id: 'm1', name: 'Metformina' })
    expect(FUENTES.MEDICACION_SIN_CLASIFICAR(datos({ medications: [m] })).items[0].name).toBe('Metformina')
    const n = fila('note', { id: 'n1', createdAt: hace(1) })
    expect(FUENTES.NOTAS(datos({ notes: [n] })).items[0].createdAt).toBe(hace(1))
  })

  it('reads a meal entry’s date and percentage', () => {
    const meals = [fila('meal', { date: '2026-08-04', percent: 40 }), fila('meal', { date: '2026-08-05', percent: 50 })]
    expect(FUENTES.CHAROLA(datos({ meals })).promedio).toBe(45)
  })
})

describe('la ventana publicada de 7 días vale también para las cifras, no sólo para la gráfica', () => {
  /**
   * F-04 p.2, y=540.80: «Signos vitales de los últimos 7 días con gráfica». Los
   * 7 días son parte del dato publicado.
   *
   * La serie sí se acotaba; las cifras salían de `vitalesUltimos`, que es la
   * última toma de cada tipo SIN filtro de fecha. Un residente sin medir en tres
   * semanas mostraba sus cifras de hace tres semanas bajo ese rótulo.
   */
  const toma = (tipo, valor, dias) =>
    Object.fromEntries(CLAVES_API.vital.map((k) => [k, { type: tipo, value: valor, measuredAt: hace(dias) }[k] ?? null]))

  it('marca cada cifra como dentro o fuera de la ventana, con su fecha', () => {
    const r = FUENTES.SIGNOS_7D(
      datos({
        vitalesUltimos: {
          BP_SYSTOLIC: toma('BP_SYSTOLIC', 128, 2),
          BP_DIASTOLIC: toma('BP_DIASTOLIC', 80, 2),
          HEART_RATE: toma('HEART_RATE', 72, 21), // tres semanas
        },
        vitalesSerie: {},
      }),
    )
    expect(r.sistolica.dentro).toBe(true)
    expect(r.fc.dentro).toBe(false)
    expect(r.fc.fecha).toBe(hace(21))
    // Fuera de ventana NO se borra: el valor sigue siendo información.
    expect(r.fc.value).toBe(72)
  })

  it('una toma en el borde de los 7 días sigue dentro', () => {
    const r = FUENTES.SIGNOS_7D(
      datos({ vitalesUltimos: { BP_SYSTOLIC: toma('BP_SYSTOLIC', 120, 7) }, vitalesSerie: {} }),
    )
    expect(r.sistolica.dentro).toBe(true)
  })

  it('y una con fecha futura no cuenta como toma de esta semana', () => {
    // `dentroDeDias` acota los DOS extremos: una edad negativa cumplía
    // trivialmente «edad <= 7 días» y un año mal tecleado se convertía en
    // «hay toma de esta semana».
    const r = FUENTES.SIGNOS_7D(
      datos({ vitalesUltimos: { BP_SYSTOLIC: toma('BP_SYSTOLIC', 120, -3) }, vitalesSerie: {} }),
    )
    expect(r.sistolica.dentro).toBe(false)
  })
})
