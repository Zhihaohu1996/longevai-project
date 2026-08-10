import { describe, it, expect } from 'vitest'
import { computeScore, bandFor, semaphoreFor, triggersFor, deltaVsPrevious, evaluate } from './engine'
import { SPPB, scoreFromTime, gaitSpeed } from './definitions/sppb'

/** A full SPPB: equilibrio 1+1+2=4, marcha 3, fuerza 2 → 9. */
const FULL = {
  'FIS-SPPB-01': 1,
  'FIS-SPPB-02': 1,
  'FIS-SPPB-03': 2,
  'FIS-SPPB-04': 3,
  'FIS-SPPB-05': 2,
}

describe('computeScore', () => {
  it('sums the three SPPB subtotals into the headline score', () => {
    const r = computeScore(SPPB, FULL)
    expect(r.total).toBe(9)
    expect(r.subtotals).toEqual({ equilibrio: 4, marcha: 3, fuerza: 2 })
    expect(r.complete).toBe(true)
    expect(r.missing).toEqual([])
  })

  it('records the version the result was scored against', () => {
    // Manual §5: historical records must stay reproducible against the
    // definition in force when they were captured.
    const r = computeScore(SPPB, FULL)
    expect(r.clave).toBe('SPPB')
    expect(r.version).toBe(SPPB.version)
  })

  it('returns null rather than a partial total when an item is unanswered', () => {
    // A partial subtotal is a clinically misleading number: a missing balance
    // item must not silently read as a zero score.
    const r = computeScore(SPPB, { ...FULL, 'FIS-SPPB-03': null })
    expect(r.total).toBeNull()
    expect(r.subtotals.equilibrio).toBeNull()
    expect(r.subtotals.marcha).toBe(3)
    expect(r.missing).toEqual(['FIS-SPPB-03'])
    expect(r.complete).toBe(false)
  })

  it('treats a genuine zero as answered, not as missing', () => {
    const r = computeScore(SPPB, { ...FULL, 'FIS-SPPB-01': 0 })
    expect(r.total).toBe(8)
    expect(r.missing).toEqual([])
  })
})

describe('bandFor / semaphoreFor', () => {
  it.each([
    [0, 'GRAVE', 'RED'],
    [4, 'GRAVE', 'RED'],
    [5, 'MODERADA', 'AMBER'],
    [6, 'MODERADA', 'AMBER'],
    [7, 'LEVE', 'AMBER'],
    [9, 'LEVE', 'AMBER'],
    [10, 'MINIMA', 'GREEN'],
    [12, 'MINIMA', 'GREEN'],
  ])('total %i falls in %s (%s)', (total, key, semaforo) => {
    expect(bandFor(SPPB, total).key).toBe(key)
    expect(semaphoreFor(SPPB, total)).toBe(semaforo)
  })

  it('has no band for an unknown total', () => {
    expect(bandFor(SPPB, null)).toBeNull()
    expect(semaphoreFor(SPPB, null)).toBeNull()
  })
})

describe('triggersFor', () => {
  it('opens Tinetti POMA at SPPB ≤ 6', () => {
    const t = triggersFor(SPPB, computeScore(SPPB, { ...FULL, 'FIS-SPPB-04': 0, 'FIS-SPPB-05': 0 }))
    expect(t.map((x) => x.abre)).toEqual(['TINETTI_POMA'])
  })

  it('does not open it at 7', () => {
    expect(triggersFor(SPPB, { total: 7, subtotals: {} })).toEqual([])
  })

  it('does not fire on an incomplete score', () => {
    // An unanswered form must not unfold a conditional scale on a phantom total.
    expect(triggersFor(SPPB, { total: null, subtotals: {} })).toEqual([])
  })
})

