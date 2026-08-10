import { describe, it, expect } from 'vitest'
import { toggleChip } from './chips'

// MED-02 «Eventos desde la última ronda»: "Ninguno" is exclusive, the findings
// are not.
const OPCIONES = [
  { valor: 'NINGUNO', exclusivo: true, label: { es: 'Ninguno', en: 'None' } },
  { valor: 'CAIDA', label: { es: 'Caída', en: 'Fall' } },
  { valor: 'FIEBRE', label: { es: 'Fiebre', en: 'Fever' } },
  { valor: 'SANGRADO', label: { es: 'Sangrado', en: 'Bleeding' } },
]

describe('toggleChip', () => {
  it('adds an option that was not selected', () => {
    expect(toggleChip(OPCIONES, [], 'CAIDA')).toEqual(['CAIDA'])
  })

  it('removes an option that was selected', () => {
    expect(toggleChip(OPCIONES, ['CAIDA', 'FIEBRE'], 'CAIDA')).toEqual(['FIEBRE'])
  })

  it('accumulates non-exclusive options', () => {
    expect(toggleChip(OPCIONES, ['CAIDA'], 'FIEBRE')).toEqual(['CAIDA', 'FIEBRE'])
  })

  it('clears everything else when an exclusive option is picked', () => {
    // "Ninguno" and three findings is a contradiction the record must not hold.
    expect(toggleChip(OPCIONES, ['CAIDA', 'FIEBRE', 'SANGRADO'], 'NINGUNO')).toEqual(['NINGUNO'])
  })

  it('clears the exclusive option when a finding is picked afterwards', () => {
    expect(toggleChip(OPCIONES, ['NINGUNO'], 'CAIDA')).toEqual(['CAIDA'])
  })

  it('lets an exclusive option be unticked, leaving nothing selected', () => {
    expect(toggleChip(OPCIONES, ['NINGUNO'], 'NINGUNO')).toEqual([])
  })

  it('ignores a value that is not in the option set', () => {
    expect(toggleChip(OPCIONES, ['CAIDA'], 'INVENTADO')).toEqual(['CAIDA'])
  })

  it('tolerates an undefined starting selection', () => {
    expect(toggleChip(OPCIONES, undefined, 'CAIDA')).toEqual(['CAIDA'])
  })

  it('does not mutate the array it was given', () => {
    const before = ['CAIDA']
    toggleChip(OPCIONES, before, 'FIEBRE')
    expect(before).toEqual(['CAIDA'])
  })
})
