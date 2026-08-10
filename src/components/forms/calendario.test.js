import { describe, it, expect } from 'vitest'
import {
  SEMANAS_DEL_CICLO,
  DISCIPLINAS,
  ANOTACIONES,
  PARCIALES,
  HITOS,
  DECISION_FRECUENCIAS,
  MARCAS_POR_SEMANA_DEL_MANUAL,
  semanaDelCalendario,
  calendarioMaestro,
  proximaVisita,
} from './calendario'
import {
  SALIDAS_AUTOMATICAS,
  REGLA_INFORME_FAMILIA,
  salidasDe,
  salidasGenerables,
} from './salidas'
import { F01 } from '../../forms/f01-fisioterapia'
import { F02 } from '../../forms/f02-nutricion'
import { F03 } from '../../forms/f03-psicologia'
import { F04 } from '../../forms/f04-medico-familiar'
import { F05 } from '../../forms/f05-geriatria'

describe('§11 · the column assignment is forced, not guessed', () => {
  it('reproduces the Manual’s own bullet count for all sixteen weeks', () => {
    // This is the check that makes the calendar trustworthy. The PDF flattens
    // the table, so which discipline owns which mark is unreadable from the
    // text — but the five published cadences reproduce the per-week counts
    // exactly. If this ever fails, the assignment is no longer forced by the
    // documents and the table has to be read again.
    for (const semana of calendarioMaestro()) {
      expect(semana.visitas.length, `semana ${semana.semana}`).toBe(MARCAS_POR_SEMANA_DEL_MANUAL[semana.semana])
    }
  })

  it('uses each cuadernillo’s own cadence, not a second copy of it', () => {
    const porFormato = Object.fromEntries(DISCIPLINAS.map((d) => [d.formato, d.semanas]))
    expect(porFormato['F-01']).toEqual(F01.cadencia.semanas)
    expect(porFormato['F-02']).toEqual(F02.cadencia.semanas)
    expect(porFormato['F-03']).toEqual(F03.cadencia.semanas)
    expect(porFormato['F-04']).toEqual(F04.cadencia.semanas)
    expect(porFormato['F-05']).toEqual(F05.cadencia.semanas)
  })
})

describe('§11 · the master calendar', () => {
  it('runs sixteen weeks with the six columns of the table', () => {
    expect(SEMANAS_DEL_CICLO).toBe(16)
    expect(DISCIPLINAS.map((d) => d.clave)).toEqual([
      'GERIATRA', 'MEDICO_FAMILIAR', 'FISIO', 'PSICO', 'NUTRI',
    ])
    expect(calendarioMaestro()).toHaveLength(16)
  })

  it('carries the eight named milestones on their weeks', () => {
    expect(Object.keys(HITOS).map(Number)).toEqual([1, 2, 4, 8, 12, 14, 15, 16])
    expect(HITOS[1].es).toBe('Cuadro de Prioridades')
    expect(HITOS[8].es).toBe('Corte medio del ciclo')
    expect(HITOS[16].es).toBe('Informe a familia y reinicio')
    // Weeks with no milestone have none, rather than an invented one.
    for (const s of [3, 5, 6, 7, 9, 10, 11, 13]) expect(semanaDelCalendario(s).hito).toBeNull()
  })

  it('labels the expanded medical visit on weeks 4 and 12 only', () => {
    // F-04 says "visita ampliada cada 4 semanas" but the master calendar names
    // it twice. Neither document publishes the full list, which is why F-04
    // stopped asserting weeks 4, 8, 12 and 16.
    const semanas = Object.entries(HITOS)
      .filter(([, h]) => h.es === 'Visita médica ampliada')
      .map(([s]) => Number(s))
    expect(semanas).toEqual([4, 12])
  })

  it('opens the cycle with the VGI and the three baselines in week 2', () => {
    const s1 = semanaDelCalendario(1)
    expect(s1.visitas.find((v) => v.disciplina === 'GERIATRA').anotacion.es).toBe('VGI')
    expect(s1.hito.es).toBe('Cuadro de Prioridades')

    const s2 = semanaDelCalendario(2)
    expect(s2.visitas.filter((v) => v.anotacion?.es === 'Basal').map((v) => v.disciplina)).toEqual([
      'FISIO', 'PSICO', 'NUTRI',
    ])
    expect(s2.hito.es).toBe('Planes activos')
  })

  it('closes the disciplines in week 14 and the cycle in week 16', () => {
    expect(
      semanaDelCalendario(14).visitas.filter((v) => v.anotacion?.es === 'Final').map((v) => v.disciplina),
    ).toEqual(['FISIO', 'PSICO', 'NUTRI'])
    expect(semanaDelCalendario(16).visitas.find((v) => v.disciplina === 'GERIATRA').anotacion.es).toBe('Revisión')
  })

  it('marks the geriatrician’s week 8 as a cut, not a full visit', () => {
    // The table prints a hollow bullet there, and F-05's own header says
    // «Semanas 1 y 16 del ciclo. Corte intermedio en la semana 8.»
    const g8 = semanaDelCalendario(8).visitas.find((v) => v.disciplina === 'GERIATRA')
    expect(g8.parcial).toBe(true)
    expect(g8.anotacion.es).toBe('Corte')
    expect(PARCIALES.size).toBe(1)
    // Every other bullet in the table is a full visit.
    for (const semana of calendarioMaestro()) {
      for (const v of semana.visitas) {
        if (!(semana.semana === 8 && v.disciplina === 'GERIATRA')) expect(v.parcial, `${semana.semana}/${v.disciplina}`).toBe(false)
      }
    }
  })

  it('has the family physician in every one of the sixteen weeks', () => {
    for (const semana of calendarioMaestro()) {
      expect(semana.visitas.some((v) => v.disciplina === 'MEDICO_FAMILIAR'), `semana ${semana.semana}`).toBe(true)
    }
  })

  it('annotates only the nine cells the table annotates', () => {
    expect(Object.keys(ANOTACIONES)).toHaveLength(9)
  })

  it('rejects a week outside the cycle instead of inventing one', () => {
    expect(semanaDelCalendario(0)).toBeNull()
    expect(semanaDelCalendario(17)).toBeNull()
    expect(semanaDelCalendario(2.5)).toBeNull()
  })
})

