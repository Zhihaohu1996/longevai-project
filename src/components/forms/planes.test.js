import { describe, it, expect } from 'vitest'
import {
  PROTOCOLOS_SPPB,
  propuestaPorSPPB,
  CAMPOS_EJERCICIO,
  ejercicioCompleto,
  clavePlan03,
  generarTarjetas,
  adherenciaDe,
  motivoMasFrecuente,
  faltaPersonalRepetida,
  generarTarjetasDeFormato,
} from './planes'
import { evaluarDisparos, disparosEvaluables, DISPAROS_CRUZADOS } from './disparos'
import { F01 } from '../../forms/f01-fisioterapia'
import { F02 } from '../../forms/f02-nutricion'
import { F03 } from '../../forms/f03-psicologia'

const PLAN02 = F01.bloques
  .find((b) => b.clave === 'PLAN')
  .reactivos.find((r) => r.id === 'FIS-PLAN-02')

const ejercicio = (over = {}) => ({
  series: 3,
  repeticiones: 8,
  dias: ['L', 'X', 'V'],
  turno: 'MATUTINO',
  progresion: 'subir una serie cuando salga fácil',
  senalDetener: 'dolor mayor a 5/10',
  ...over,
})

const marca = (estado, motivo) => ({ en: 0, turno: 'MATUTINO', estado, motivo })
const tarjetaCon = (...marcas) => ({ id: 'x', marcas })

describe('FIS-PLAN-01 · the published protocol table', () => {
  it('carries the four strata exactly as F-01 prints them', () => {
    expect(PROTOCOLOS_SPPB.map((p) => p.estrato)).toEqual([
      [0, 3],
      [4, 6],
      [7, 9],
      [10, 12],
    ])
    expect(PROTOCOLOS_SPPB.map((p) => p.frecuencia.es)).toEqual([
      '2 veces al día, 10 min',
      '5 días por semana, 15-20 min',
      '3 a 5 días por semana, 25 min',
      '3 días por semana, 30 min',
    ])
    expect(PROTOCOLOS_SPPB.map((p) => p.quienEjecuta.es)).toEqual([
      'Enfermería',
      'Enfermería + auxiliar',
      'Enfermería + fisio',
      'Sesión grupal',
    ])
    expect(PROTOCOLOS_SPPB[0].protocolo.es).toMatch(/Movilizaciones pasivas/)
    expect(PROTOCOLOS_SPPB[3].protocolo.es).toMatch(/doble tarea/)
  })

  it('proposes the row of the captured stratum, and nothing without a score', () => {
    // «El sistema lo propone según el SPPB» — and «el sistema jamás
    // autocompleta un valor clínico»: no score, no proposal.
    expect(propuestaPorSPPB(0).estrato).toEqual([0, 3])
    expect(propuestaPorSPPB(3).estrato).toEqual([0, 3])
    expect(propuestaPorSPPB(4).estrato).toEqual([4, 6])
    expect(propuestaPorSPPB(6).estrato).toEqual([4, 6])
    expect(propuestaPorSPPB(7).estrato).toEqual([7, 9])
    expect(propuestaPorSPPB(10).estrato).toEqual([10, 12])
    expect(propuestaPorSPPB(12).estrato).toEqual([10, 12])
    expect(propuestaPorSPPB(null)).toBeNull()
  })
})

describe('FIS-PLAN-03 · the six mandatory fields per exercise', () => {
  it('requires exactly the published six', () => {
    expect(CAMPOS_EJERCICIO).toEqual(['series', 'repeticiones', 'dias', 'turno', 'progresion', 'senalDetener'])
  })

  it('is not complete while any of them is missing or empty', () => {
    expect(ejercicioCompleto(ejercicio())).toBe(true)
    for (const campo of CAMPOS_EJERCICIO) {
      expect(ejercicioCompleto(ejercicio({ [campo]: campo === 'dias' ? [] : '' })), campo).toBe(false)
    }
    expect(ejercicioCompleto({})).toBe(false)
  })
})

