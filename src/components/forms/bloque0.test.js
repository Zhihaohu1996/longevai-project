import { describe, it, expect } from 'vitest'
import {
  SEDE,
  TIPOS_DE_VISITA,
  TENSION_TIPO_VISITA,
  CAMPOS_IDENTIFICACION,
  resolverIdentificacion,
  fechaHoraLocal,
} from './bloque0'
import { F01 } from '../../forms/f01-fisioterapia'
import { F02 } from '../../forms/f02-nutricion'
import { F03 } from '../../forms/f03-psicologia'
import { F04 } from '../../forms/f04-medico-familiar'
import { F05 } from '../../forms/f05-geriatria'
import { F06 } from '../../forms/f06-enfermeria'

const bloque0 = (form) => form.bloques.find((b) => b.clave === 'IDENTIFICACION')

const residente = { id: 'r1', name: 'Miguel Santos', room: '204' }
const cycle = { cycleNumber: 3, currentWeek: 12 }
const usuario = { fullName: 'Dr. Patricia Ruiz', email: 'fisio@longevai.test', role: 'PHYSIOTHERAPIST' }

describe('the published eight-field table', () => {
  it('is identical in the five forms that have a Bloque 0', () => {
    const esperado = ['residente', 'expediente', 'cicloSemana', 'fechaHora', 'profesional', 'cedula', 'sede', 'tipoVisita']
    for (const form of [F01, F02, F03, F04, F05]) {
      expect(bloque0(form).campos.map((c) => c.clave), form.clave).toEqual(esperado)
    }
  })

  it('is absent from F-06, which publishes no Bloque 0', () => {
    expect(bloque0(F06)).toBeUndefined()
  })

  it('classifies every one of the eight fields', () => {
    for (const c of bloque0(F01).campos) {
      expect(CAMPOS_IDENTIFICACION[c.clave], c.clave).toBeDefined()
    }
    expect(Object.keys(CAMPOS_IDENTIFICACION)).toHaveLength(8)
  })
})

describe('what the platform can fill', () => {
  it('fills the four fields it really holds', () => {
    const v = resolverIdentificacion({ residente, cycle, usuario, ahora: 1_700_000_000_000 })
    expect(v.residente).toBe('Miguel Santos')
    expect(v.cicloSemana).toBe('3 / 12')
    expect(v.profesional).toBe('Dr. Patricia Ruiz')
    expect(v.fechaHora).toBe(1_700_000_000_000)
  })

  it('reads the professional from fullName, the field the session actually has', () => {
    // The session object is { id, email, fullName, role, language }. Reading
    // `name` silently yielded undefined and the nursing card carried a fallback
    // instead of who ordered the task.
    expect(resolverIdentificacion({ usuario: { fullName: 'Dra. Elena' } }).profesional).toBe('Dra. Elena')
    expect(resolverIdentificacion({ usuario: { name: 'Dra. Elena' } }).profesional).toBeNull()
  })

  it('prints the sede the booklet itself prints', () => {
    expect(SEDE).toBe('Amatista Life')
    expect(CAMPOS_IDENTIFICACION.sede).toEqual({ origen: 'PUBLICADO', valor: 'Amatista Life' })
  })

  it('returns null rather than a guess when there is no resident or no cycle', () => {
    const v = resolverIdentificacion({})
    expect(v.residente).toBeNull()
    expect(v.cicloSemana).toBeNull()
    expect(v.profesional).toBeNull()
    // A cycle without a current week is not half a value.
    expect(resolverIdentificacion({ cycle: { cycleNumber: 3 } }).cicloSemana).toBeNull()
  })
})

describe('the two fields the data model does not have', () => {
  it('declares expediente with why it matters, not as an oversight', () => {
    expect(resolverIdentificacion({ residente, cycle, usuario, ahora: 1 }).expediente).toBeNull()
    expect(CAMPOS_IDENTIFICACION.expediente.origen).toBe('SIN_MODELAR')
    // Manual §2.2 finding 15 asks for it as the single cross-form identifier.
    expect(CAMPOS_IDENTIFICACION.expediente.falta.es).toMatch(/hallazgo 15/)
  })

  it('declares the professional licence with the norm that requires it', () => {
    expect(CAMPOS_IDENTIFICACION.cedula.origen).toBe('SIN_MODELAR')
    expect(CAMPOS_IDENTIFICACION.cedula.falta.es).toMatch(/NOM-004-SSA3-2012/)
  })
})

describe('the contradiction the documents leave open', () => {
  it('carries the four published visit types', () => {
    expect(TIPOS_DE_VISITA.map((t) => t.label.es)).toEqual(['Basal', 'Seguimiento', 'Cierre', 'Urgente'])
  })

  it('leaves the field capturable and names who must resolve it', () => {
    // The block says «autollenado por el sistema» and «solo lectura», yet the
    // table prints four checkboxes and no document gives a derivation rule.
    expect(CAMPOS_IDENTIFICACION.tipoVisita.origen).toBe('CAPTURA')
    expect(resolverIdentificacion({ residente, cycle, usuario, ahora: 1 }).tipoVisita).toBeNull()
    expect(TENSION_TIPO_VISITA.decide.es).toBe('Dirección Clínica')
    expect(TENSION_TIPO_VISITA.nota.es).toMatch(/ningún documento dice cómo lo derivaría/)
  })
})

describe('the date the system stamps', () => {
  it('renders in local time, never UTC', () => {
    // Manual §2.2 finding 2: «las fechas las pone el sistema, no se escriben».
    // A UTC render flips to tomorrow every evening west of Greenwich — the same
    // slip that put 2026-08-06 on a card generated on the 5th.
    const nocheLocal = new Date(2026, 7, 5, 22, 30)
    const texto = fechaHoraLocal(nocheLocal.getTime(), 'es')
    expect(texto).toMatch(/05/)
    expect(texto).not.toMatch(/06/)
  })

  it('returns nothing for a missing timestamp', () => {
    expect(fechaHoraLocal(null)).toBeNull()
  })
})
