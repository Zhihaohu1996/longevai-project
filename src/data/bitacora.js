import { useMemo } from 'react'
import { useDrafts } from './formDrafts'
import { TURNOS_ORDEN } from './turnos'

/**
 * La bitácora de enfermería, leída de las capturas por turno de F-06.
 *
 * Cuatro filas del Bloque 1 de otros formatos declaran como fuente la bitácora
 * diaria de enfermería, y esa bitácora es exactamente F-06: «Líquidos ingeridos
 * al día · Enfermería», «Patrón intestinal · Enfermería» (F-02), «Ánimo
 * observado y calidad del sueño de la semana · Bitácora diaria de enfermería»
 * (F-03) y «Dolor reportado en la semana · Bitácora de enfermería» (F-01).
 * F-06 lleva capturándolas desde que existe; nadie las leía.
 *
 * ⚠ ETAPA 2. Sin backend, la única bitácora que existe son los borradores por
 * turno de este dispositivo. NO son un registro firmado, y las filas que los
 * usan lo dicen: presentar un borrador sin marcar como si fuera expediente
 * sería peor que dejar la fila vacía. Es el mismo camino que ya recorren las
 * tarjetas de enfermería entre el Bloque 6 de un especialista y la pantalla de
 * turno.
 */

/** Una entrada = un turno capturado de un residente. */
export function entradasDeBitacora(borradores = [], residentId = null) {
  if (!residentId) return []
  return borradores
    .filter((d) => d.formClave === 'F-06' && d.residenteId === residentId && d.instancia?.fecha)
    .map((d) => ({ fecha: d.instancia.fecha, turno: d.instancia.turno, r: d.responses ?? {}, savedAt: d.savedAt }))
    .sort((a, b) =>
      a.fecha === b.fecha
        ? TURNOS_ORDEN.indexOf(a.turno) - TURNOS_ORDEN.indexOf(b.turno)
        : a.fecha.localeCompare(b.fecha),
    )
}

export function useBitacora(residentId) {
  const borradores = useDrafts('F-06')
  return useMemo(() => entradasDeBitacora(borradores, residentId), [borradores, residentId])
}

/* ── ventanas ─────────────────────────────────────────────────────────────
 * `ahora` entra como parámetro: estos módulos no llaman al reloj.            */

const DIA_MS = 86_400_000
const fechaLocalDe = (ms) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Los días naturales de la ventana, del más reciente al más antiguo. */
export function diasDeLaVentana(ahora, dias) {
  return Array.from({ length: dias }, (_, i) => fechaLocalDe(ahora - i * DIA_MS))
}

/* ── ENF-DIA-02 → «Líquidos ingeridos al día» ──────────────────────────────
 *
 * El reactivo publica BANDAS, no mililitros: «Menos de 300 ml · 300-600 ml ·
 * 600-900 ml · Más de 900 ml». La fila que las consume publica una alerta en
 * mililitros: «Menos de 1 200 ml al día».
 *
 * Sumar bandas da una BANDA, no una cifra. Tomar el punto medio de cada una
 * para poder sumar produciría un número que enfermería nunca capturó, y lo
 * produciría justo debajo de un umbral clínico. Así que se suman los extremos
 * y el día queda como un intervalo:
 *
 *   · alerta   — el máximo posible del día está por debajo de 1 200
 *   · sin alerta — el mínimo posible ya alcanza 1 200
 *   · indeterminado — el intervalo cruza el umbral, y se dice
 *
 * «Más de 900 ml» no tiene tope superior, así que un turno con esa banda deja
 * el día sin máximo: nunca se puede afirmar que ese día bebió de menos.        */
export const BANDAS_LIQUIDOS = {
  MENOS_300: { min: 0, max: 300 },
  '300_600': { min: 300, max: 600 },
  '600_900': { min: 600, max: 900 },
  MAS_900: { min: 900, max: null },
}
export const UMBRAL_LIQUIDOS_ML = 1200 // F-02 Bloque 1, columna «Alerta automática si…»