describe('the plan becomes cards — Manual §6', () => {
  const respuestas = {
    'FIS-PLAN-02': ['SENTARSE_PARARSE', 'MARCHA_PASILLO'],
    'FIS-PLAN-04': ['MAREO', 'NEGATIVA'],
    [clavePlan03('SENTARSE_PARARSE')]: ejercicio(),
    [clavePlan03('MARCHA_PASILLO')]: ejercicio({ series: 2, repeticiones: 10, turno: 'VESPERTINO' }),
  }
  const PLAN04 = F01.bloques.find((b) => b.clave === 'PLAN').reactivos.find((r) => r.id === 'FIS-PLAN-04')
  const opts = {
    opciones: PLAN02.opciones,
    opcionesAlarma: PLAN04.opciones,
    especialista: 'Dr. Patricia',
    fecha: '2026-08-05',
    ahora: 1000,
  }

  it('titles the card exactly as the booklet’s example does', () => {
    // «Nombre de la tarea, por ejemplo "Sentarse y pararse, 3 series de 8"»
    const { tarjetas } = generarTarjetas(respuestas, opts)
    expect(tarjetas[0].titulo.es).toBe('Sentarse-pararse, 3 series de 8')
    expect(tarjetas[1].titulo.es).toBe('Marcha en pasillo, 2 series de 10')
  })

  it('lists the alarm signals with their labels, not their raw keys', () => {
    const { tarjetas } = generarTarjetas(respuestas, opts)
    expect(tarjetas[0].senalesAlarma).toEqual([
      { valor: 'MAREO', label: { es: 'Mareo', en: 'Dizziness' } },
      { valor: 'NEGATIVA', label: { es: 'Negativa del residente', en: 'Resident refusal' } },
    ])
  })

  it('carries the five published elements of the card', () => {
    const { tarjetas } = generarTarjetas(respuestas, opts)
    const tj = tarjetas[0]
    expect(tj.titulo.es).toBeTruthy() // Título
    // Quién la indicó — «Especialista y fecha»; `formato` is our addition and
    // carries its own flag so the screen can mark it.
    expect(tj.indicadoPor).toEqual({
      formato: 'F-01',
      formatoNuestro: true,
      especialista: 'Dr. Patricia',
      fecha: '2026-08-05',
    })
    expect(tj.video).toBeNull() // Cómo se hace — the slot exists, the catalog does not
    expect(tj.senalDetener).toBe('dolor mayor a 5/10') // Cuándo detener
    expect(tj.senalesAlarma.map((x) => x.valor)).toEqual(['MAREO', 'NEGATIVA'])
    expect(tj.marcas).toEqual([]) // Botones — nothing marked yet
  })

  it('refuses to make a card from an incomplete exercise, and names it', () => {
    const r = generarTarjetas(
      { ...respuestas, [clavePlan03('MARCHA_PASILLO')]: ejercicio({ turno: '' }) },
      opts,
    )
    expect(r.tarjetas).toHaveLength(1)
    expect(r.incompletos).toEqual(['MARCHA_PASILLO'])
  })

  it('makes nothing from an empty plan', () => {
    expect(generarTarjetas({}, opts)).toEqual({ tarjetas: [], incompletos: [] })
  })
})

describe('adherence — «Enfermería marca Hecho: suma a la adherencia del plan»', () => {
  it('is executed-over-recorded, with unmarked cards counted apart', () => {
    const tarjetas = [
      tarjetaCon(marca('HECHO'), marca('HECHO'), marca('NO_HECHO', 'DOLOR')),
      tarjetaCon(marca('HECHO')),
      tarjetaCon(), // unmarked — the 24-hour rule's business, not adherence's
    ]
    const a = adherenciaDe(tarjetas)
    expect(a).toMatchObject({ hechas: 3, noHechas: 1, registradas: 4, sinMarcar: 1, pct: 75 })
  })

  it('reports null, not 100 %, when nothing is recorded', () => {
    // No marks is "we do not know", never "perfect adherence".
    expect(adherenciaDe([tarjetaCon()]).pct).toBeNull()
    expect(adherenciaDe([]).pct).toBeNull()
  })
})

describe('the reasons, read back out of the closed catalog', () => {
  it('finds the most frequent non-compliance reason for rule 10', () => {
    const tarjetas = [
      tarjetaCon(marca('NO_HECHO', 'DORMIA'), marca('NO_HECHO', 'RECHAZO')),
      tarjetaCon(marca('NO_HECHO', 'RECHAZO'), marca('HECHO')),
    ]
    const m = motivoMasFrecuente(tarjetas)
    expect(m.motivo).toBe('RECHAZO')
    expect(m.veces).toBe(2)
    expect(m.label.es).toBe('Rechazó')
    expect(motivoMasFrecuente([tarjetaCon(marca('HECHO'))])).toBeNull()
  })

  it('flags «falta de personal» only when repeated — a staffing problem, not clinical', () => {
    expect(faltaPersonalRepetida([tarjetaCon(marca('NO_HECHO', 'FALTA_PERSONAL'))])).toBeNull()
    expect(
      faltaPersonalRepetida([
        tarjetaCon(marca('NO_HECHO', 'FALTA_PERSONAL')),
        tarjetaCon(marca('NO_HECHO', 'FALTA_PERSONAL')),
      ]),
    ).toEqual({ veces: 2 })
  })
})

describe('§8 rule 10 became evaluable with the cards', () => {
  const estadoDe = (contexto) =>
    evaluarDisparos(contexto).find((e) => e.regla.clave === 'ADHERENCIA_60').estado

  it('now counts among the evaluable rules — nine of eleven', () => {
    expect(disparosEvaluables().map((d) => d.clave)).toContain('ADHERENCIA_60')
    expect(disparosEvaluables()).toHaveLength(9)
    expect(DISPAROS_CRUZADOS.filter((d) => d.dispara == null).map((d) => d.clave)).toEqual([
      'PESO_5PCT',
      'DOLOR_4_TRES_DIAS',
    ])
  })

  it('fires under 60 %, stays quiet at 60, and reports SIN_DATOS with no marks', () => {
    expect(estadoDe({ adherencia: { pct: 59.9 } })).toBe('DISPARADA')
    expect(estadoDe({ adherencia: { pct: 60 } })).toBe('NO_DISPARADA')
    expect(estadoDe({ adherencia: null })).toBe('SIN_DATOS')
    expect(estadoDe({})).toBe('SIN_DATOS')
  })
})

