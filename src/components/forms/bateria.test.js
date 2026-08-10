import { describe, it, expect } from 'vitest'
import {
  estadoDominio,
  estadoBateria,
  estadoVgi,
  camposFaltantes,
  evidenciaDesdePuntaje,
  fueraDeRango,
  MAXIMO_PROBLEMAS,
  OBLIGATORIO_PUBLICADO,
  EXIGIDOS_POR_NOSOTROS,
} from './bateria'
import { F05 } from '../../forms/f05-geriatria'

const BATERIA = F05.bloques.find((b) => b.clave === 'BATERIA')
const DOMINIOS = BATERIA.dominios
const byId = (id) => DOMINIOS.find((d) => d.id === id)

const puntaje = (n) => ({ puntaje: n, noMedible: false, motivo: '' })
const noMedible = (motivo) => ({ puntaje: null, noMedible: true, motivo })

/** Fill every domain the fast way: a score where possible, "no medible" where blocked. */
function bateriaLlena() {
  return Object.fromEntries(
    DOMINIOS.map((d) => [d.id, d.bloqueado ? noMedible('licencia pendiente') : puntaje(d.rango ? d.rango[0] : 1)]),
  )
}

const problema = (over = {}) => ({
  problema: 'Riesgo elevado de caídas',
  evidencia: '4 caídas en 12 meses',
  responsable: 'FISIOTERAPIA',
  corresponsables: [],
  meta: 'Marcha asistida funcional en la semana 12',
  indicador: 'GER-BAT-06',
  prioridad: 1,
  ...over,
})

describe('F-05 · the shape the cuadernillo publishes', () => {
  it('has four blocks, not seven — 0, 3, 6 and 7', () => {
    // F-05 is the origin of everyone else's Block 2, so it has no Block 2 of
    // its own. Padding it out to seven would be inventing structure.
    expect(F05.bloques.map((b) => b.n)).toEqual([0, 3, 6, 7])
  })

  it('carries the twelve mandatory domains', () => {
    expect(DOMINIOS).toHaveLength(12)
    expect(DOMINIOS.map((d) => d.id)).toEqual(
      Array.from({ length: 12 }, (_, i) => `GER-BAT-${String(i + 1).padStart(2, '0')}`),
    )
  })

  it('runs on weeks 1, 8 and 16', () => {
    expect(F05.cadencia.semanas).toEqual([1, 8, 16])
  })

  it('caps the Cuadro de Prioridades at five problems', () => {
    expect(F05.bloques.find((b) => b.clave === 'PRIORIDADES').maximoProblemas).toBe(MAXIMO_PROBLEMAS)
  })

  it('gives a reason for every domain it cannot capture', () => {
    const bloqueados = DOMINIOS.filter((d) => d.bloqueado)
    expect(bloqueados.map((d) => d.id)).toEqual(['GER-BAT-03', 'GER-BAT-07', 'GER-BAT-12'])
    for (const d of bloqueados) expect(d.bloqueado.motivo.es.length).toBeGreaterThan(40)
  })
})

describe('row state', () => {
  it('is empty until something is captured', () => {
    expect(estadoDominio(byId('GER-BAT-05'))).toBe('VACIO')
  })

  it('accepts a score inside the published range', () => {
    expect(estadoDominio(byId('GER-BAT-05'), puntaje(7))).toBe('CAPTURADO')
  })

  it('rejects a score outside it', () => {
    expect(estadoDominio(byId('GER-BAT-05'), puntaje(13))).toBe('FUERA_DE_RANGO')
    expect(fueraDeRango(byId('GER-BAT-06'), 29)).toBe(true)
  })

  it('cannot be out of range where no range is published', () => {
    // Charlson: the booklet gives no range, so we validate nothing rather than
    // invent bounds and reject a legitimate value.
    expect(byId('GER-BAT-10').rango).toBeNull()
    expect(estadoDominio(byId('GER-BAT-10'), puntaje(9))).toBe('CAPTURADO')
  })

  it('does not accept "no medible" without the reason the rule asks for', () => {
    expect(estadoDominio(byId('GER-BAT-03'), noMedible(''))).toBe('FALTA_MOTIVO')
    expect(estadoDominio(byId('GER-BAT-03'), noMedible('   '))).toBe('FALTA_MOTIVO')
    expect(estadoDominio(byId('GER-BAT-03'), noMedible('Mini-Cog sin licencia'))).toBe('NO_MEDIBLE')
  })
})

