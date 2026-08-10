import { describe, it, expect } from 'vitest'
import {
  ANATOMIA_TARJETA,
  MOTIVOS_NO_HECHO,
  CONSECUENCIAS_CAIDA,
  HORAS_REGLA_DE_ORO,
  NO_HECHAS_PARA_ALERTA,
  HORAS_REGISTRO_EVENTO,
  marcaCompleta,
  rompeReglaDeOro,
  ultimaMarcaEn,
  alertaPorNoHechas,
  NUESTRO_RACHA,
} from './tarjetas'
import { generarTarjetas, clavePlan03 } from './planes'
import { F06 } from '../../forms/f06-enfermeria'
import { F01 } from '../../forms/f01-fisioterapia'

const bloque = (clave) => F06.bloques.find((b) => b.clave === clave)
const reactivo = (id) => F06.bloques.flatMap((b) => b.reactivos ?? []).find((r) => r.id === id)

const HORA = 3_600_000
const marca = (estado, motivo) => ({ estado, motivo })

/**
 * Cards for the golden-rule tests are built through the PRODUCTION path —
 * generarTarjetas — and marked through the same append the store performs.
 *
 * The previous tests hand-wrote `{ generadaEn, marca: {...} }`, a singular
 * field the store never writes. rompeReglaDeOro read exactly that field, so
 * every test passed while the live badge was permanently stuck on. A test that
 * invents its own shape cannot catch the code reading the wrong one.
 */
const PLAN = F01.bloques.find((b) => b.clave === 'PLAN')
const OPC = PLAN.reactivos.find((r) => r.id === 'FIS-PLAN-02').opciones
const OPC_ALARMA = PLAN.reactivos.find((r) => r.id === 'FIS-PLAN-04').opciones

function tarjetaReal(generadaEn = 0) {
  const { tarjetas } = generarTarjetas(
    {
      'FIS-PLAN-02': ['SENTARSE_PARARSE'],
      'FIS-PLAN-04': ['MAREO'],
      [clavePlan03('SENTARSE_PARARSE')]: {
        series: 3,
        repeticiones: 8,
        dias: ['L'],
        turno: 'MATUTINO',
        progresion: 'p',
        senalDetener: 'dolor mayor a 5/10',
      },
    },
    { opciones: OPC, opcionesAlarma: OPC_ALARMA, especialista: 'Fisio', fecha: '2026-08-05', ahora: generadaEn },
  )
  return tarjetas[0]
}

/** The same append src/data/tarjetas.js performs. */
const conMarca = (tarjeta, en, estado, motivo) => ({
  ...tarjeta,
  marcas: [...(tarjeta.marcas ?? []), { en, turno: 'MATUTINO', estado, motivo }],
})