export function liquidosPorDia(entradas = []) {
  const porDia = new Map()
  for (const e of entradas) {
    const b = BANDAS_LIQUIDOS[e.r['ENF-DIA-02']]
    if (!b) continue
    const acc = porDia.get(e.fecha) ?? { fecha: e.fecha, min: 0, max: 0, turnos: 0 }
    acc.min += b.min
    acc.max = acc.max == null || b.max == null ? null : acc.max + b.max
    acc.turnos += 1
    porDia.set(e.fecha, acc)
  }
  return [...porDia.values()]
    .map((d) => ({
      ...d,
      // «Menos de 1 200 ml al día», con el umbral alcanzado contando como
      // suficiente — igual que el resto de umbrales publicados.
      veredicto: d.max != null && d.max < UMBRAL_LIQUIDOS_ML ? 'BAJO' : d.min >= UMBRAL_LIQUIDOS_ML ? 'SUFICIENTE' : 'INDETERMINADO',
    }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
}

/* ── ENF-DIA-06 → «Patrón intestinal» ──────────────────────────────────────
 *
 * Alerta publicada: «Más de 3 días sin evacuar». Se cuentan los días naturales
 * consecutivos, desde hoy hacia atrás, en los que hubo captura y NINGÚN turno
 * registró evacuación. Un día sin capturar corta la cuenta en vez de sumarse:
 * no saber si evacuó no es lo mismo que saber que no evacuó, y esa diferencia
 * es la que dispara —o no— una alerta clínica.                                */
export function diasSinEvacuar(entradas = [], ahora = null) {
  if (ahora == null) return { estado: 'SIN_DATOS', dias: null }
  const porDia = new Map()
  for (const e of entradas) {
    const v = e.r['ENF-DIA-06']
    if (!v) continue
    const acc = porDia.get(e.fecha) ?? { evacuo: false }
    if (v !== 'NO_EVACUO') acc.evacuo = true
    porDia.set(e.fecha, acc)
  }
  let dias = 0
  for (const f of diasDeLaVentana(ahora, 14)) {
    const d = porDia.get(f)
    if (!d) break // día sin capturar: la racha no se puede afirmar más allá
    if (d.evacuo) break
    dias += 1
  }
  if (porDia.size === 0) return { estado: 'SIN_DATOS', dias: null }
  return { estado: 'VIVO', dias, alerta: dias > 3, diasConCaptura: porDia.size }
}

/* ── ENF-DIA-03 y 04 → «Ánimo observado y calidad del sueño de la semana» ── */
export function animoYSueno(entradas = [], ahora = null, dias = 7) {
  if (ahora == null) return { estado: 'SIN_DATOS' }
  const ventana = new Set(diasDeLaVentana(ahora, dias))
  const dentro = entradas.filter((e) => ventana.has(e.fecha))
  const cuenta = (campo) => {
    const c = {}
    for (const e of dentro) {
      const v = e.r[campo]
      if (v) c[v] = (c[v] ?? 0) + 1
    }
    return c
  }
  const animo = cuenta('ENF-DIA-03')
  const sueno = cuenta('ENF-DIA-04')
  if (Object.keys(animo).length === 0 && Object.keys(sueno).length === 0) return { estado: 'SIN_DATOS' }
  return { estado: 'VIVO', animo, sueno, turnos: dentro.length, dias }
}

/* ── ENF-DIA-05 → «Dolor reportado en la semana» ───────────────────────────
 * F-01 publica su presentación: «Promedio 0-10».                             */
export function dolorDeLaSemana(entradas = [], ahora = null, dias = 7) {
  if (ahora == null) return { estado: 'SIN_DATOS' }
  const ventana = new Set(diasDeLaVentana(ahora, dias))
  const valores = entradas
    .filter((e) => ventana.has(e.fecha))
    .map((e) => e.r['ENF-DIA-05'])
    .filter((v) => typeof v === 'number' && v >= 0 && v <= 10)
  if (valores.length === 0) return { estado: 'SIN_DATOS' }
  return {
    estado: 'VIVO',
    promedio: valores.reduce((a, b) => a + b, 0) / valores.length,
    maximo: Math.max(...valores),
    tomas: valores.length,
    dias,
  }
}