describe('the completeness gate', () => {
  it('blocks while any of the twelve domains is empty', () => {
    const r = estadoBateria(DOMINIOS, {})
    expect(r.completa).toBe(false)
    expect(r.pendientes).toHaveLength(12)
  })

  it('counts a justified "no medible" as filled', () => {
    const r = estadoBateria(DOMINIOS, bateriaLlena())
    expect(r.completa).toBe(true)
    expect(r.noMedibles).toBe(3)
    expect(r.capturados).toBe(9)
  })

  it('surfaces that the three licence-blocked domains can only ever be "no medible"', () => {
    // As specified today no VGI can be signed without three "no medible" rows.
    // That is a consequence of the licence situation, not of the code, and the
    // screen has to say so rather than let it look like sloppy data entry.
    const sinBloqueados = Object.fromEntries(
      DOMINIOS.filter((d) => !d.bloqueado).map((d) => [d.id, puntaje(d.rango ? d.rango[0] : 1)]),
    )
    expect(estadoBateria(DOMINIOS, sinBloqueados).bloqueadosSinResolver).toBe(3)
  })

  it('keeps "how many are blocked" apart from "how many are still unresolved"', () => {
    // The first is a fixed consequence of the licences; the second is progress.
    // Showing the second under the first's wording made the screen claim only
    // two domains were unbuildable once one had been marked.
    const unaResuelta = { 'GER-BAT-03': noMedible('Mini-Cog sin licencia') }
    const r = estadoBateria(DOMINIOS, unaResuelta)
    expect(r.bloqueados).toBe(3)
    expect(r.bloqueadosSinResolver).toBe(2)
  })
})

describe('the VGI signing gate — Manual §7.3 bloqueo duro 3', () => {
  const lleno = { dominios: DOMINIOS, respuestas: bateriaLlena(), problemas: [problema()], voz: 'quiero salir de aquí caminando' }

  it('lets a complete VGI through', () => {
    const r = estadoVgi(lleno)
    expect(r.puedeFirmar).toBe(true)
    expect(r.motivos).toEqual([])
  })

  it('refuses without the resident’s own words', () => {
    const r = estadoVgi({ ...lleno, voz: '  ' })
    expect(r.puedeFirmar).toBe(false)
    expect(r.motivos.map((m) => m.clave)).toContain('SIN_VOZ')
  })

  it('refuses with no priority problem at all', () => {
    const r = estadoVgi({ ...lleno, problemas: [] })
    expect(r.motivos.map((m) => m.clave)).toContain('SIN_PROBLEMA')
  })

  it('refuses while a started problem row is missing required columns', () => {
    const r = estadoVgi({ ...lleno, problemas: [problema(), problema({ meta: '', indicador: '' })] })
    expect(r.puedeFirmar).toBe(false)
    expect(r.motivos.find((m) => m.clave === 'PROBLEMA_INCOMPLETO').n).toBe(1)
  })

  it('refuses past five problems', () => {
    const r = estadoVgi({ ...lleno, problemas: Array.from({ length: 6 }, () => problema()) })
    expect(r.motivos.map((m) => m.clave)).toContain('EXCEDE_MAXIMO')
  })

  it('names every missing column of a problem row', () => {
    expect(camposFaltantes({}).sort()).toEqual(['indicador', 'meta', 'prioridad', 'problema', 'responsable'])
    expect(camposFaltantes(problema({ prioridad: null }))).toEqual(['prioridad'])
  })

  it('keeps the one column the booklet marks obligatory apart from the four we add', () => {
    // F-05 marks exactly «Meta del ciclo · Texto guiado obligatorio». The other
    // four are our judgement, and were previously commented as if the booklet
    // required them — turning our rule into Dirección's.
    expect(OBLIGATORIO_PUBLICADO).toEqual(['meta'])
    expect(EXIGIDOS_POR_NOSOTROS.sort()).toEqual(['indicador', 'prioridad', 'problema', 'responsable'])
    expect(camposFaltantes({}).length).toBe(OBLIGATORIO_PUBLICADO.length + EXIGIDOS_POR_NOSOTROS.length)
  })

  it('reports the battery reason together with the others, not instead of them', () => {
    const r = estadoVgi({ dominios: DOMINIOS, respuestas: {}, problemas: [], voz: '' })
    expect(r.motivos.map((m) => m.clave).sort()).toEqual(['BATERIA_INCOMPLETA', 'SIN_PROBLEMA', 'SIN_VOZ'])
  })
})

describe('evidencia autollenada', () => {
  it('builds the sentence from the captured score', () => {
    expect(evidenciaDesdePuntaje(byId('GER-BAT-06'), puntaje(17))).toBe('Tinetti POMA: 17/28')
  })

  it('keeps the unit when the instrument has one', () => {
    expect(evidenciaDesdePuntaje(byId('GER-BAT-04'), puntaje(0.62))).toBe('Velocidad de marcha 4 m: 0.62 m/s')
  })

  it('says "no medible" with its reason instead of a number', () => {
    expect(evidenciaDesdePuntaje(byId('GER-BAT-07'), noMedible('licencia Nestlé pendiente'))).toBe(
      'MNA-SF + antropometría completa: no medible — licencia Nestlé pendiente',
    )
  })

  it('returns nothing when there is nothing captured — it never guesses', () => {
    expect(evidenciaDesdePuntaje(byId('GER-BAT-06'), undefined)).toBeNull()
    expect(evidenciaDesdePuntaje(byId('GER-BAT-06'), puntaje(99))).toBeNull()
  })
})