describe('F-06 · the shape the cuadernillo publishes', () => {
  it('has three named sections and no numbered blocks', () => {
    // F-06 publishes no Bloque 0, no signature block and no per-section
    // minutes. Padding it out to the seven-block anatomy of the other five
    // would be inventing structure.
    expect(F06.bloques.map((b) => b.clave)).toEqual(['TARJETAS', 'DIARIO', 'EVENTO'])
    for (const b of F06.bloques) {
      expect(b.n, b.clave).toBeUndefined()
      expect(b.minutos, b.clave).toBeUndefined()
    }
    expect(F06.bloques.some((b) => b.firma)).toBe(false)
  })

  it('runs every shift of every day, under 2 minutes per resident', () => {
    expect(F06.cadencia.nota.es).toBe('cada turno, todos los días del ciclo')
    expect(F06.duracion.es).toMatch(/menos de 2 minutos/)
    expect(F06.cadencia.semanas).toHaveLength(16)
  })

  it('states why it exists', () => {
    expect(F06.proposito.es).toMatch(/documentación sin efecto clínico/)
    expect(F06.proposito.es).toMatch(/más de 300 veces/)
  })

  it('carries the seven daily reactivos, plus the tray split into three meals', () => {
    const ids = bloque('DIARIO').reactivos.map((r) => r.id)
    expect(ids).toEqual([
      'ENF-DIA-01a', 'ENF-DIA-01b', 'ENF-DIA-01c',
      'ENF-DIA-02', 'ENF-DIA-03', 'ENF-DIA-04', 'ENF-DIA-05', 'ENF-DIA-06', 'ENF-DIA-07',
    ])
    // The booklet lists breakfast, lunch and dinner under one identifier, so
    // the three suffixes are ours and say so.
    for (const s of ['a', 'b', 'c']) expect(reactivo(`ENF-DIA-01${s}`).nuestro).toEqual(['id'])
    expect(reactivo('ENF-DIA-02').nuestro).toBeUndefined()
  })

  it('transcribes the published bands without inventing scores', () => {
    // Nothing in F-06 publishes a point value, so every option is categorical.
    for (const r of bloque('DIARIO').reactivos) {
      for (const o of r.opciones ?? []) expect(typeof o.valor, `${r.id}/${o.valor}`).toBe('string')
    }
    expect(reactivo('ENF-DIA-01a').opciones.map((o) => o.label.es)).toEqual([
      'Menos de 25 %', '25-50 %', '50-75 %', 'Más de 75 %',
    ])
    expect(reactivo('ENF-DIA-02').opciones.map((o) => o.label.es)).toEqual([
      'Menos de 300 ml', '300-600 ml', '600-900 ml', 'Más de 900 ml',
    ])
    expect(reactivo('ENF-DIA-03').opciones.map((o) => o.label.es)).toEqual([
      'Bien', 'Neutro', 'Decaído', 'Irritable', 'Ansioso',
    ])
    expect(reactivo('ENF-DIA-04').opciones.map((o) => o.label.es)).toEqual([
      'Durmió bien', 'Se despertó una o dos veces', 'Se despertó muchas veces', 'Casi no durmió',
    ])
    expect(reactivo('ENF-DIA-06').opciones.map((o) => o.label.es)).toEqual([
      'Sí, normal', 'Sí, dura', 'Diarrea', 'No evacuó',
    ])
    expect(reactivo('ENF-DIA-07').opciones.map((o) => o.label.es)).toEqual([
      'Íntegra', 'Enrojecimiento', 'Lesión nueva', 'Curación realizada',
    ])
  })

  it('keeps pain as the one numeric reactivo the booklet prints', () => {
    expect(reactivo('ENF-DIA-05').tipo).toBe('SCALE_0_10')
  })

  it('carries the eight event types and unfolds the fall form only for a fall', () => {
    expect(reactivo('ENF-EVT-01').opciones.map((o) => o.valor)).toEqual([
      'CAIDA', 'ATRAGANTAMIENTO', 'CONDUCTA_DISRUPTIVA', 'LESION',
      'RECHAZO_MEDICAMENTO', 'SANGRADO', 'FIEBRE', 'OTRO',
    ])
    const caida = bloque('EVENTO').reactivos.filter((r) => r.id.startsWith('ENF-EVT-02'))
    expect(caida).toHaveLength(9)
    for (const r of caida) expect(r.muestraSi, r.id).toEqual({ campo: 'ENF-EVT-01', igual: 'CAIDA' })
  })

  it('keeps the published name of ENF-EVT-02 on every one of its nine fields', () => {
    // «ENF-EVT-02 Formato de caída» is the reactivo's published name. Splitting
    // it into nine fields dropped that name from the screen entirely: marking
    // "Caída" produced nine loose fields with nothing saying what form they
    // belonged to. ENF-DIA-01 already showed the right convention.
    const caida = bloque('EVENTO').reactivos.filter((r) => r.id.startsWith('ENF-EVT-02'))
    for (const r of caida) expect(r.texto.es, r.id).toMatch(/^Formato de caída — /)
  })

  it('blocks the photograph rather than pretending it can be stored', () => {
    const foto = reactivo('ENF-EVT-02i')
    expect(foto.bloqueado.motivo.es).toMatch(/no almacena bytes de fotografía/)
  })

  it('marks as ours the ids the booklet never prints, and the one option list it never prints', () => {
    expect(reactivo('ENF-EVT-02d').nuestro).toEqual(['id', 'opciones'])
    expect(reactivo('ENF-EVT-02a').nuestro).toEqual(['id'])
    expect(reactivo('ENF-EVT-01').nuestro).toBeUndefined()
  })

  it('declares the card view unbuilt with both of its blockers named', () => {
    const motivo = bloque('TARJETAS').bloqueado.motivo.es
    expect(motivo).toMatch(/motor de planes/)
    expect(motivo).toMatch(/catálogo institucional/)
  })
})

