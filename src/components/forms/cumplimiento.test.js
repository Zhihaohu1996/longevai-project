import { describe, it, expect } from 'vitest'
import {
  ESTADOS_VALORACION,
  REGLA_CUMPLIDA,
  VENTANA_SUGERIDA,
  DIAS_HABILES_NUESTRO,
  CALENDARIO_ALERTAS,
  SLA_HORAS,
  BLOQUEOS_DUROS,
  JUSTIFICACIONES,
  KPIS,
  sumarDiasHabiles,
  ventanaDe,
  momentoDelCalendario,
  justificacionValida,
  estadoDeValoracion,
  estadoInfo,
} from './cumplimiento'

// A Wednesday, so the working-day maths crosses a weekend in both directions.
const MIERCOLES = new Date(2026, 7, 5)
const d = (y, m, day) => new Date(y, m, day)

describe('7.1 · the seven states', () => {
  it('carries all seven, in the table’s order, each with its meaning and audience', () => {
    expect(ESTADOS_VALORACION.map((e) => e.clave)).toEqual([
      'PROGRAMADA', 'EN_VENTANA', 'EN_BORRADOR', 'CUMPLIDA', 'VENCIDA', 'JUSTIFICADA', 'REPROGRAMADA',
    ])
    for (const e of ESTADOS_VALORACION) {
      expect(e.significa.es.length, e.clave).toBeGreaterThan(20)
      expect(e.ve.es.trim(), e.clave).toBeTruthy() // «Todos» is a legitimate audience
    }
    expect(estadoInfo('VENCIDA').ve.es).toBe('Gerontología y Dirección Médica')
    expect(estadoInfo('JUSTIFICADA').ve.es).toMatch(/con el motivo visible/)
  })
})

describe('the rule the Manual boxes', () => {
  it('states that occurrence is not completion', () => {
    expect(REGLA_CUMPLIDA.es).toMatch(/NO se marca como cumplida por haber ocurrido/)
    expect(REGLA_CUMPLIDA.es).toMatch(/medirá asistencia y no calidad/)
  })

  it('does not let a visit that merely happened count as complete', () => {
    // The whole point: a visit that occurred, with the resident seen and the
    // capture begun, is still only a draft until it is signed and complete.
    expect(estadoDeValoracion({ capturaIniciada: true })).toBe('EN_BORRADOR')
    expect(estadoDeValoracion({ capturaIniciada: true, camposCompletos: true })).toBe('EN_BORRADOR')
    expect(estadoDeValoracion({ capturaIniciada: true, firmada: true, camposCompletos: true })).toBe('EN_BORRADOR')
  })

  it('reaches Cumplida only with signature, complete fields and a linked plan', () => {
    // §7.3 bloqueo duro 3 adds the link to a Cuadro de Prioridades problem.
    expect(estadoDeValoracion({ firmada: true, camposCompletos: true, planVinculado: true })).toBe('CUMPLIDA')
    expect(estadoDeValoracion({ firmada: true, camposCompletos: true, planVinculado: false })).toBe('PROGRAMADA')
  })
})

describe('7.2 · the window', () => {
  it('is three working days either side, and is a suggestion pending decision 6', () => {
    expect(VENTANA_SUGERIDA.habilesAntes).toBe(3)
    expect(VENTANA_SUGERIDA.habilesDespues).toBe(3)
    expect(VENTANA_SUGERIDA.configurablePorEspecialidad).toBe(true)
    expect(VENTANA_SUGERIDA.decisionPendiente.numero).toBe(6)
  })

  it('counts working days, skipping weekends', () => {
    // Wednesday 5 Aug 2026 + 3 working days = Monday 10 Aug (Sat/Sun skipped).
    expect(sumarDiasHabiles(MIERCOLES, 3)).toEqual(d(2026, 7, 10))
    // …and back 3 = Friday 31 Jul.
    expect(sumarDiasHabiles(MIERCOLES, -3)).toEqual(d(2026, 6, 31))
    expect(sumarDiasHabiles(MIERCOLES, 0)).toEqual(MIERCOLES)
  })

  it('never lands the window on a weekend', () => {
    for (let dia = 1; dia <= 28; dia++) {
      const v = ventanaDe(d(2026, 7, dia))
      expect([1, 2, 3, 4, 5], `desde ${dia}`).toContain(v.desde.getDay())
      expect([1, 2, 3, 4, 5], `hasta ${dia}`).toContain(v.hasta.getDay())
    }
  })

  it('declares the working-day definition as ours, because no document gives one', () => {
    expect(DIAS_HABILES_NUESTRO.regla.es).toBe('lunes a viernes')
    expect(DIAS_HABILES_NUESTRO.nota.es).toMatch(/Ningún documento define qué es un día hábil/)
    expect(DIAS_HABILES_NUESTRO.decide.es).toBeTruthy()
  })
})