describe('§11 · the unresolved frequency question', () => {
  it('is transcribed with its arithmetic and left unresolved', () => {
    expect(DECISION_FRECUENCIAS.numero).toBe(1)
    expect(DECISION_FRECUENCIAS.texto.es).toMatch(/16 ÷ 3 = 5\.33/)
    expect(DECISION_FRECUENCIAS.texto.es).toMatch(/16 ÷ 6 = 2\.67/)
    expect(DECISION_FRECUENCIAS.texto.es).toMatch(/rompe la comparabilidad entre residentes/)
    expect(DECISION_FRECUENCIAS.notaAdicional.es).toMatch(/monitoreo diario y reporte bimestral/)
  })

  it('keeps psychology and nutrition anchored to the cycle weeks meanwhile', () => {
    // The Manual's own recommendation, and what the cuadernillos already do.
    const psico = DISCIPLINAS.find((d) => d.clave === 'PSICO').semanas
    const nutri = DISCIPLINAS.find((d) => d.clave === 'NUTRI').semanas
    expect(psico).toEqual([2, 5, 8, 11, 14])
    expect(nutri).toEqual([2, 8, 14])
    // Neither is a pure interval: that is the drift the decision is about.
    expect(psico.every((s, i, a) => i === 0 || s - a[i - 1] === 3)).toBe(true)
    expect(nutri.every((s, i, a) => i === 0 || s - a[i - 1] === 6)).toBe(true)
  })
})

describe('§9 · the six automatic outputs', () => {
  it('carries all six with trigger, contents and recipient', () => {
    expect(SALIDAS_AUTOMATICAS.map((s) => s.clave)).toEqual([
      'NOTA_VALORACION', 'RESUMEN_VISUAL', 'CORTE_SEMANA_8',
      'CIERRE_CICLO', 'TABLERO_ESPECIALIDAD', 'TABLERO_DIRECCION',
    ])
    // Assert presence, not length: the document's own values include «CEO» and
    // «Todos», and a length threshold picks a fight with the source text.
    for (const s of SALIDAS_AUTOMATICAS) {
      expect(s.cuando.es.trim(), s.clave).toBeTruthy()
      expect(s.contiene.es.trim(), s.clave).toBeTruthy()
      expect(s.recibe.es.trim(), s.clave).toBeTruthy()
      expect(s.cuando.en.trim(), s.clave).toBeTruthy()
    }
  })

  it('groups them by the moment that produces them', () => {
    expect(salidasDe('Al firmar').map((s) => s.clave)).toEqual(['NOTA_VALORACION'])
    expect(salidasDe('Continuo').map((s) => s.clave)).toEqual(['TABLERO_ESPECIALIDAD', 'TABLERO_DIRECCION'])
    expect(salidasDe('Semana 16').map((s) => s.clave)).toEqual(['CIERRE_CICLO'])
  })

  it('can generate none of them, and gives each its own reason', () => {
    expect(salidasGenerables()).toHaveLength(0)
    // Not one blanket excuse: they are waiting on different things.
    const motivos = SALIDAS_AUTOMATICAS.map((s) => s.bloqueadoPor.es)
    expect(new Set(motivos).size).toBe(SALIDAS_AUTOMATICAS.length)
    expect(SALIDAS_AUTOMATICAS.find((s) => s.clave === 'TABLERO_DIRECCION').bloqueadoPor.es).toMatch(
      /decisión pendiente 5/,
    )
    expect(SALIDAS_AUTOMATICAS.find((s) => s.clave === 'RESUMEN_VISUAL').bloqueadoPor.es).toMatch(/nunca publica/)
  })

  it('keeps the family-report writing rule, which is why GER-VOZ-01 exists', () => {
    expect(REGLA_INFORME_FAMILIA.es).toMatch(/abrir con la voz del residente, no con un puntaje/)
    expect(REGLA_INFORME_FAMILIA.es).toMatch(/no se afirma mejora sin cambio relevante/)
    // F-05 states the same obligation on the field itself.
    const voz = F05.bloques.find((b) => b.clave === 'PRIORIDADES').voz
    expect(voz.id).toBe('GER-VOZ-01')
    expect(voz.ayuda.es).toMatch(/informe a la familia/)
  })
})