describe('deltaVsPrevious — Anexo C', () => {
  it('reports MEJORA when the change reaches the published threshold', () => {
    expect(deltaVsPrevious(SPPB, 8, 6)).toMatchObject({ diff: 2, veredicto: 'MEJORA', sustancial: true })
  })

  it('reports DETERIORO in the other direction', () => {
    expect(deltaVsPrevious(SPPB, 6, 8)).toMatchObject({ diff: -2, veredicto: 'DETERIORO', sustancial: true })
  })

  it('reports ESTABLE for no change', () => {
    expect(deltaVsPrevious(SPPB, 8, 8)).toMatchObject({ diff: 0, veredicto: 'ESTABLE' })
  })

  it('reports ESTABLE for a visible change that is BELOW the threshold', () => {
    // The rule that protects the model's credibility: "por debajo del umbral,
    // reporta estable". A 2-point move on a scale whose minimal change is 3 is
    // NOT an improvement, however tempting it looks on the chart.
    const tresPuntos = { ...SPPB, cambioRelevante: 3, estratoCuentaComoSustancial: false }
    expect(deltaVsPrevious(tresPuntos, 8, 6)).toMatchObject({ diff: 2, veredicto: 'ESTABLE', sustancial: false })
  })

  it('counts a stratum change as substantial where the instrument says so', () => {
    // Anexo C for Tinetti/GDS-15 reads "N puntos o cambio de estrato".
    const conEstrato = { ...SPPB, cambioRelevante: 5, estratoCuentaComoSustancial: true }
    // 6 → 7 crosses MODERADA → LEVE although the diff is only 1.
    expect(deltaVsPrevious(conEstrato, 7, 6)).toMatchObject({ veredicto: 'MEJORA', sustancial: true })
  })

  it('inverts direction for an instrument where lower is better', () => {
    const menorEsMejor = { ...SPPB, mayorEsMejor: false }
    expect(deltaVsPrevious(menorEsMejor, 6, 8).veredicto).toBe('MEJORA')
  })

  it('cannot compare without a previous visit', () => {
    expect(deltaVsPrevious(SPPB, 9, null)).toMatchObject({ veredicto: 'SIN_COMPARACION' })
  })
})

describe('scoreFromTime — stopwatch conversion', () => {
  it.each([
    [4.81, 4],
    [4.82, 3],
    [6.2, 3],
    [6.21, 2],
    [8.7, 2],
    [8.71, 1],
    [20.0, 1],
  ])('4 m gait in %ss scores %i', (segundos, valor) => {
    const item = SPPB.reactivos.find((i) => i.id === 'FIS-SPPB-04')
    expect(scoreFromTime(item, segundos)).toBe(valor)
  })

  // Every published boundary of FIS-SPPB-05, read off the cuadernillo rather
  // than off the code: «No puede o tarda MÁS DE 60 s → 0 · 16.70 s o más → 1 ·
  // De 13.70 a 16.69 → 2 · De 11.20 a 13.69 → 3 · 11.19 s o menos → 4».
  it.each([
    [11.19, 4],
    [11.2, 3],
    [13.69, 3],
    [13.7, 2],
    [16.69, 2],
    [16.7, 1],
    [59.9, 1],
    [60.0, 1], // «más de 60 s» — exactly 60.00 is not more than 60
    [60.01, 0],
    [90, 0],
  ])('5 chair stands in %ss scores %i', (segundos, valor) => {
    const item = SPPB.reactivos.find((i) => i.id === 'FIS-SPPB-05')
    expect(scoreFromTime(item, segundos)).toBe(valor)
  })

  it('reads each timing boundary off the published wording, not off the code', () => {
    // This test exists because the previous one asserted 60.0 → 0, which is
    // what the implementation did and not what the booklet says. A test written
    // from the code cannot catch the code being wrong.
    const fuerza = SPPB.reactivos.find((i) => i.id === 'FIS-SPPB-05')
    const cero = fuerza.desdeTiempo.find((b) => b.valor === 0)
    const uno = fuerza.desdeTiempo.find((b) => b.valor === 1)
    expect(cero.hasta).toBeNull()
    expect(uno).toMatchObject({ hasta: 60.0, inclusive: true })

    // Gait states its boundary as "De 6.21 a 8.70", so 8.70 belongs to that
    // band and the exclusive bound is 8.71. Both conventions must round-trip.
    const marcha = SPPB.reactivos.find((i) => i.id === 'FIS-SPPB-04')
    expect(scoreFromTime(marcha, 8.7)).toBe(2)
    expect(scoreFromTime(marcha, 8.71)).toBe(1)
  })
})

describe('gaitSpeed', () => {
  it('converts 4 m in 5 s to 0.8 m/s — the frailty marker', () => {
    const item = SPPB.reactivos.find((i) => i.id === 'FIS-SPPB-04')
    expect(gaitSpeed(item, 5)).toBeCloseTo(0.8, 5)
  })

  it('has no speed without a time', () => {
    const item = SPPB.reactivos.find((i) => i.id === 'FIS-SPPB-04')
    expect(gaitSpeed(item, 0)).toBeNull()
  })
})

describe('evaluate', () => {
  it('returns score, band, semaphore, triggers and delta in one pass', () => {
    const e = evaluate(SPPB, { ...FULL, 'FIS-SPPB-04': 1, 'FIS-SPPB-05': 1 }, 9)
    expect(e.total).toBe(6)
    expect(e.banda.key).toBe('MODERADA')
    expect(e.semaforo).toBe('AMBER')
    expect(e.disparadores.map((d) => d.abre)).toEqual(['TINETTI_POMA'])
    expect(e.delta).toMatchObject({ diff: -3, veredicto: 'DETERIORO' })
  })
})
