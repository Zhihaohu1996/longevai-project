import { describe, it, expect, beforeEach } from 'vitest'
import {
  listDrafts,
  discardDraft,
  contarRespuestas,
  instanciaActual,
  leerBorrador,
  guardarBorrador,
} from './formDrafts'
import { F01 } from '../forms/f01-fisioterapia'
import { F06 } from '../forms/f06-enfermeria'

/**
 * The rule under test is a promise to the person capturing: «el formato queda
 * en estado "borrador" y aparece en su bandeja como pendiente, no se pierde».
 * A draft that never appears, or an empty one that appears as pending, both
 * break it — in opposite directions.
 */

/**
 * These tests run in node, and the suite has no DOM environment — adding jsdom
 * for one storage module is a heavy dependency for a tiny contract. The stub
 * below implements exactly the surface the module uses, insertion-ordered like
 * the real thing. The browser's own behaviour is covered on a real machine by
 * the Playwright verification, not asserted here.
 */
class LocalStorageStub {
  constructor() {
    this.map = new Map()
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
    this.map.set(k, String(v))
  }
  removeItem(k) {
    this.map.delete(k)
  }
  clear() {
    this.map.clear()
  }
}
globalThis.localStorage = new LocalStorageStub()

const PREFIX = 'longevai.m3.draft.'
const escribir = (formClave, residenteId, responses, savedAt, instancia = null) =>
  localStorage.setItem(
    instancia
      ? `${PREFIX}${formClave}.${residenteId}.${instancia.fecha}.${instancia.turno}`
      : `${PREFIX}${formClave}.${residenteId}`,
    JSON.stringify({ formClave, residenteId, responses, savedAt, instancia }),
  )

beforeEach(() => localStorage.clear())

describe('counting what has actually been answered', () => {
  it('ignores the shapes an untouched control leaves behind', () => {
    expect(contarRespuestas({})).toBe(0)
    expect(contarRespuestas({ a: null, b: '', c: [], d: {} })).toBe(0)
    // 0 is an answer — SPPB scores it, and a pain scale reads it as "no pain".
    expect(contarRespuestas({ a: 0 })).toBe(1)
    expect(contarRespuestas({ a: ['X'], b: 'texto', c: { series: 3 } })).toBe(3)
    expect(contarRespuestas({ a: { series: '', dias: [] } })).toBe(0)
    // An empty array nested inside a composite answer is still nothing: an
    // untouched FIS-PLAN-03 exercise is exactly this shape.
    expect(contarRespuestas({ a: { series: '', dias: [[], ''] } })).toBe(0)
    expect(contarRespuestas({ a: { series: '', dias: ['L'] } })).toBe(1)
    // 0 and false are answers, however deep they sit.
    expect(contarRespuestas({ a: { valor: 0 } })).toBe(1)
    expect(contarRespuestas({ a: [0] })).toBe(1)
  })
})

describe('the specialist’s bandeja', () => {
  it('lists drafts newest first', () => {
    escribir('F-01', 'r1', { q: 1 }, '2026-08-05T10:00:00.000Z')
    escribir('F-01', 'r2', { q: 2 }, '2026-08-05T12:00:00.000Z')
    expect(listDrafts().map((d) => d.residenteId)).toEqual(['r2', 'r1'])
  })

  it('keeps every format’s drafts apart, so each specialist sees their own', () => {
    escribir('F-01', 'r1', { q: 1 }, '2026-08-05T10:00:00.000Z')
    escribir('F-02', 'r1', { q: 1 }, '2026-08-05T11:00:00.000Z')
    expect(listDrafts().filter((d) => d.formClave === 'F-01')).toHaveLength(1)
  })

  it('does not report an untouched format as pending capture', () => {
    // EN_BORRADOR means «se empezó a capturar». An answerless entry written by
    // an older build would otherwise sit in the inbox claiming work was begun.
    escribir('F-01', 'r1', {}, '2026-08-05T10:00:00.000Z')
    escribir('F-01', 'r2', { q: 'algo' }, '2026-08-05T09:00:00.000Z')
    expect(listDrafts().map((d) => d.residenteId)).toEqual(['r2'])
  })

  it('survives a corrupt entry instead of taking the inbox down', () => {
    localStorage.setItem(`${PREFIX}F-01.roto`, '{not json')
    escribir('F-01', 'r1', { q: 1 }, '2026-08-05T10:00:00.000Z')
    expect(listDrafts()).toHaveLength(1)
  })

  it('ignores keys that are not ours', () => {
    localStorage.setItem('otra.cosa', JSON.stringify({ responses: { q: 1 } }))
    expect(listDrafts()).toHaveLength(0)
  })

  it('discards the one asked for and leaves the rest', () => {
    escribir('F-01', 'r1', { q: 1 }, '2026-08-05T10:00:00.000Z')
    escribir('F-01', 'r2', { q: 1 }, '2026-08-05T11:00:00.000Z')
    discardDraft('F-01', 'r1')
    expect(listDrafts().map((d) => d.residenteId)).toEqual(['r2'])
  })
})

