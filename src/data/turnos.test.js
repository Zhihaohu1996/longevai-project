import { describe, it, expect } from 'vitest'
import { TURNOS, TURNOS_ORDEN, turnoDe, fechaLocal, instanciaDe } from './turnos'

/**
 * The shift catalog existed in three copies before this module. The tests below
 * pin the two things the copies disagreed about silently: where the night shift
 * wraps, and which calendar day a 22:00–06:00 shift belongs to.
 */

describe('the published shift names', () => {
  it('runs in the order a day runs', () => {
    expect(TURNOS_ORDEN).toEqual(['MATUTINO', 'VESPERTINO', 'NOCTURNO'])
    // «turno nocturno» (F-01 FIS-PLAN-06) and «turno vespertino» (F-02) are the
    // two the cuadernillos print by name.
    expect(TURNOS.map((t) => t.label.es)).toEqual(['Matutino', 'Vespertino', 'Nocturno'])
  })
})

describe('which shift an hour belongs to', () => {
  it('covers the whole clock, with the night wrapping midnight', () => {
    const esperado = {
      0: 'NOCTURNO', 5: 'NOCTURNO', 6: 'MATUTINO', 13: 'MATUTINO',
      14: 'VESPERTINO', 21: 'VESPERTINO', 22: 'NOCTURNO', 23: 'NOCTURNO',
    }
    for (const [h, turno] of Object.entries(esperado)) expect(turnoDe(Number(h)), `${h}h`).toBe(turno)
    // No hour falls through: every one of the 24 resolves to a real shift.
    for (let h = 0; h < 24; h++) expect(TURNOS_ORDEN).toContain(turnoDe(h))
  })
})

describe('which day the capture belongs to', () => {
  it('uses the LOCAL date, never the UTC one', () => {
    // 23:30 local is already tomorrow in UTC. An ISO date would file the night
    // shift under the wrong day — this happened once, to a nursing card.
    const tarde = new Date(2026, 7, 5, 23, 30)
    expect(fechaLocal(tarde.getTime())).toBe('2026-08-05')
    // The ISO-vs-local divergence only exists west of Greenwich (Mexico is).
    // Asserting it unconditionally made the suite fail in UTC — e.g. in CI.
    if (tarde.getTimezoneOffset() > 0) {
      expect(new Date(tarde).toISOString().slice(0, 10)).not.toBe('2026-08-05')
    }
  })

  it('files a night shift under the day it STARTED', () => {
    // A nurse working 22:00 Aug 5 → 06:00 Aug 6 is doing one shift. Splitting
    // it at midnight would strand the first two hours in a record nobody
    // reopens, and «Líquidos totales del turno» would count half a shift.
    const antesDeMedianoche = instanciaDe(new Date(2026, 7, 5, 23, 30).getTime())
    const despuesDeMedianoche = instanciaDe(new Date(2026, 7, 6, 2, 15).getTime())
    expect(antesDeMedianoche).toEqual({ fecha: '2026-08-05', turno: 'NOCTURNO' })
    expect(despuesDeMedianoche).toEqual({ fecha: '2026-08-05', turno: 'NOCTURNO' })
  })

  it('keeps the day shifts on their own day', () => {
    expect(instanciaDe(new Date(2026, 7, 6, 8, 0).getTime())).toEqual({ fecha: '2026-08-06', turno: 'MATUTINO' })
    expect(instanciaDe(new Date(2026, 7, 6, 15, 0).getTime())).toEqual({ fecha: '2026-08-06', turno: 'VESPERTINO' })
    // 22:00 is already the night, and still today.
    expect(instanciaDe(new Date(2026, 7, 6, 22, 0).getTime())).toEqual({ fecha: '2026-08-06', turno: 'NOCTURNO' })
  })
})
