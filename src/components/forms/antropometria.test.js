import { describe, it, expect } from 'vitest'
import {
  imc,
  esPesoEstimado,
  interpretacionPantorrilla,
  variacionPeso,
  alertaPeso,
  veredictoPeso,
  UMBRAL_PANTORRILLA_CM,
  ALERTAS_PESO,
} from './antropometria'
import { tareaActiva, tareasDe } from './tareas'
import { F02 } from '../../forms/f02-nutricion'

const bloque = (clave) => F02.bloques.find((b) => b.clave === clave)
const seccion = (titulo) => bloque('BATERIA').secciones.find((s) => s.titulo.es.startsWith(titulo))
const reactivo = (id) =>
  bloque('BATERIA').secciones.flatMap((s) => s.reactivos ?? []).find((r) => r.id === id) ??
  F02.bloques.flatMap((b) => b.reactivos ?? []).find((r) => r.id === id)

describe('F-02 · the shape the cuadernillo publishes', () => {
  it('has the full eight blocks', () => {
    expect(F02.bloques.map((b) => b.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('runs on weeks 2, 8 and 14 with daily tray monitoring', () => {
    expect(F02.cadencia.semanas).toEqual([2, 8, 14])
    expect(F02.cadencia.nota.es).toMatch(/monitoreo diario de charola/)
  })

  it('carries the five core-battery sections in order', () => {
    expect(bloque('BATERIA').secciones.map((s) => s.escala ?? s.tipoSeccion ?? 'ENTREVISTA')).toEqual([
      'ANTROPOMETRIA',
      'MNA_SF',
      'SARC_F',
      'EAT_10',
      'ENTREVISTA',
    ])
  })

  it('transcribes the automatic-alert threshold of every context row', () => {
    // Block 1 is the only one in the system whose rows publish a trigger. It
    // was nearly rendered as an ordinary source list, which would have dropped
    // half the nutritional surveillance without any test failing.
    const filas = bloque('CONTEXTO').filas
    expect(filas).toHaveLength(7)
    for (const f of filas) expect(f.alertaSi?.es, JSON.stringify(f.dato)).toBeTruthy()
    expect(filas[0].alertaSi.es).toMatch(/5 % en 3 meses o 10 % en 6 meses/)
    expect(filas[1].alertaSi.es).toMatch(/menor a 75 %/)
    expect(filas[2].alertaSi.es).toMatch(/1 200 ml/)
    expect(filas[3].alertaSi.es).toMatch(/3 días sin evacuar/)
  })

  it('lists the six conditionals with their published triggers', () => {
    expect(bloque('CONDICIONALES').condicionalesPendientes).toHaveLength(6)
  })

  it('keeps the IDDSI levels the booklet publishes, numbers included', () => {
    expect(reactivo('NUT-PLAN-01').opciones.map((o) => o.valor)).toEqual([7, 6, 5, 4, 3])
    expect(reactivo('NUT-PLAN-02').opciones.map((o) => o.valor)).toEqual([0, 1, 2, 3, 4])
  })

  it('marks as ours only what the booklet really leaves unsaid', () => {
    // The weight RANGE is published — Manual §2.2 hallazgo 3: «un peso fuera de
    // 25-200 kg no se puede guardar». It spent a week here as [20,250] marked
    // ours, which was wrong twice over.
    expect(reactivo('NUT-ANT-01a').rango).toEqual([25, 200])
    expect(reactivo('NUT-ANT-01a').nuestro).toEqual(['id'])
    // Height, calf and arm ranges are published nowhere, so those stay ours.
    for (const id of ['NUT-ANT-01b', 'NUT-ANT-01c', 'NUT-ANT-01d']) {
      expect(reactivo(id).nuestro, id).toEqual(['id', 'rango'])
    }
    // NUT-ANT-01 itself is published with its four options, so nothing is ours.
    expect(reactivo('NUT-ANT-01').nuestro).toBeUndefined()
  })

  it('refuses "con las comidas" as a supplement schedule', () => {
    // «El sistema no acepta "con las comidas". Si el suplemento se da junto a la
    // comida, desplaza la ingesta en lugar de sumarse a ella.»
    const r = reactivo('NUT-PLAN-04b')
    expect(r.obligatorio).toBe(true)
    expect(new RegExp(r.rechaza.patron, 'i').test('Se da con las comidas')).toBe(true)
    expect(new RegExp(r.rechaza.patron, 'i').test('10:30 y 16:00')).toBe(false)
  })
})

describe('the anthropometry the system computes', () => {
  it('computes BMI from the two numbers just captured', () => {
    expect(imc(70, 1.65)).toBe(25.7)
    expect(imc(58.4, 1.5)).toBe(26)
  })

  it('returns nothing rather than a wrong number when either is missing', () => {
    expect(imc(70, null)).toBeNull()
    expect(imc(null, 1.7)).toBeNull()
    expect(imc(70, 0)).toBeNull()
    expect(imc('abc', 1.7)).toBeNull()
  })

  it('knows an estimated weight from a weighed one', () => {
    expect(esPesoEstimado('FORMULA')).toBe(true)
    expect(esPesoEstimado('BASCULA_SILLA')).toBe(false)
    expect(esPesoEstimado(undefined)).toBe(false)
  })

  it('reads the calf against the single published cut-off', () => {
    expect(UMBRAL_PANTORRILLA_CM).toBe(31)
    expect(interpretacionPantorrilla(31).key).toBe('ACEPTABLE')
    expect(interpretacionPantorrilla(30.9).key).toBe('BAJA')
    expect(interpretacionPantorrilla(null)).toBeNull()
  })

  it('refuses to read a swollen calf as muscle mass', () => {
    // The real case: 35 cm annotated "hinchada" in April, 31 cm in May. Without
    // NUT-ANT-03 the system reports a 4 cm muscle loss that never happened.
    expect(interpretacionPantorrilla(35, 'PANTORRILLA').key).toBe('NO_INTERPRETABLE')
    expect(interpretacionPantorrilla(35, 'GENERALIZADO').semaforo).toBeNull()
    expect(interpretacionPantorrilla(35, 'NO').key).toBe('ACEPTABLE')
  })
})

describe('the published weight alerts', () => {
  it('measures change as a signed percentage', () => {
    expect(variacionPeso(66, 70)).toBe(-5.7)
    expect(variacionPeso(74, 70)).toBe(5.7)
    expect(variacionPeso(70, 70)).toBe(0)
    expect(variacionPeso(70, null)).toBeNull()
  })

  it('fires over 5 % in 3 months and over 10 % in 6', () => {
    expect(ALERTAS_PESO).toEqual([{ meses: 3, pct: 5 }, { meses: 6, pct: 10 }])
    expect(alertaPeso(-5.7, 3)).toMatchObject({ pct: -5.7, semaforo: 'RED' })
    expect(alertaPeso(-4.9, 3)).toBeNull()
    expect(alertaPeso(-5.7, 6)).toBeNull()
    expect(alertaPeso(-10.4, 6)).toMatchObject({ meses: 6, semaforo: 'RED' })
  })

  it('never fires on weight gained — the alert is a loss alert', () => {
    // A resident recovering 7 % in three months must not be flagged red.
    expect(alertaPeso(7, 3)).toBeNull()
    expect(alertaPeso(12, 6)).toBeNull()
  })

  it('applies Anexo C to weight the same way as to every scale', () => {
    // "Peso — 5 % en 3 meses (alerta si es pérdida)". Under it, estable.
    expect(veredictoPeso(-3)).toMatchObject({ veredicto: 'ESTABLE', sustancial: false })
    // Anexo C prints «±5 %» as the substantial change: REACHING it counts,
    // the same >= convention deltaVsPrevious applies to every other threshold.
    // The old <= boundary read a 5.0 % loss — the published alert case — as
    // stable.
    expect(veredictoPeso(-5)).toMatchObject({ veredicto: 'PERDIDA', sustancial: true })
    expect(veredictoPeso(5)).toMatchObject({ veredicto: 'GANANCIA', sustancial: true })
    expect(veredictoPeso(-4.9)).toMatchObject({ veredicto: 'ESTABLE' })
    expect(veredictoPeso(-9.6)).toMatchObject({ veredicto: 'PERDIDA', sustancial: true })
    expect(veredictoPeso(6.2)).toMatchObject({ veredicto: 'GANANCIA', sustancial: true })
    expect(veredictoPeso(null).veredicto).toBe('SIN_COMPARACION')
  })
})

describe('the two tasks F-02 raises for somebody else', () => {
  const ent02 = reactivo('NUT-ENT-02')
  const ent04 = reactivo('NUT-ENT-04')

  it('refers to dentistry on any chewing answer but the first', () => {
    // Written as "anything but", so a chewing option added later still fires it.
    expect(tareaActiva(ent02, 'SIN_PROBLEMA')).toBeNull()
    expect(tareaActiva(ent02, 'CARNE').destino.es).toBe('Odontología')
    expect(tareaActiva(ent02, 'SIN_PIEZAS').destino.es).toBe('Odontología')
    expect(tareaActiva(ent02, undefined)).toBeNull()
  })

  it('raises an operational task, not a diet change, for "para no molestar al personal"', () => {
    expect(tareaActiva(ent04, 'SIN_SED')).toBeNull()
    expect(tareaActiva(ent04, 'CUESTA_TRAGAR')).toBeNull()
    expect(tareaActiva(ent04, 'NO_MOLESTAR').destino.es).toMatch(/enfermería/i)
  })

  it('collects every task an answer set currently raises', () => {
    const items = seccion('3.5').reactivos
    expect(tareasDe(items, { 'NUT-ENT-02': 'CARNE', 'NUT-ENT-04': 'NO_MOLESTAR' })).toHaveLength(2)
    expect(tareasDe(items, { 'NUT-ENT-02': 'SIN_PROBLEMA', 'NUT-ENT-04': 'SIN_SED' })).toHaveLength(0)
  })
})

describe('the clinical-reason field required by NOM-004-SSA3-2012', () => {
  const r = reactivo('NUT-ENT-07b')

  it('appears for both denial paths, not just one', () => {
    expect(r.muestraSiEnConjunto.campo).toBe('NUT-ENT-07')
    expect(r.muestraSiEnConjunto.en.sort()).toEqual(['CONTRAINDICADA', 'VALORACION_MEDICA'])
    expect(r.obligatorio).toBe(true)
  })

  it('states why the reason must be clinical rather than an opinion', () => {
    expect(r.ayuda.es).toMatch(/NOM-004-SSA3-2012/)
    expect(r.ayuda.es).toMatch(/capricho/)
  })
})

describe('el umbral del Anexo C no se lo puede comer la coma flotante', () => {
  /**
   * «Pérdida mayor a 5 % en 3 meses» con `>=`: alcanzar el umbral cuenta. Pero
   * `pct` sale de una división, y la pérdida de exactamente 5 % da a veces
   * -4.999999999999999. Un barrido de los pesos entre 40 y 120 kg encontraba
   * 301 pesos en los que la alerta publicada NO se disparaba.
   */
  it('reporta pérdida sustancial en el 5 % exacto, para cualquier peso realista', () => {
    const fallan = []
    for (let d = 400; d <= 1200; d++) {
      const previo = d / 10
      const actual = Math.round(previo * 0.95 * 100) / 100 // la báscula da 2 decimales
      const pct = ((actual - previo) / previo) * 100
      // sólo los que son 5 % exacto salvo error de binario
      if (Math.abs(Math.abs(pct) - 5) > 1e-6) continue
      if (!veredictoPeso(pct).sustancial) fallan.push(`${previo} → ${actual} (${pct})`)
    }
    expect(fallan).toEqual([])
  })

  it('y sigue llamando estable a lo que de verdad está por debajo', () => {
    expect(veredictoPeso(-4.9).veredicto).toBe('ESTABLE')
    expect(veredictoPeso(-4.99).sustancial).toBe(false)
    expect(veredictoPeso(-5).veredicto).toBe('PERDIDA')
    expect(veredictoPeso(5).veredicto).toBe('GANANCIA')
  })
})
