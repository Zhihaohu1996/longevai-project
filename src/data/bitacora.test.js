import { describe, it, expect } from 'vitest'
import {
  entradasDeBitacora,
  liquidosPorDia,
  diasSinEvacuar,
  animoYSueno,
  dolorDeLaSemana,
  UMBRAL_LIQUIDOS_ML,
} from './bitacora'

const AHORA = new Date(2026, 7, 5, 12, 0).getTime()
const dia = (n) => {
  const d = new Date(AHORA - n * 86_400_000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Un borrador de F-06 tal como lo escribe el almacén: por turno. */
const turno = (fecha, t, r) => ({
  formClave: 'F-06',
  residenteId: 'r1',
  instancia: { fecha, turno: t },
  responses: r,
  savedAt: `${fecha}T08:00:00.000Z`,
})

describe('la bitácora se lee sólo del residente y del formato correctos', () => {
  const todos = [
    turno(dia(0), 'MATUTINO', { 'ENF-DIA-05': 3 }),
    { ...turno(dia(0), 'VESPERTINO', { 'ENF-DIA-05': 9 }), residenteId: 'r2' },
    { ...turno(dia(0), 'NOCTURNO', { 'ENF-DIA-05': 9 }), formClave: 'F-01' },
  ]

  it('descarta a otros residentes y a otros formatos', () => {
    const e = entradasDeBitacora(todos, 'r1')
    expect(e).toHaveLength(1)
    expect(e[0].r['ENF-DIA-05']).toBe(3)
  })

  it('sin residente no devuelve nada, en vez de devolverlo todo', () => {
    // Un `null` que se cuela como «todos» mezclaría la bitácora de un residente
    // con la de otro dentro de una fila clínica.
    expect(entradasDeBitacora(todos, null)).toEqual([])
  })

  it('ordena por fecha y, dentro del día, por el orden real de los turnos', () => {
    const e = entradasDeBitacora(
      [
        turno(dia(0), 'NOCTURNO', {}),
        turno(dia(1), 'VESPERTINO', {}),
        turno(dia(0), 'MATUTINO', {}),
      ],
      'r1',
    )
    expect(e.map((x) => `${x.fecha} ${x.turno}`)).toEqual([
      `${dia(1)} VESPERTINO`,
      `${dia(0)} MATUTINO`,
      `${dia(0)} NOCTURNO`,
    ])
  })
})

describe('los líquidos se suman como INTERVALO, nunca como cifra', () => {
  /**
   * ENF-DIA-02 publica bandas —«Menos de 300 ml · 300-600 · 600-900 · Más de
   * 900»— y la fila de F-02 publica su alerta en mililitros: «Menos de 1 200 ml
   * al día». Tomar el punto medio de cada banda para poder sumarlas produciría
   * un número que enfermería nunca capturó, y lo produciría justo al lado de un
   * umbral clínico. Estas pruebas fijan que eso no pase.
   */
  const dias = (entradas) => liquidosPorDia(entradasDeBitacora(entradas, 'r1'))

  it('suma los extremos de las bandas del día', () => {
    const [d] = dias([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-02': '300_600' }),
      turno(dia(0), 'VESPERTINO', { 'ENF-DIA-02': '300_600' }),
    ])
    expect([d.min, d.max]).toEqual([600, 1200])
  })

  it('declara BAJO sólo cuando el MÁXIMO posible no llega al corte', () => {
    const [d] = dias([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-02': 'MENOS_300' }),
      turno(dia(0), 'VESPERTINO', { 'ENF-DIA-02': 'MENOS_300' }),
      turno(dia(0), 'NOCTURNO', { 'ENF-DIA-02': 'MENOS_300' }),
    ])
    expect(d.max).toBe(900)
    expect(d.max).toBeLessThan(UMBRAL_LIQUIDOS_ML)
    expect(d.veredicto).toBe('BAJO')
  })

  it('y NO lo declara cuando el intervalo cruza el corte', () => {
    // 600–1200: pudo beber de menos o pudo no hacerlo. Afirmar cualquiera de
    // las dos cosas sería inventar.
    const [d] = dias([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-02': '300_600' }),
      turno(dia(0), 'VESPERTINO', { 'ENF-DIA-02': '300_600' }),
    ])
    expect(d.veredicto).toBe('INDETERMINADO')
  })

  it('alcanzar el corte cuenta como suficiente, igual que los demás umbrales', () => {
    const [d] = dias([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-02': 'MAS_900' }),
      turno(dia(0), 'VESPERTINO', { 'ENF-DIA-02': '300_600' }),
    ])
    expect(d.min).toBe(1200)
    expect(d.veredicto).toBe('SUFICIENTE')
  })

  it('«Más de 900 ml» deja el día sin máximo, así que nunca se puede afirmar que bebió de menos', () => {
    const [d] = dias([turno(dia(0), 'MATUTINO', { 'ENF-DIA-02': 'MAS_900' })])
    expect(d.max).toBeNull()
    expect(d.veredicto).not.toBe('BAJO')
  })

  it('ignora los turnos sin respuesta en vez de contarlos como cero', () => {
    const [d] = dias([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-02': '600_900' }),
      turno(dia(0), 'VESPERTINO', {}),
    ])
    expect(d.turnos).toBe(1)
    expect([d.min, d.max]).toEqual([600, 900])
  })
})

describe('«más de 3 días sin evacuar» cuenta días, y no confunde ignorar con saber', () => {
  const sin = (entradas) => diasSinEvacuar(entradasDeBitacora(entradas, 'r1'), AHORA)

  it('cuenta la racha desde hoy hacia atrás', () => {
    const r = sin([0, 1, 2, 3].map((n) => turno(dia(n), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' })))
    expect(r.dias).toBe(4)
    expect(r.alerta).toBe(true) // «más de 3»
  })

  it('tres días exactos todavía no son «más de 3»', () => {
    const r = sin([0, 1, 2].map((n) => turno(dia(n), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' })))
    expect(r.dias).toBe(3)
    expect(r.alerta).toBe(false)
  })

  it('cualquier evacuación en cualquier turno del día corta la racha', () => {
    const r = sin([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' }),
      turno(dia(0), 'VESPERTINO', { 'ENF-DIA-06': 'SI_DURA' }),
    ])
    expect(r.dias).toBe(0)
  })

  it('un día SIN capturar corta la cuenta, no la continúa', () => {
    // No saber si evacuó no es saber que no evacuó, y esa diferencia es la que
    // dispara —o no— una alerta clínica.
    const r = sin([
      turno(dia(0), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' }),
      // falta dia(1)
      turno(dia(2), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' }),
      turno(dia(3), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' }),
      turno(dia(4), 'MATUTINO', { 'ENF-DIA-06': 'NO_EVACUO' }),
    ])
    expect(r.dias).toBe(1)
    expect(r.alerta).toBe(false)
  })

  it('sin ninguna captura no inventa un cero', () => {
    expect(sin([]).estado).toBe('SIN_DATOS')
    expect(sin([turno(dia(0), 'MATUTINO', {})]).estado).toBe('SIN_DATOS')
  })
})

describe('ánimo y sueño de la semana', () => {
  it('agrupa por opción dentro de la ventana de 7 días', () => {
    const r = animoYSueno(
      entradasDeBitacora(
        [
          turno(dia(0), 'MATUTINO', { 'ENF-DIA-03': 'DECAIDO', 'ENF-DIA-04': 'CASI_NO' }),
          turno(dia(1), 'MATUTINO', { 'ENF-DIA-03': 'DECAIDO' }),
          turno(dia(2), 'MATUTINO', { 'ENF-DIA-03': 'BIEN' }),
          turno(dia(20), 'MATUTINO', { 'ENF-DIA-03': 'BIEN' }), // fuera de ventana
        ],
        'r1',
      ),
      AHORA,
    )
    expect(r.animo).toEqual({ DECAIDO: 2, BIEN: 1 })
    expect(r.sueno).toEqual({ CASI_NO: 1 })
  })

  it('sin nada dentro de la ventana no devuelve un objeto vacío disfrazado de dato', () => {
    const r = animoYSueno(
      entradasDeBitacora([turno(dia(30), 'MATUTINO', { 'ENF-DIA-03': 'BIEN' })], 'r1'),
      AHORA,
    )
    expect(r.estado).toBe('SIN_DATOS')
  })
})

describe('«Dolor reportado en la semana · Promedio 0-10»', () => {
  it('promedia las tomas de la ventana y guarda el máximo', () => {
    const r = dolorDeLaSemana(
      entradasDeBitacora(
        [
          turno(dia(0), 'MATUTINO', { 'ENF-DIA-05': 2 }),
          turno(dia(1), 'MATUTINO', { 'ENF-DIA-05': 8 }),
          turno(dia(30), 'MATUTINO', { 'ENF-DIA-05': 10 }), // fuera de ventana
        ],
        'r1',
      ),
      AHORA,
    )
    expect(r.promedio).toBe(5)
    expect(r.maximo).toBe(8)
    expect(r.tomas).toBe(2)
  })

  it('un dolor de 0 es una toma, no un hueco', () => {
    // `0` es falsy: un filtro descuidado lo tira y sube el promedio de un
    // residente que precisamente no tiene dolor.
    const r = dolorDeLaSemana(
      entradasDeBitacora(
        [
          turno(dia(0), 'MATUTINO', { 'ENF-DIA-05': 0 }),
          turno(dia(1), 'MATUTINO', { 'ENF-DIA-05': 6 }),
        ],
        'r1',
      ),
      AHORA,
    )
    expect(r.tomas).toBe(2)
    expect(r.promedio).toBe(3)
  })

  it('sin tomas no reporta cero dolor', () => {
    expect(dolorDeLaSemana([], AHORA).estado).toBe('SIN_DATOS')
  })
})
