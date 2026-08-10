/**
 * Manual §6 — «Motor de planes: del juicio clínico a la tarjeta de enfermería».
 *
 * «El especialista ve al residente entre 2 y 16 veces por ciclo. Enfermería lo
 *  ve más de 300 veces. Por eso el plan no se escribe para el expediente: se
 *  escribe para el turno.»
 *
 * This is Etapa 4 of the §12.2 route — «Módulo de enfermería · En paralelo» —
 * the one stage explicitly meant to be built alongside the pilot, unlike the
 * compliance engine (Etapa 5, after it). The rules here are the published ones;
 * the card store lives in src/data/tarjetas.js and is localStorage because the
 * Manual forbids a backend before Etapa 3 ends.
 *
 * Everything below is transcribed from F-01 and Manual §6. The one thing that
 * is NOT here is the 15-second video: «cómo se hace en video de 15 segundos»
 * needs the institutional catalog, which does not exist and is requested from
 * Dirección Clínica. The card carries the slot and says so.
 */

import { MOTIVOS_NO_HECHO } from './tarjetas'

/**
 * FIS-PLAN-01 — «Protocolo base (el sistema lo propone según el SPPB; el
 * fisioterapeuta lo edita)». The four strata, verbatim from F-01's table.
 *
 * This spent a week declared as "requested from the Clinical Director" — a
 * false blocker: the table is published in full on F-01 page 10. Only the
 * videos are genuinely missing.
 */
export const PROTOCOLOS_SPPB = [
  {
    estrato: [0, 3],
    protocolo: {
      es: 'Movilizaciones pasivas y activo-asistidas, cambios posturales, sedestación progresiva, transferencias asistidas',
      en: 'Passive and active-assisted mobilisations, postural changes, progressive sitting, assisted transfers',
    },
    frecuencia: { es: '2 veces al día, 10 min', en: 'Twice a day, 10 min' },
    quienEjecuta: { es: 'Enfermería', en: 'Nursing' },
  },
  {
    estrato: [4, 6],
    protocolo: {
      es: 'Fuerza de piernas con banda, sentarse-pararse asistido, marcha asistida en pasillo',
      en: 'Leg strength with a band, assisted sit-to-stand, assisted corridor walking',
    },
    frecuencia: { es: '5 días por semana, 15-20 min', en: '5 days a week, 15-20 min' },
    quienEjecuta: { es: 'Enfermería + auxiliar', en: 'Nursing + aide' },
  },
  {
    estrato: [7, 9],
    protocolo: {
      es: 'Progresión de resistencia, equilibrio dinámico, tándem, giros, obstáculos, aumento de distancia',
      en: 'Resistance progression, dynamic balance, tandem, turns, obstacles, increasing distance',
    },
    frecuencia: { es: '3 a 5 días por semana, 25 min', en: '3 to 5 days a week, 25 min' },
    quienEjecuta: { es: 'Enfermería + fisio', en: 'Nursing + physio' },
  },
  {
    estrato: [10, 12],
    protocolo: {
      es: 'Mantenimiento: equilibrio avanzado, escalones, marcha con doble tarea',
      en: 'Maintenance: advanced balance, steps, dual-task walking',
    },
    frecuencia: { es: '3 días por semana, 30 min', en: '3 days a week, 30 min' },
    quienEjecuta: { es: 'Sesión grupal', en: 'Group session' },
  },
]

/** The stratum row the system proposes for a captured SPPB total, or null. */
export function propuestaPorSPPB(total) {
  if (total == null || Number.isNaN(total)) return null
  return PROTOCOLOS_SPPB.find((p) => total >= p.estrato[0] && total <= p.estrato[1]) ?? null
}

/**
 * FIS-PLAN-03 — «Para cada ejercicio, el sistema pide obligatoriamente:
 * Series · Repeticiones · Días de la semana · Turno · Regla de progresión ·
 * Señal para detener». Six fields, all mandatory, per selected exercise.
 */
export const CAMPOS_EJERCICIO = ['series', 'repeticiones', 'dias', 'turno', 'progresion', 'senalDetener']

export function ejercicioCompleto(v = {}) {
  return CAMPOS_EJERCICIO.every((k) => {
    const x = v[k]
    if (Array.isArray(x)) return x.length > 0
    return x != null && String(x).trim() !== ''
  })
}

/** Response key for one exercise's FIS-PLAN-03 sub-form. */
export const clavePlan03 = (ejercicio) => `FIS-PLAN-03:${ejercicio}`