describe('the card, as the booklet defines it', () => {
  it('shows five elements, in order', () => {
    expect(ANATOMIA_TARJETA.map((a) => a.clave)).toEqual(['TITULO', 'QUIEN', 'COMO', 'CUANDO_DETENER', 'BOTONES'])
  })

  it('offers exactly the six closed reasons for "no hecho"', () => {
    expect(MOTIVOS_NO_HECHO.map((m) => m.label.es)).toEqual([
      'Rechazó', 'Dormía', 'Ausente por consulta', 'Dolor', 'Falta de personal', 'Otro',
    ])
  })

  it('does not accept "no hecho" without a reason from that catalog', () => {
    expect(marcaCompleta(marca('HECHO'))).toBe(true)
    expect(marcaCompleta(marca('NO_HECHO'))).toBe(false)
    expect(marcaCompleta(marca('NO_HECHO', 'INVENTADO'))).toBe(false)
    expect(marcaCompleta(marca('NO_HECHO', 'FALTA_PERSONAL'))).toBe(true)
    expect(marcaCompleta(marca('SIN_MARCAR'))).toBe(false)
    expect(marcaCompleta(undefined)).toBe(false)
  })
})

describe('the golden rule, on cards the store really produces', () => {
  const t0 = 1_000_000_000_000

  it('breaks after 24 hours unmarked, not at 24', () => {
    expect(HORAS_REGLA_DE_ORO).toBe(24)
    const tj = tarjetaReal(t0)
    expect(tj.marcas).toEqual([]) // the shape production actually creates
    expect(rompeReglaDeOro(tj, t0 + 23 * HORA)).toBe(false)
    expect(rompeReglaDeOro(tj, t0 + 24 * HORA)).toBe(false)
    expect(rompeReglaDeOro(tj, t0 + 25 * HORA)).toBe(true)
  })

  it('clears the moment nursing marks it — the badge is not permanent', () => {
    // The bug this guards: the badge stayed on every card older than a day,
    // contradicting «4 marcas · última: hecha» printed right beside it.
    const marcada = conMarca(tarjetaReal(t0), t0 + 2 * HORA, 'HECHO')
    expect(rompeReglaDeOro(marcada, t0 + 25 * HORA)).toBe(false)
  })

  it('restarts the 24-hour window at each mark, per the per-shift cadence', () => {
    // «Ninguna tarjeta queda sin marcar más de 24 horas» against «cada turno,
    // todos los días» is a rolling window, not a one-off amnesty.
    const marcada = conMarca(tarjetaReal(t0), t0 + 2 * HORA, 'HECHO')
    expect(rompeReglaDeOro(marcada, t0 + 26 * HORA)).toBe(false) // 24 h after the mark
    expect(rompeReglaDeOro(marcada, t0 + 27 * HORA)).toBe(true) // 25 h after the mark
    expect(ultimaMarcaEn(marcada)).toBe(t0 + 2 * HORA)
  })

  it('does not accept an unjustified "no hecho" as a mark', () => {
    const sinMotivo = conMarca(tarjetaReal(t0), t0 + 2 * HORA, 'NO_HECHO')
    expect(rompeReglaDeOro(sinMotivo, t0 + 25 * HORA)).toBe(true)
    const conMotivo = conMarca(tarjetaReal(t0), t0 + 2 * HORA, 'NO_HECHO', 'DOLOR')
    expect(rompeReglaDeOro(conMotivo, t0 + 25 * HORA)).toBe(false)
  })

  it('counts from the LATEST mark when several exist', () => {
    let tj = tarjetaReal(t0)
    tj = conMarca(tj, t0 + 2 * HORA, 'HECHO')
    tj = conMarca(tj, t0 + 20 * HORA, 'NO_HECHO', 'DORMIA')
    expect(ultimaMarcaEn(tj)).toBe(t0 + 20 * HORA)
    expect(rompeReglaDeOro(tj, t0 + 40 * HORA)).toBe(false)
    expect(rompeReglaDeOro(tj, t0 + 45 * HORA)).toBe(true)
  })
})

