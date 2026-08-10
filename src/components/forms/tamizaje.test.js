import { describe, it, expect } from 'vitest'
import { tamizajePositivo, tamizajeIncompleto } from './tamizaje'

const ITEMS = [
  { id: 'PSI-SEG-01' },
  { id: 'PSI-SEG-02' },
  { id: 'PSI-SEG-03' },
]

describe('tamizajePositivo', () => {
  it('is negative when nothing has been answered', () => {
    expect(tamizajePositivo({})).toBe(false)
  })

  it('fires on PSI-SEG-02 affirmative', () => {
    expect(tamizajePositivo({ 'PSI-SEG-02': 'SI' })).toBe(true)
  })

  it('fires on PSI-SEG-03 affirmative', () => {
    expect(tamizajePositivo({ 'PSI-SEG-03': 'SI' })).toBe(true)
  })

  it('does NOT fire on PSI-SEG-01 alone, however severe', () => {
    // "Ya no vale la pena seguir" is graded, not affirmative: the cuadernillo's
    // protocol names PSI-SEG-02 and PSI-SEG-03. Firing the whole immediate
    // protocol on a graded answer would erode its meaning.
    expect(tamizajePositivo({ 'PSI-SEG-01': 'SI_FRECUENTE' })).toBe(false)
  })

  it('is negative when both affirmative items are answered No', () => {
    expect(tamizajePositivo({ 'PSI-SEG-01': 'NO', 'PSI-SEG-02': 'NO', 'PSI-SEG-03': 'NO' })).toBe(false)
  })

  it('is negative when PSI-SEG-03 is "no aplica" (2), not affirmative', () => {
    expect(tamizajePositivo({ 'PSI-SEG-02': 'NO', 'PSI-SEG-03': 2 })).toBe(false)
  })

  it('tolerates a missing responses object', () => {
    expect(tamizajePositivo()).toBe(false)
  })
})

describe('tamizajeIncompleto', () => {
  it('lists every unanswered mandatory item', () => {
    expect(tamizajeIncompleto(ITEMS, {})).toEqual(['PSI-SEG-01', 'PSI-SEG-02', 'PSI-SEG-03'])
  })

  it('counts a zero as answered', () => {
    // "No" is an answer. Treating 0 as missing would block signing a negative
    // screening, which is the common case.
    expect(tamizajeIncompleto(ITEMS, { 'PSI-SEG-01': 'NO', 'PSI-SEG-02': 'NO', 'PSI-SEG-03': 'NO' })).toEqual([])
  })

  it('ignores conditional follow-ups', () => {
    const withFollowUp = [...ITEMS, { id: 'PSI-SEG-04', muestraSi: { campo: 'PSI-SEG-02', igual: 1 } }]
    expect(tamizajeIncompleto(withFollowUp, { 'PSI-SEG-01': 'NO', 'PSI-SEG-02': 'NO', 'PSI-SEG-03': 'NO' })).toEqual([])
  })
})