describe('el motor genérico de tarjetas — F-02 y F-03', () => {
  // Manual §6: «Cada línea del plan se convierte en una tarjeta». F-01 tenía su
  // motor; los otros formatos publican líneas igual de dirigidas a enfermería.
  const opts = { especialista: 'Lic. Castillo', fecha: '2026-08-07', ahora: 1000 }

  it('F-02: una tarjeta por forma de registro marcada, con la meta del día', () => {
    const { tarjetas } = generarTarjetasDeFormato(
      F02,
      { 'NUT-PLAN-05': 1500, 'NUT-PLAN-05b': ['CADA_RONDA', 'RECORDATORIO_VESPERTINO'] },
      opts,
    )
    expect(tarjetas).toHaveLength(2)
    expect(tarjetas[0].detalles[0]).toMatchObject({ valor: '1500', unidad: 'ml' })
    expect(tarjetas[0].indicadoPor.especialista).toBe('Lic. Castillo')
    expect(tarjetas[0].marcas).toEqual([])
  })

  it('F-02: el registro por comida lleva su cadencia publicada', () => {
    const { tarjetas } = generarTarjetasDeFormato(F02, { 'NUT-PLAN-07': ['PORCENTAJE'] }, opts)
    expect(tarjetas).toHaveLength(1)
    expect(tarjetas[0].cadencia.es).toBe('en cada tiempo de comida')
  })

  it('F-02: la tarjeta de charola NO se convierte en tarea', () => {
    // El cuadernillo la define como «lo que ve cocina y enfermería junto al
    // plato» — informativa. Darle botones Hecho / No hecho sería inventarle una
    // ejecución que nadie publicó.
    const { tarjetas } = generarTarjetasDeFormato(
      F02,
      { 'NUT-PLAN-06': 'Dieta blanda, sin sal', 'NUT-PLAN-06b': ['TEXTURA'] },
      opts,
    )
    expect(tarjetas).toEqual([])
  })

  it('F-03: la actividad significativa lleva su día, hora y acompañante', () => {
    const { tarjetas } = generarTarjetasDeFormato(
      F03,
      { 'PSI-PLAN-02': 'Taller de jardinería', 'PSI-PLAN-02b': 'Martes 10:00', 'PSI-PLAN-02c': 'Voluntaria Ana' },
      opts,
    )
    expect(tarjetas).toHaveLength(1)
    expect(tarjetas[0].titulo.es).toBe('Taller de jardinería')
    expect(tarjetas[0].detalles.map((d) => d.valor)).toEqual(['Martes 10:00', 'Voluntaria Ana'])
  })

  it('F-03: el guion para enfermería NO se convierte en tarea', () => {
    // «Qué decir y qué evitar ante una conducta concreta» es una guía, no algo
    // que se ejecute y se marque.
    const { tarjetas } = generarTarjetasDeFormato(F03, { 'PSI-PLAN-04': 'No confrontar; redirigir' }, opts)
    expect(tarjetas).toEqual([])
  })

  it('F-03: una opción exclusiva no es una tarea', () => {
    // «Nada en particular» es la AUSENCIA de reporte, no un reporte.
    const { tarjetas } = generarTarjetasDeFormato(F03, { 'PSI-PLAN-05': ['NADA'] }, opts)
    expect(tarjetas).toEqual([])
  })

  it('declara la casilla que estos formatos no publican, en vez de copiar la de F-01', () => {
    // «Cuándo detener · Señales de alarma explícitas» existe en la anatomía de
    // F-06, pero ni F-02 ni F-03 publican señales para sus líneas de plan.
    // Rellenarlas con las de fisioterapia sería inventar criterio clínico.
    const { tarjetas } = generarTarjetasDeFormato(F03, { 'PSI-PLAN-03': ['VIDEO_SEMANAL'] }, opts)
    expect(tarjetas[0].senalDetener).toBeNull()
    expect(tarjetas[0].senalesAlarma).toEqual([])
    expect(tarjetas[0].sinSenalDetener.es).toMatch(/no publica señales de alarma/)
  })

  it('reporta la línea obligatoria vacía en vez de generar media tarjeta', () => {
    const r = generarTarjetasDeFormato(F03, {}, opts)
    expect(r.tarjetas).toEqual([])
    expect(r.incompletos).toEqual(['PSI-PLAN-02'])
  })

  it('un formato sin declaración no genera nada', () => {
    expect(generarTarjetasDeFormato(F01, {}, opts).tarjetas).toEqual([])
  })
})
