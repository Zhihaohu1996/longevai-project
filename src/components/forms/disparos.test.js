import { describe, it, expect } from 'vitest'
import { DISPAROS_CRUZADOS, disparosEvaluables, evaluarDisparos, disparadas } from './disparos'

const estadoDe = (clave, contexto) => evaluarDisparos(contexto).find((e) => e.regla.clave === clave).estado

describe('Manual §8 · the cross-trigger table', () => {
  it('carries the eleven published rules, in the table’s order', () => {
    expect(DISPAROS_CRUZADOS.map((d) => d.clave)).toEqual([
      'SARC_F_4',
      'SPPB_6',
      'PESO_5PCT',
      'GDS_15_10',
      'TAMIZAJE_SEGURIDAD',
      'EAT_10_3',
      'MASTICACION',
      'CAIDA',
      'DOLOR_4_TRES_DIAS',
      'ADHERENCIA_60',
      'POLIFARMACIA_5',
    ])
  })

  it('gives every rule both halves of its published row', () => {
    for (const d of DISPAROS_CRUZADOS) {
      expect(d.condicion.es.length, d.clave).toBeGreaterThan(10)
      expect(d.accion.es.length, d.clave).toBeGreaterThan(20)
    }
  })

  it('names a blocker for every rule it cannot evaluate, and none for the rest', () => {
    for (const d of DISPAROS_CRUZADOS) {
      if (d.dispara == null) expect(d.bloqueadoPor?.es.length, d.clave).toBeGreaterThan(40)
      else expect(d.bloqueadoPor, d.clave).toBeNull()
    }
  })

  it('can evaluate nine of the eleven with what the platform holds today', () => {
    // Rule 10 joined the list when the Manual §6 plan engine landed: cards
    // exist, marks exist, adherence is computable.
    expect(disparosEvaluables().map((d) => d.clave)).toEqual([
      'SARC_F_4', 'SPPB_6', 'GDS_15_10', 'TAMIZAJE_SEGURIDAD',
      'EAT_10_3', 'MASTICACION', 'CAIDA', 'ADHERENCIA_60', 'POLIFARMACIA_5',
    ])
    // The two that cannot are both blocked on persisted history, never on a
    // missing threshold — every threshold in §8 is published.
    expect(DISPAROS_CRUZADOS.filter((d) => d.dispara == null).map((d) => d.clave)).toEqual([
      'PESO_5PCT', 'DOLOR_4_TRES_DIAS',
    ])
  })
})

describe('"cannot tell" is not "did not fire"', () => {
  it('reports SIN_DATOS, not NO_DISPARADA, when the form does not capture the input', () => {
    // The bug this guards: a predicate written as `x != null && x >= 4` returns
    // false for a missing x, so an empty form reports all eleven rules clear.
    const vacio = evaluarDisparos({})
    expect(vacio.filter((e) => e.estado === 'NO_DISPARADA')).toHaveLength(0)
    expect(vacio.filter((e) => e.estado === 'SIN_DATOS')).toHaveLength(9)
    expect(vacio.filter((e) => e.estado === 'NO_COMPUTABLE')).toHaveLength(2)
  })

  it('separates a rule the platform cannot compute from one this form does not feed', () => {
    // Both are "no answer", and lumping them together hides which of the two
    // is our problem to fix.
    expect(estadoDe('SARC_F_4', {})).toBe('SIN_DATOS')
    expect(estadoDe('PESO_5PCT', {})).toBe('NO_COMPUTABLE')
  })
})