describe('one capture per shift — F-06’s published cadence', () => {
  const MANANA = new Date(2026, 7, 6, 8, 0).getTime()
  const TARDE = new Date(2026, 7, 6, 15, 0).getTime()
  const NOCHE = new Date(2026, 7, 6, 23, 0).getTime()

  it('instances F-06 by shift and leaves the other formats alone', () => {
    // «Cada turno, todos los días del ciclo» is F-06’s cadence, not F-01’s.
    // Keying F-01 by shift would make a specialist’s half-finished
    // assessment vanish at 14:00.
    expect(instanciaActual(F06, MANANA)).toEqual({ fecha: '2026-08-06', turno: 'MATUTINO' })
    expect(instanciaActual(F06, TARDE)).toEqual({ fecha: '2026-08-06', turno: 'VESPERTINO' })
    expect(instanciaActual(F01, MANANA)).toBeNull()
  })

  it('keeps each shift’s draft of the same resident separate', () => {
    // The defect: the evening nurse opened the morning nurse’s draft and saved
    // over it, so «Líquidos totales del turno» mixed two shifts into one number.
    const r = 'r1'
    escribir('F-06', r, { 'ENF-DIA-02': 800 }, '2026-08-06T08:30:00.000Z', instanciaActual(F06, MANANA))
    escribir('F-06', r, { 'ENF-DIA-02': 500 }, '2026-08-06T15:30:00.000Z', instanciaActual(F06, TARDE))
    escribir('F-06', r, { 'ENF-DIA-02': 200 }, '2026-08-06T23:30:00.000Z', instanciaActual(F06, NOCHE))

    const todos = listDrafts().filter((d) => d.formClave === 'F-06')
    expect(todos).toHaveLength(3)
    expect(todos.map((d) => d.instancia.turno)).toEqual(['NOCTURNO', 'VESPERTINO', 'MATUTINO'])
    // Each keeps its own number rather than the last writer’s.
    expect(todos.map((d) => d.responses['ENF-DIA-02']).sort()).toEqual([200, 500, 800])
  })

  it('discards one shift without touching the others', () => {
    const r = 'r1'
    escribir('F-06', r, { q: 1 }, '2026-08-06T08:30:00.000Z', instanciaActual(F06, MANANA))
    escribir('F-06', r, { q: 2 }, '2026-08-06T15:30:00.000Z', instanciaActual(F06, TARDE))
    discardDraft('F-06', r, instanciaActual(F06, MANANA))
    const quedan = listDrafts().filter((d) => d.formClave === 'F-06')
    expect(quedan).toHaveLength(1)
    expect(quedan[0].instancia.turno).toBe('VESPERTINO')
  })

  it('still keys the specialist formats by resident alone', () => {
    escribir('F-01', 'r1', { q: 1 }, '2026-08-06T08:00:00.000Z')
    escribir('F-01', 'r1', { q: 2 }, '2026-08-06T16:00:00.000Z')
    // Same key, so the second write replaces the first — which is right for a
    // per-visit format: it is one assessment, continued.
    expect(listDrafts().filter((d) => d.formClave === 'F-01')).toHaveLength(1)
  })
})

describe('the REAL write path — the store functions the hook drives', () => {
  // Every test above writes with its own `escribir` helper, so the module's own
  // persist/read/discard code had no coverage. These drive it directly; the
  // hook is a thin shell over exactly these calls.
  it('persists and reads back through the module’s own key', () => {
    const iso = guardarBorrador('F-01', 'r1', { 'FIS-SPPB-01': 1 })
    expect(iso).toBeTruthy()
    expect(leerBorrador('F-01', 'r1').responses).toEqual({ 'FIS-SPPB-01': 1 })
    expect(listDrafts().filter((d) => d.formClave === 'F-01')).toHaveLength(1)
  })

  it('refuses to write an answerless draft, and clears one that becomes empty', () => {
    expect(guardarBorrador('F-01', 'r1', {})).toBeNull()
    expect(listDrafts()).toEqual([])

    guardarBorrador('F-01', 'r1', { q: 1 })
    expect(listDrafts()).toHaveLength(1)
    // Erasing the last answer removes the pending entry rather than leaving a
    // false «pendiente» in the bandeja.
    expect(guardarBorrador('F-01', 'r1', { q: null })).toBeNull()
    expect(listDrafts()).toEqual([])
  })

  it('never lets one resident’s answers reach another’s record', () => {
    // The key is what keeps them apart; this is the storage half of the bug the
    // hook's state-reset fixes on screen.
    guardarBorrador('F-01', 'r1', { 'FIS-SPPB-01': 1 })
    guardarBorrador('F-01', 'r2', { 'FIS-SPPB-02': 0 })
    expect(leerBorrador('F-01', 'r1').responses).toEqual({ 'FIS-SPPB-01': 1 })
    expect(leerBorrador('F-01', 'r2').responses).toEqual({ 'FIS-SPPB-02': 0 })
    expect(leerBorrador('F-01', 'r3')).toBeNull()
  })

  it('keeps each F-06 shift in its own record and discards one at a time', () => {
    const manana = { fecha: '2026-08-06', turno: 'MATUTINO' }
    const tarde = { fecha: '2026-08-06', turno: 'VESPERTINO' }
    guardarBorrador('F-06', 'r1', { 'ENF-DIA-02': 'MAS_900' }, manana)
    guardarBorrador('F-06', 'r1', { 'ENF-DIA-02': 'MENOS_300' }, tarde)
    expect(leerBorrador('F-06', 'r1', manana).responses['ENF-DIA-02']).toBe('MAS_900')
    expect(leerBorrador('F-06', 'r1', tarde).responses['ENF-DIA-02']).toBe('MENOS_300')

    discardDraft('F-06', 'r1', manana)
    expect(leerBorrador('F-06', 'r1', manana)).toBeNull()
    expect(leerBorrador('F-06', 'r1', tarde).responses['ENF-DIA-02']).toBe('MENOS_300')
  })

  it('stamps the instance into the record so the bandeja never parses keys', () => {
    const i = instanciaActual({ instancia: 'TURNO' }, new Date(2026, 7, 6, 15, 0).getTime())
    guardarBorrador('F-06', 'r1', { q: 1 }, i)
    expect(leerBorrador('F-06', 'r1', i).instancia).toEqual({ fecha: '2026-08-06', turno: 'VESPERTINO' })
  })
})
