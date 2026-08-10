/**
 * The rules F-05 states in prose, as pure functions.
 *
 *   «Regla del sistema: la VGI no se puede firmar si algún campo de este bloque
 *    queda vacío. Si un dato no se puede obtener, se elige "no medible" y se
 *    registra el motivo.»
 *
 * and Manual §7.3, bloqueo duro 3:
 *
 *   «Una valoración no se puede firmar sin los campos obligatorios ni sin
 *    vincularse a un problema del Cuadro de Prioridades.»
 *
 * They live here, away from React, for the same reason the scale engine does:
 * this is the logic the server will have to enforce, and the screen must not be
 * the only place it exists. A gate that only runs in the browser is not a gate.
 */

/** The value stored for one battery row. */
export const VACIO = { puntaje: null, noMedible: false, motivo: '' }

/**
 * Whether a captured score sits inside the instrument's published range.
 * A domain with no published range (Charlson, the drug count) cannot be out of
 * range — we refuse to invent bounds for it.
 */
export function fueraDeRango(dominio, puntaje) {
  if (puntaje == null || dominio.rango == null) return false
  return puntaje < dominio.rango[0] || puntaje > dominio.rango[1]
}

/**
 * Row state. Note that NO_MEDIBLE without a reason is NOT complete: the rule
 * names the reason, and a "no medible" with a blank motive is exactly the
 * silent hole the rule exists to close.
 */
export function estadoDominio(dominio, valor = VACIO) {
  const v = { ...VACIO, ...(valor ?? {}) }
  if (v.noMedible) return v.motivo.trim() ? 'NO_MEDIBLE' : 'FALTA_MOTIVO'
  if (v.puntaje == null || v.puntaje === '') return 'VACIO'
  if (fueraDeRango(dominio, Number(v.puntaje))) return 'FUERA_DE_RANGO'
  return 'CAPTURADO'
}

const COMPLETOS = new Set(['CAPTURADO', 'NO_MEDIBLE'])

/**
 * The completeness gate over the whole battery.
 *
 * A licence-blocked domain (Mini-Cog/MoCA, MNA-SF, Zarit) has no score to
 * capture, so the ONLY way it can ever satisfy the rule is "no medible" with
 * the licence as the reason. That is a real consequence worth stating plainly:
 * as specified today, no VGI can be signed without three "no medible" rows.
 */
export function estadoBateria(dominios = [], respuestas = {}) {
  const filas = dominios.map((d) => ({ id: d.id, dominio: d, estado: estadoDominio(d, respuestas[d.id]) }))
  const pendientes = filas.filter((f) => !COMPLETOS.has(f.estado))
  return {
    filas,
    pendientes,
    completa: pendientes.length === 0,
    capturados: filas.filter((f) => f.estado === 'CAPTURADO').length,
    noMedibles: filas.filter((f) => f.estado === 'NO_MEDIBLE').length,
    // Two different numbers that must not be conflated on screen: how many
    // domains have no capturable instrument at all (a fixed consequence of the
    // pending licences) and how many of those the geriatrician has not yet
    // resolved as "no medible" (progress, which changes as they work).
    bloqueados: filas.filter((f) => f.dominio.bloqueado).length,
    bloqueadosSinResolver: filas.filter((f) => f.dominio.bloqueado && !COMPLETOS.has(f.estado)).length,
  }
}

/* ── Cuadro de Prioridades ──────────────────────────────────────────────── */

export const MAXIMO_PROBLEMAS = 5

export const PROBLEMA_VACIO = {
  problema: '',
  evidencia: '',
  responsable: '',
  corresponsables: [],
  meta: '',
  indicador: '',
  prioridad: null,
}

/**
 * ⚠ OURS, NOT THE CUADERNILLO'S. F-05 marks exactly one column obligatory —
 * «Meta del ciclo · Texto guiado obligatorio». The other four are required here
 * because a priority row without a problem, an owner, an indicator or a rank
 * cannot be acted on, and Manual §7.3 makes the plan link a hard block. But the
 * comment that used to sit here said the booklet marked all five, which is a
 * false attribution: it turns our judgement into Dirección's rule.
 *
 * `EXIGIDOS_POR_NOSOTROS` is what the screen shows so the specialist can tell
 * the two apart, and it is what Dirección is being asked to confirm.
 */
export const OBLIGATORIO_PUBLICADO = ['meta']
export const EXIGIDOS_POR_NOSOTROS = ['problema', 'responsable', 'indicador', 'prioridad']
const OBLIGATORIOS = [...OBLIGATORIO_PUBLICADO, ...EXIGIDOS_POR_NOSOTROS]

export function camposFaltantes(problema = {}) {
  return OBLIGATORIOS.filter((k) => {
    const v = problema[k]
    return v == null || (typeof v === 'string' && !v.trim())
  })
}

export function problemaCompleto(problema) {
  return camposFaltantes(problema).length === 0
}

/**
 * The whole VGI gate. `voz` is GER-VOZ-01, mandatory because the family report
 * "debe abrir con la voz del residente, no con un puntaje".
 */
export function estadoVgi({ dominios = [], respuestas = {}, problemas = [], voz = '' } = {}) {
  const bateria = estadoBateria(dominios, respuestas)
  const llenos = problemas.filter((p) => camposFaltantes(p).length < OBLIGATORIOS.length)
  const completos = llenos.filter(problemaCompleto)

  const motivos = []
  if (!bateria.completa) motivos.push({ clave: 'BATERIA_INCOMPLETA', n: bateria.pendientes.length })
  if (!voz.trim()) motivos.push({ clave: 'SIN_VOZ' })
  if (completos.length === 0) motivos.push({ clave: 'SIN_PROBLEMA' })
  if (llenos.length > completos.length) motivos.push({ clave: 'PROBLEMA_INCOMPLETO', n: llenos.length - completos.length })
  if (problemas.length > MAXIMO_PROBLEMAS) motivos.push({ clave: 'EXCEDE_MAXIMO', n: MAXIMO_PROBLEMAS })

  return { bateria, problemasCompletos: completos.length, motivos, puedeFirmar: motivos.length === 0 }
}

/**
 * «Evidencia · Autollenado con el puntaje» — the one place F-05 asks the system
 * to fill a field, and it fills it from data already captured rather than
 * guessing a clinical value, so it does not collide with "el sistema jamás
 * autocompleta un valor clínico. Precarga contexto, no resultados."
 *
 * Returns the evidence sentence for a chosen indicator, or null when there is
 * nothing captured to build it from.
 */
export function evidenciaDesdePuntaje(dominio, valor, lang = 'es') {
  if (!dominio) return null
  const estado = estadoDominio(dominio, valor)
  const nombre = dominio.instrumento[lang] ?? dominio.instrumento.es
  if (estado === 'NO_MEDIBLE') {
    const motivo = (valor?.motivo ?? '').trim()
    return lang === 'en' ? `${nombre}: not measurable — ${motivo}` : `${nombre}: no medible — ${motivo}`
  }
  if (estado !== 'CAPTURADO') return null
  const n = Number(valor.puntaje)
  const unidad = dominio.unidad ? ` ${dominio.unidad}` : ''
  const rango = dominio.rango ? `/${dominio.rango[1]}` : ''
  return `${nombre}: ${n}${unidad}${dominio.unidad ? '' : rango}`
}