/**
 * Turn the plan captured in Block 6 into nursing cards — Manual §6: «Cada línea
 * del plan se convierte en una tarjeta con: qué hacer, cómo se hace en video de
 * 15 segundos, cuántas series, qué días, qué turno, cómo progresar y cuándo
 * detener.»
 *
 * The card title follows the published example «Sentarse y pararse, 3 series
 * de 8». Only exercises whose six mandatory fields are complete become cards;
 * the incomplete ones are returned by name so the screen can refuse loudly
 * instead of generating a half-card.
 *
 * `ahora` is passed in (milliseconds) so the function stays pure.
 */
export function generarTarjetas(
  respuestas = {},
  { opciones = [], opcionesAlarma = [], especialista = null, fecha = null, ahora = null } = {},
) {
  const seleccion = respuestas['FIS-PLAN-02'] ?? []
  // «Cuándo detener · Señales de alarma explícitas» — the card must SHOW which
  // ones, not refer to them. FIS-PLAN-04 is literally «señales de alarma para
  // que enfermería suspenda la sesión», and the card is where nursing works,
  // so the labels are copied in at generation: a record has to be readable
  // without reaching back into the form that produced it.
  const senalesAlarma = (respuestas['FIS-PLAN-04'] ?? []).map((valor) => ({
    valor,
    label: opcionesAlarma.find((o) => o.valor === valor)?.label ?? { es: valor, en: valor },
  }))
  const tarjetas = []
  const incompletos = []

  for (const ejercicio of seleccion) {
    const v = respuestas[clavePlan03(ejercicio)] ?? {}
    if (!ejercicioCompleto(v)) {
      incompletos.push(ejercicio)
      continue
    }
    const nombre = opciones.find((o) => o.valor === ejercicio)?.label ?? { es: ejercicio, en: ejercicio }
    tarjetas.push({
      id: `${ejercicio}-${ahora ?? 0}`,
      ejercicio,
      // «Título · Nombre de la tarea, por ejemplo "Sentarse y pararse, 3 series de 8"»
      titulo: {
        es: `${nombre.es}, ${v.series} series de ${v.repeticiones}`,
        en: `${nombre.en}, ${v.series} sets of ${v.repeticiones}`,
      },
      // «Quién la indicó · Especialista y fecha». `formato` is ✚ ours — the
      // published content is the specialist and the date — and the screen
      // marks it as such rather than passing it off as part of the anatomy.
      indicadoPor: { formato: 'F-01', formatoNuestro: true, especialista, fecha },
      // «Cómo se hace · Video de 15 segundos o imagen del catálogo institucional»
      // — the slot exists; the catalog does not. Rendered as pending.
      video: null,
      // «Cuándo detener · Señales de alarma explícitas»
      senalDetener: v.senalDetener,
      senalesAlarma,
      dias: v.dias,
      turno: v.turno,
      progresion: v.progresion,
      series: v.series,
      repeticiones: v.repeticiones,
      generadaEn: ahora,
      marcas: [],
    })
  }
  return { tarjetas, incompletos }
}

/**
 * Adherence, from the marks nursing has recorded.
 *
 * «Enfermería marca ✅ Hecho — Suma a la adherencia del plan.» The percentage
 * is executed-over-recorded sessions; unmarked cards are counted separately
 * because "nobody recorded it" and "it was not done" are different facts — the
 * first one is what the 24-hour golden rule exists to catch.
 */
export function adherenciaDe(tarjetas = []) {
  const marcas = tarjetas.flatMap((t) => t.marcas ?? [])
  const hechas = marcas.filter((m) => m.estado === 'HECHO').length
  const noHechas = marcas.filter((m) => m.estado === 'NO_HECHO').length
  const registradas = hechas + noHechas
  return {
    hechas,
    noHechas,
    registradas,
    sinMarcar: tarjetas.filter((t) => (t.marcas ?? []).length === 0).length,
    pct: registradas > 0 ? Math.round((hechas / registradas) * 1000) / 10 : null,
  }
}

/**
 * «Notifica al especialista antes de su siguiente visita, con el motivo más
 * frecuente de incumplimiento» — Manual §8 rule 10's second half. The reasons
 * come from the closed six-value catalog of F-06.
 */
export function motivoMasFrecuente(tarjetas = []) {
  const cuenta = {}
  for (const t of tarjetas) {
    for (const m of t.marcas ?? []) {
      if (m.estado === 'NO_HECHO' && m.motivo) cuenta[m.motivo] = (cuenta[m.motivo] ?? 0) + 1
    }
  }
  const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]
  if (!top) return null
  const label = MOTIVOS_NO_HECHO.find((x) => x.valor === top[0])?.label ?? null
  return { motivo: top[0], veces: top[1], label }
}