describe('the eight computable rules, at their published thresholds', () => {
  it.each([
    ['SARC_F_4', { escalas: { SARC_F: 3 } }, 'NO_DISPARADA'],
    ['SARC_F_4', { escalas: { SARC_F: 4 } }, 'DISPARADA'],
    ['SPPB_6', { escalas: { SPPB: 7 } }, 'NO_DISPARADA'],
    ['SPPB_6', { escalas: { SPPB: 6 } }, 'DISPARADA'],
    ['GDS_15_10', { escalas: { GDS_15: 9 } }, 'NO_DISPARADA'],
    ['GDS_15_10', { escalas: { GDS_15: 10 } }, 'DISPARADA'],
    ['EAT_10_3', { escalas: { EAT_10: 2 } }, 'NO_DISPARADA'],
    ['EAT_10_3', { escalas: { EAT_10: 3 } }, 'DISPARADA'],
    ['POLIFARMACIA_5', { farmacosActivos: 4 }, 'NO_DISPARADA'],
    ['POLIFARMACIA_5', { farmacosActivos: 5 }, 'DISPARADA'],
  ])('%s with %j is %s', (clave, contexto, esperado) => {
    expect(estadoDe(clave, contexto)).toBe(esperado)
  })

  it('reads a score of zero as data, not as absence', () => {
    // SPPB 0 is the worst possible score and must fire; a `!value` check would
    // have treated it as unanswered.
    expect(estadoDe('SPPB_6', { escalas: { SPPB: 0 } })).toBe('DISPARADA')
    expect(estadoDe('GDS_15_10', { escalas: { GDS_15: 0 } })).toBe('NO_DISPARADA')
    expect(estadoDe('POLIFARMACIA_5', { farmacosActivos: 0 })).toBe('NO_DISPARADA')
  })

  it('fires the safety screening on either affirmative item, and only then', () => {
    expect(estadoDe('TAMIZAJE_SEGURIDAD', { respuestas: {} })).toBe('SIN_DATOS')
    expect(estadoDe('TAMIZAJE_SEGURIDAD', { respuestas: { 'PSI-SEG-02': 'NO', 'PSI-SEG-03': 'NO' } })).toBe('NO_DISPARADA')
    expect(estadoDe('TAMIZAJE_SEGURIDAD', { respuestas: { 'PSI-SEG-02': 'SI' } })).toBe('DISPARADA')
    expect(estadoDe('TAMIZAJE_SEGURIDAD', { respuestas: { 'PSI-SEG-03': 'SI' } })).toBe('DISPARADA')
    // PSI-SEG-01 is graded, not affirmative: F-03 keys the protocol on 02 or 03.
    expect(estadoDe('TAMIZAJE_SEGURIDAD', { respuestas: { 'PSI-SEG-01': 'SI_FRECUENTE', 'PSI-SEG-02': 'NO' } })).toBe('NO_DISPARADA')
  })

  it('fires the dentistry referral on any chewing answer but the first', () => {
    expect(estadoDe('MASTICACION', { respuestas: { 'NUT-ENT-02': 'SIN_PROBLEMA' } })).toBe('NO_DISPARADA')
    expect(estadoDe('MASTICACION', { respuestas: { 'NUT-ENT-02': 'CARNE' } })).toBe('DISPARADA')
    expect(estadoDe('MASTICACION', { respuestas: {} })).toBe('SIN_DATOS')
  })

  it('fires on a recorded fall and on no other event', () => {
    expect(estadoDe('CAIDA', { respuestas: { 'ENF-EVT-01': 'FIEBRE' } })).toBe('NO_DISPARADA')
    expect(estadoDe('CAIDA', { respuestas: { 'ENF-EVT-01': 'CAIDA' } })).toBe('DISPARADA')
  })
})

describe('the three that cannot be evaluated', () => {
  it('never report a verdict, however much is captured', () => {
    const todo = {
      escalas: { SPPB: 0, GDS_15: 15, SARC_F: 10, EAT_10: 40 },
      respuestas: { 'ENF-DIA-05': 9, 'NUT-ENT-02': 'CARNE', 'ENF-EVT-01': 'CAIDA' },
      farmacosActivos: 9,
    }
    for (const clave of ['PESO_5PCT', 'DOLOR_4_TRES_DIAS']) {
      expect(estadoDe(clave, todo), clave).toBe('NO_COMPUTABLE')
    }
  })

  it('does not let a single pain reading masquerade as "sustained three days"', () => {
    // The screen used to say a pain of 4 suspends the physiotherapy plan. The
    // rule needs three days, so one reading of 9 still fires nothing.
    expect(estadoDe('DOLOR_4_TRES_DIAS', { respuestas: { 'ENF-DIA-05': 9 } })).toBe('NO_COMPUTABLE')
    expect(DISPAROS_CRUZADOS.find((d) => d.clave === 'DOLOR_4_TRES_DIAS').bloqueadoPor.es).toMatch(
      /NO cumple esta regla/,
    )
  })
})

describe('what a specialist sees at the end of a capture', () => {
  it('lists only the rules actually met', () => {
    const r = disparadas({
      escalas: { SPPB: 5, GDS_15: 3 },
      respuestas: { 'PSI-SEG-02': 'NO', 'PSI-SEG-03': 'NO' },
      farmacosActivos: 7,
    })
    expect(r.map((e) => e.regla.clave)).toEqual(['SPPB_6', 'POLIFARMACIA_5'])
  })

  it('is empty when nothing is met, rather than empty when nothing is known', () => {
    expect(disparadas({ escalas: { SPPB: 12 } })).toHaveLength(0)
    expect(disparadas({})).toHaveLength(0)
    // …which is why the panel reports the two cases with different wording.
    expect(evaluarDisparos({}).every((e) => e.estado !== 'NO_DISPARADA')).toBe(true)
  })
})