describe('7.2 · the escalation calendar', () => {
  it('carries the six published steps with their recipients', () => {
    expect(CALENDARIO_ALERTAS.map((c) => c.dias)).toEqual([-7, -3, 0, 1, 3, 7])
    expect(CALENDARIO_ALERTAS.map((c) => c.aQuien.es)).toEqual([
      'Especialista', 'Especialista', 'Especialista y equipo', 'Gerontología', 'Dirección Médica', 'CEO',
    ])
    expect(CALENDARIO_ALERTAS.find((c) => c.dias === 1).accion.es).toMatch(/Cambia a Vencida/)
    expect(CALENDARIO_ALERTAS.find((c) => c.dias === 7).accion.es).toMatch(/desviación del programa/)
  })

  it('reuses the 72-hour SLA the architecture already defines', () => {
    expect(SLA_HORAS).toBe(72)
  })

  it('reports the last step reached, and nothing before D−7', () => {
    const objetivo = d(2026, 7, 12)
    expect(momentoDelCalendario(d(2026, 7, 1), objetivo)).toBeNull()
    expect(momentoDelCalendario(d(2026, 7, 5), objetivo).clave).toBe('D_MENOS_7')
    expect(momentoDelCalendario(d(2026, 7, 9), objetivo).clave).toBe('D_MENOS_3')
    expect(momentoDelCalendario(d(2026, 7, 12), objetivo).clave).toBe('D_0')
    expect(momentoDelCalendario(d(2026, 7, 13), objetivo).clave).toBe('D_MAS_1')
    expect(momentoDelCalendario(d(2026, 7, 15), objetivo).clave).toBe('D_MAS_3')
    expect(momentoDelCalendario(d(2026, 7, 30), objetivo).clave).toBe('D_MAS_7')
  })
})

describe('7.3 · the four hard blocks and the closed catalog', () => {
  it('carries all four blocks', () => {
    expect(BLOQUEOS_DUROS.map((b) => b.clave)).toEqual([
      'SEMANA_2_SIN_VGI', 'CIERRE_SEMANA_16', 'FIRMA_CAMPOS_Y_PROBLEMA', 'JUSTIFICACION_CATALOGO',
    ])
    expect(BLOQUEOS_DUROS[0].texto.es).toMatch(/semana 2 de un ciclo no se abre/)
  })

  it('accepts a justification only from the five published causes', () => {
    expect(JUSTIFICACIONES.map((j) => j.label.es)).toEqual([
      'Residente hospitalizado',
      'Residente egresado',
      'Rechazo documentado del residente',
      'Incapacidad del profesional',
      'Contingencia institucional',
    ])
    expect(justificacionValida('HOSPITALIZADO')).toBe(true)
    expect(justificacionValida('VACACIONES')).toBe(false)
    expect(justificacionValida(null)).toBe(false)
  })

  it('ignores a justification that is not in the catalog, rather than honouring it', () => {
    // An invented cause must not make an overdue assessment look justified.
    const vencidaHoy = { hoy: d(2026, 7, 30), fechaObjetivo: d(2026, 7, 5) }
    expect(estadoDeValoracion({ ...vencidaHoy, justificacion: 'VACACIONES' })).toBe('VENCIDA')
    expect(estadoDeValoracion({ ...vencidaHoy, justificacion: 'CONTINGENCIA' })).toBe('JUSTIFICADA')
  })
})

describe('7.4 · the seven indicators', () => {
  it('carries all seven with their published targets and frequencies', () => {
    expect(KPIS).toHaveLength(7)
    expect(KPIS.map((k) => k.meta.es)).toEqual([
      '95 % o más', '100 %', '2 días o menos', '100 %', '100 %', '95 % o más', '98 % o más',
    ])
    expect(KPIS.map((k) => k.frecuencia.es)).toEqual([
      'Mensual', 'Por ciclo', 'Mensual', 'Mensual', 'Mensual', 'Mensual', 'Semanal',
    ])
  })

  it('reports none of them as measurable, rather than reporting a zero', () => {
    // A zero reads as a failing score. None of the seven can be counted while
    // assessments are not persisted.
    expect(KPIS.every((k) => k.medible === false)).toBe(true)
  })
})

describe('the state machine over a cycle', () => {
  const objetivo = d(2026, 7, 12) // Wednesday
  // Window: 3 working days either side → Fri 7 Aug to Mon 17 Aug.

  it('is Programada before the window opens', () => {
    expect(estadoDeValoracion({ hoy: d(2026, 7, 3), fechaObjetivo: objetivo })).toBe('PROGRAMADA')
  })

  it('is En ventana from the first allowed day', () => {
    expect(ventanaDe(objetivo).desde).toEqual(d(2026, 7, 7))
    expect(estadoDeValoracion({ hoy: d(2026, 7, 7), fechaObjetivo: objetivo })).toBe('EN_VENTANA')
    expect(estadoDeValoracion({ hoy: d(2026, 7, 17), fechaObjetivo: objetivo })).toBe('EN_VENTANA')
  })

  it('is Vencida the day after the window closes', () => {
    expect(ventanaDe(objetivo).hasta).toEqual(d(2026, 7, 17))
    expect(estadoDeValoracion({ hoy: d(2026, 7, 18), fechaObjetivo: objetivo })).toBe('VENCIDA')
  })

  it('a started capture is a draft even after the window closes', () => {
    // «Se empezó a capturar pero faltan campos obligatorios» does not stop the
    // window from expiring, so Vencida wins — an unfinished draft past its
    // window is exactly what Gerontology needs to see.
    expect(estadoDeValoracion({ capturaIniciada: true, hoy: d(2026, 7, 18), fechaObjetivo: objetivo })).toBe('VENCIDA')
    expect(estadoDeValoracion({ capturaIniciada: true, hoy: d(2026, 7, 10), fechaObjetivo: objetivo })).toBe('EN_BORRADOR')
  })

  it('stays Cumplida once signed, whatever the calendar says afterwards', () => {
    const firmada = { firmada: true, camposCompletos: true, planVinculado: true }
    expect(estadoDeValoracion({ ...firmada, hoy: d(2026, 8, 30), fechaObjetivo: objetivo })).toBe('CUMPLIDA')
  })
})