/**
 * «Motivo repetido "falta de personal" — Alerta al supervisor de enfermería y
 * al tablero de dirección: es un problema de plantilla, no clínico.» (Manual
 * §6, tabla «Cómo se cierra el circuito».) Repeated means more than once.
 */
export function faltaPersonalRepetida(tarjetas = []) {
  const veces = tarjetas
    .flatMap((t) => t.marcas ?? [])
    .filter((m) => m.estado === 'NO_HECHO' && m.motivo === 'FALTA_PERSONAL').length
  return veces >= 2 ? { veces } : null
}

/* ── el motor genérico, para los formatos que no son F-01 ─────────────────── */

/**
 * «Cada línea del plan se convierte en una tarjeta» — Manual §6, para
 * cualquier formato, no sólo fisioterapia.
 *
 * F-01 tiene su propio generador porque su tarjeta lleva un título que el
 * cuadernillo imprime literalmente («Sentarse y pararse, 3 series de 8») y
 * campos que sólo existen en un ejercicio (series, repeticiones, progresión).
 * F-02 y F-03 publican líneas de plan igual de dirigidas a enfermería —
 * «Registro que se pide a enfermería en cada tiempo de comida», «Qué debe
 * reportar enfermería a diario» — pero con otra forma, así que cada formato
 * declara en su Bloque 6 qué reactivos generan tarjeta y el motor las arma.
 *
 * La anatomía es la que publica F-06 (p.2): Título · Quién la indicó · Cómo se
 * hace · Cuándo detener · Botones. Las casillas que el formato NO publica se
 * declaran vacías con su motivo, nunca se rellenan por analogía con F-01: ni
 * F-02 ni F-03 publican señales de alarma para sus líneas de plan, y ponerles
 * las de fisioterapia sería inventar criterio clínico.
 */
export function generarTarjetasDeFormato(form, respuestas = {}, { especialista = null, fecha = null, ahora = null } = {}) {
  const bloque = form?.bloques?.find((b) => b.clave === 'PLAN')
  const specs = bloque?.generaTarjetas ?? []
  const reactivos = bloque?.reactivos ?? []
  const buscar = (id) => reactivos.find((r) => r.id === id)

  const tarjetas = []
  const incompletos = []

  for (const spec of specs) {
    const fuente = buscar(spec.desde)
    if (!fuente) continue
    const valor = respuestas[spec.desde]

    /** The extra fields the booklet prints beside this plan line. */
    const detalles = (spec.detalle ?? [])
      .map((d) => {
        const r = buscar(d.campo)
        const v = respuestas[d.campo]
        if (v == null || v === '') return null
        return { etiqueta: d.etiqueta ?? r?.texto ?? { es: d.campo, en: d.campo }, valor: String(v), unidad: d.unidad ?? r?.unidad ?? null }
      })
      .filter(Boolean)

    const base = {
      formato: form.clave,
      origen: spec.desde,
      indicadoPor: { formato: form.clave, formatoNuestro: true, especialista, fecha },
      video: null,
      // Ni F-02 ni F-03 publican «señales de alarma» para sus líneas de plan.
      senalDetener: null,
      senalesAlarma: [],
      sinSenalDetener: spec.sinSenalDetener ?? {
        es: 'Este formato no publica señales de alarma para esta línea del plan; el cuadernillo de fisioterapia sí (FIS-PLAN-04). Solicitado a Dirección Clínica.',
        en: 'This format publishes no alarm signals for this plan line; the physiotherapy booklet does (FIS-PLAN-04). Requested from Clinical Direction.',
      },
      cadencia: spec.cadencia ?? null,
      detalles,
      marcas: [],
    }

    if (spec.porOpcion) {
      // Un chip marcado = una tarea. «Nada en particular» y sus hermanas
      // excluyentes no son tareas: son la ausencia de una.
      for (const clave of valor ?? []) {
        const op = fuente.opciones?.find((o) => (o.clave ?? o.valor) === clave)
        if (!op || op.exclusivo) continue
        tarjetas.push({ ...base, id: `${spec.desde}:${clave}-${ahora ?? 0}`, opcion: clave, titulo: op.label })
      }
      continue
    }

    // Una línea de texto libre: la tarea es lo que el especialista escribió.
    const texto = typeof valor === 'string' ? valor.trim() : ''
    if (!texto) {
      if (spec.obligatoria) incompletos.push(spec.desde)
      continue
    }
    tarjetas.push({
      ...base,
      id: `${spec.desde}-${ahora ?? 0}`,
      titulo: { es: texto, en: texto },
      subtitulo: fuente.texto ?? null,
    })
  }

  return { tarjetas, incompletos }
}
