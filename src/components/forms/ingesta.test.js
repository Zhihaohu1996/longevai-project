import { describe, it, expect } from 'vitest'
import { promedioSemanal, diasRegistrados, bandaIngesta, BANDAS_INGESTA, UMBRAL_POLIFARMACIA } from './ingesta'

const meal = (date, percent) => ({ date, mealType: 'LUNCH', percent })

describe('promedioSemanal', () => {
  it('has no average without entries', () => {
    expect(promedioSemanal([])).toBeNull()
    expect(promedioSemanal()).toBeNull()
  })

  it('averages every entry when a week or less is on file', () => {
    expect(promedioSemanal([meal('2026-08-01', 40), meal('2026-08-01', 60)])).toBe(50)
  })

  it('keeps only the seven most recent distinct days', () => {
    // Ten days on file; the three oldest (all zeros) must not drag the week down.
    const viejos = ['01', '02', '03'].map((d) => meal(`2026-07-${d}`, 0))
    const recientes = ['10', '11', '12', '13', '14', '15', '16'].map((d) => meal(`2026-07-${d}`, 70))
    expect(promedioSemanal([...viejos, ...recientes])).toBe(70)
  })

  it('is insensitive to the order entries arrive in', () => {
    const a = [meal('2026-07-01', 0), meal('2026-07-20', 80)]
    const b = [meal('2026-07-20', 80), meal('2026-07-01', 0)]
    expect(promedioSemanal(a)).toBe(promedioSemanal(b))
  })

  it('counts distinct days, not rows', () => {
    expect(diasRegistrados([meal('2026-08-01', 40), meal('2026-08-01', 60), meal('2026-08-02', 50)])).toBe(2)
  })
})

describe('bandaIngesta', () => {
  it.each([
    [100, 'ADECUADA', 'GREEN'],
    [75, 'ADECUADA', 'GREEN'],
    [74.9, 'DISMINUIDA', 'AMBER'],
    [50, 'DISMINUIDA', 'AMBER'],
    [49.9, 'MUY_DISMINUIDA', 'RED'],
    [0, 'MUY_DISMINUIDA', 'RED'],
  ])('%s %% is %s (%s)', (promedio, key, semaforo) => {
    expect(bandaIngesta(promedio).key).toBe(key)
    expect(bandaIngesta(promedio).semaforo).toBe(semaforo)
  })

  it('has no band without an average', () => {
    expect(bandaIngesta(null)).toBeNull()
  })

  it('marks 75 %% as published and the lower split as inferred', () => {
    // F-02 publishes only "menor a 75 %". The 50 % boundary is ours, taken from
    // the ENF-DIA-01 capture bands, and the UI must be able to say so.
    const [adecuada, disminuida, muy] = BANDAS_INGESTA
    expect(adecuada.publicado).toBe(true)
    expect(disminuida.publicado).toBe(false)
    expect(muy.publicado).toBe(false)
  })

  it('agrees with the F-02 alert threshold', () => {
    // "Alerta automática si promedio semanal menor a 75 %."
    expect(bandaIngesta(74.99).semaforo).not.toBe('GREEN')
    expect(bandaIngesta(75).semaforo).toBe('GREEN')
  })
})

describe('polypharmacy threshold', () => {
  it('is five, per Manual §8 rule 11', () => {
    expect(UMBRAL_POLIFARMACIA).toBe(5)
  })
})

describe('promedioSemanal weighs days, not rows', () => {
  it('keeps a three-meal day from outvoting a one-meal day', () => {
    // Day A: three meals at 100 %. Day B: one meal at 0 %.
    // Row-mean says 75 % (no alert); day-mean says 50 % (alert) — and the
    // function's own contract, «una semana de días», is the day-mean.
    const entries = [
      { date: '2026-08-04', percent: 100 },
      { date: '2026-08-04', percent: 100 },
      { date: '2026-08-04', percent: 100 },
      { date: '2026-08-05', percent: 0 },
    ]
    expect(promedioSemanal(entries)).toBe(50)
  })
})