describe('the card carries what a nurse must read without leaving it', () => {
  it('names the alarm signals instead of referring to them', () => {
    // «Cuándo detener · Señales de alarma explícitas» — explicit means legible
    // on the card. The raw keys used to travel and never be shown.
    const tj = tarjetaReal(0)
    expect(tj.senalesAlarma).toEqual([{ valor: 'MAREO', label: { es: 'Mareo', en: 'Dizziness' } }])
  })

  it('marks the form tag as ours, since the published content is who and when', () => {
    expect(tarjetaReal(0).indicadoPor).toMatchObject({ formato: 'F-01', formatoNuestro: true })
  })
})

describe('three consecutive "no hechas"', () => {
  const no = (motivo) => marca('NO_HECHO', motivo)
  const si = () => marca('HECHO')

  it('raises the alert on the third in a row', () => {
    expect(NO_HECHAS_PARA_ALERTA).toBe(3)
    expect(alertaPorNoHechas([no('DOLOR'), no('DOLOR')])).toBeNull()
    expect(alertaPorNoHechas([no('DOLOR'), no('DOLOR'), no('DOLOR')])).toMatchObject({ racha: 3 })
  })

  it('resets on a "hecho" — the rule is about a run, not a total', () => {
    // Four "no hechas" that are not consecutive must not raise it: that is the
    // difference between therapeutic failure and execution failure.
    expect(alertaPorNoHechas([no('DOLOR'), no('DOLOR'), si(), no('DOLOR'), no('DOLOR')])).toBeNull()
    expect(alertaPorNoHechas([si(), no('RECHAZO'), no('DORMIA'), no('DOLOR')])).toMatchObject({ racha: 3 })
  })

  it('carries the reasons of the run, so the specialist reads why', () => {
    const r = alertaPorNoHechas([si(), no('RECHAZO'), no('FALTA_PERSONAL'), no('FALTA_PERSONAL')])
    expect(r.motivos).toEqual(['RECHAZO', 'FALTA_PERSONAL', 'FALTA_PERSONAL'])
  })

  it('ignores unmarked entries without resetting the run — and says that is our reading', () => {
    // The booklet says "consecutivas" and stops. What an unmarked card in
    // between does to the run is not published, so the choice is ours and the
    // result flags that the streak leaned on it.
    const r = alertaPorNoHechas([no('DOLOR'), marca('SIN_MARCAR'), no('DOLOR'), no('DOLOR')])
    expect(r).toMatchObject({ racha: 3, atravesoHueco: true })
    expect(NUESTRO_RACHA.decide.es).toBeTruthy()

    // A clean run does not claim to have crossed a gap.
    expect(alertaPorNoHechas([no('DOLOR'), no('DOLOR'), no('DOLOR')]).atravesoHueco).toBe(false)
  })
})

describe('a recorded fall', () => {
  it('triggers the three published consequences', () => {
    expect(CONSECUENCIAS_CAIDA.map((c) => c.clave)).toEqual([
      'FISIO_ANTICIPADA', 'REVISION_FARMACOS', 'MORNING_BRIEFING',
    ])
    expect(CONSECUENCIAS_CAIDA[0].texto.es).toMatch(/sin esperar su semana/)
  })

  it('must be recorded within the hour', () => {
    expect(HORAS_REGISTRO_EVENTO).toBe(1)
    expect(bloque('EVENTO').nota.es).toMatch(/menos de 1 hora/)
  })
})
