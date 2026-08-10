import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { listTarjetas, generarDesdePlan, marcarTarjeta } from './tarjetas'
import { clavePlan03 } from '../components/forms/planes'
import { F01 } from '../forms/f01-fisioterapia'

/**
 * The card store's REAL write path.
 *
 * Until now every card test drove `generarTarjetas` (the pure planner) and
 * hand-appended marks with a replica of the store's own append. That tested the
 * replica: the parts that actually failed in production — a wrong field name, a
 * silently dropped write — lived in this module and had no coverage at all.
 */

const PLAN = F01.bloques.find((b) => b.clave === 'PLAN')
const PLAN02 = PLAN.reactivos.find((r) => r.id === 'FIS-PLAN-02')
const PLAN04 = PLAN.reactivos.find((r) => r.id === 'FIS-PLAN-04')

const ejercicio = (over = {}) => ({
  series: 3,
  repeticiones: 8,
  dias: ['L', 'X', 'V'],
  turno: 'MATUTINO',
  progresion: 'subir una serie cuando salga fácil',
  senalDetener: 'dolor mayor a 5/10',
  ...over,
})

const respuestas = {
  'FIS-PLAN-02': ['SENTARSE_PARARSE', 'MARCHA_PASILLO'],
  'FIS-PLAN-04': ['MAREO'],
  [clavePlan03('SENTARSE_PARARSE')]: ejercicio(),
  [clavePlan03('MARCHA_PASILLO')]: ejercicio({ series: 2, repeticiones: 10 }),
}

const opciones = { opciones: PLAN02.opciones, opcionesAlarma: PLAN04.opciones, especialista: 'Dra. Ruiz' }

/** Faithful to the browser contract the module uses, insertion-ordered. */
class LocalStorageStub {
  constructor() {
    this.map = new Map()
    this.lleno = false
  }
  get length() {
    return this.map.size
  }
  key(i) {
    return [...this.map.keys()][i] ?? null
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null
  }
  setItem(k, v) {
    // Quota failures are the case the store's `write` returns false for, and
    // the case nobody was reading until a nurse's mark vanished.
    if (this.lleno) throw new DOMException('QuotaExceededError')
    this.map.set(k, String(v))
  }
  removeItem(k) {
    this.map.delete(k)
  }
  clear() {
    this.map.clear()
  }
}

const almacen = new LocalStorageStub()
globalThis.localStorage = almacen
// `subscribe` attaches a storage listener; the module only reaches for it there.
globalThis.window = globalThis.window ?? { addEventListener() {}, removeEventListener() {} }

beforeEach(() => {
  almacen.clear()
  almacen.lleno = false
})
afterEach(() => {
  almacen.lleno = false
})

describe('generating cards through the store', () => {
  it('writes the resident’s cards and reads them back', () => {
    const r = generarDesdePlan('r1', respuestas, opciones)
    expect(r.guardado).toBe(true)
    expect(r.tarjetas).toHaveLength(2)

    const leidas = listTarjetas('r1')
    expect(leidas.map((t) => t.titulo.es)).toEqual([
      'Sentarse-pararse, 3 series de 8',
      'Marcha en pasillo, 2 series de 10',
    ])
    // The store stamps the clock, so the cards carry a real date and no card
    // arrives pre-marked.
    expect(leidas.every((t) => t.marcas.length === 0)).toBe(true)
    expect(leidas[0].indicadoPor.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(leidas[0].indicadoPor.especialista).toBe('Dra. Ruiz')
  })

  it('keeps each resident’s cards apart', () => {
    generarDesdePlan('r1', respuestas, opciones)
    generarDesdePlan('r2', { ...respuestas, 'FIS-PLAN-02': ['SENTARSE_PARARSE'] }, opciones)
    expect(listTarjetas('r1')).toHaveLength(2)
    expect(listTarjetas('r2')).toHaveLength(1)
  })

  it('reports a failed write instead of pretending the plan was stored', () => {
    almacen.lleno = true
    const r = generarDesdePlan('r1', respuestas, opciones)
    expect(r.guardado).toBe(false)
    expect(listTarjetas('r1')).toEqual([])
  })

  it('survives a corrupt entry rather than taking the shift board down', () => {
    localStorage.setItem('longevai.m3.tarjetas.r1', '{no json')
    expect(listTarjetas('r1')).toEqual([])
  })
})

describe('marking a card through the store', () => {
  it('appends the mark with its shift and reports success', () => {
    const { tarjetas } = generarDesdePlan('r1', respuestas, opciones)
    expect(marcarTarjeta('r1', tarjetas[0].id, 'HECHO')).toBe(true)

    const [primera] = listTarjetas('r1')
    expect(primera.marcas).toHaveLength(1)
    expect(primera.marcas[0].estado).toBe('HECHO')
    expect(['MATUTINO', 'VESPERTINO', 'NOCTURNO']).toContain(primera.marcas[0].turno)
    expect(typeof primera.marcas[0].en).toBe('number')
  })

  it('accumulates marks and carries the closed-catalog reason', () => {
    const { tarjetas } = generarDesdePlan('r1', respuestas, opciones)
    marcarTarjeta('r1', tarjetas[0].id, 'HECHO')
    marcarTarjeta('r1', tarjetas[0].id, 'NO_HECHO', 'DOLOR')
    const [primera, segunda] = listTarjetas('r1')
    expect(primera.marcas.map((m) => m.estado)).toEqual(['HECHO', 'NO_HECHO'])
    expect(primera.marcas[1].motivo).toBe('DOLOR')
    // Marking one card must not touch its neighbour.
    expect(segunda.marcas).toEqual([])
  })

  it('returns false when the device cannot store the mark', () => {
    // The mark IS the adherence record. A silent loss here is the store's worst
    // outcome, and the screen now shows this failure instead of doing nothing.
    const { tarjetas } = generarDesdePlan('r1', respuestas, opciones)
    almacen.lleno = true
    expect(marcarTarjeta('r1', tarjetas[0].id, 'HECHO')).toBe(false)
    almacen.lleno = false
    expect(listTarjetas('r1')[0].marcas).toEqual([])
  })

  it('ignores a mark aimed at a card that is not there', () => {
    generarDesdePlan('r1', respuestas, opciones)
    expect(marcarTarjeta('r1', 'no-existe', 'HECHO')).toBe(true)
    expect(listTarjetas('r1').every((t) => t.marcas.length === 0)).toBe(true)
  })
})