describe('«Fecha de la próxima visita programada», autocalculada', () => {
  // Todo lo necesario está publicado: §11 fija las semanas de cada disciplina y
  // el ciclo del residente da la fecha de inicio. El reactivo de cierre de los
  // cinco cuadernillos lo pide «autocalculada por el sistema».
  const ciclo = { startDate: '2026-06-01', lengthWeeks: 16 } // lunes
  const el = (iso) => Date.parse(`${iso}T12:00:00Z`)

  it('usa la misma fórmula de semana que el servidor', () => {
    // floor(días / 7) + 1 — el día 0 es semana 1, el día 7 es semana 2.
    expect(proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: el('2026-06-01') }).semanaActual).toBe(1)
    expect(proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: el('2026-06-07') }).semanaActual).toBe(1)
    expect(proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: el('2026-06-08') }).semanaActual).toBe(2)
  })

  it('da la siguiente semana publicada de cada formato, con su fecha', () => {
    // F-01 se aplica en las semanas 2, 6, 10 y 14.
    const r = proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: el('2026-06-01') })
    expect(r.estado).toBe('PROGRAMADA')
    expect(r.semana).toBe(2)
    expect(r.fecha).toBe('2026-06-08') // inicio + 7 días
    expect(r.anotacion.es).toBe('Basal')
  })

  it('salta a la siguiente aunque la de esta semana ya esté en curso', () => {
    // En la semana 2 la visita de fisio es HOY; la «próxima programada» es la 6.
    const r = proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: el('2026-06-10') })
    expect(r.semanaActual).toBe(2)
    expect(r.semana).toBe(6)
    expect(r.fecha).toBe('2026-07-06')
  })

  it('respeta las semanas publicadas de cada disciplina, no un intervalo fijo', () => {
    const semana = (f, iso) => proximaVisita({ formato: f, cycle: ciclo, ahora: el(iso) }).semana
    expect(semana('F-03', '2026-06-01')).toBe(2) // psico: 2, 5, 8, 11, 14
    expect(semana('F-03', '2026-06-15')).toBe(5)
    expect(semana('F-02', '2026-06-15')).toBe(8) // nutri: 2, 8, 14
    expect(semana('F-05', '2026-06-01')).toBe(8) // geriatra: 1, 8, 16
    expect(semana('F-04', '2026-06-15')).toBe(4) // méd. fam.: todas
  })

  it('marca el corte de la semana 8 como parcial, según la tabla', () => {
    const r = proximaVisita({ formato: 'F-05', cycle: ciclo, ahora: el('2026-06-01') })
    expect(r.parcial).toBe(true)
    expect(r.anotacion.es).toBe('Corte')
  })

  it('dice que no hay más visitas en este ciclo, en vez de inventar una fecha', () => {
    const r = proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: el('2026-09-14') })
    expect(r.estado).toBe('FUERA_DEL_CICLO')
    expect(r.ultima).toBe(14)
    expect(r.fecha).toBeUndefined()
  })

  it('sin ciclo activo no hay calendario que consultar', () => {
    expect(proximaVisita({ formato: 'F-01', cycle: null, ahora: el('2026-06-01') }).estado).toBe('SIN_CICLO')
    expect(proximaVisita({ formato: 'F-01', cycle: ciclo, ahora: null }).estado).toBe('SIN_CICLO')
    expect(proximaVisita({ formato: 'F-06', cycle: ciclo, ahora: el('2026-06-01') }).estado).toBe('SIN_DISCIPLINA')
  })
})
