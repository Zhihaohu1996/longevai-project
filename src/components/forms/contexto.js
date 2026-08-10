/**
 * Bloque 1 · Contexto precargado — resolving the published rows against the
 * data the platform really holds.
 *
 * «El especialista NO captura nada de este bloque. Lo lee. Aquí está el ahorro
 *  de tiempo del modelo.» And the Manual is blunt about the stakes: «Si el
 *  módulo se construye sin el Bloque 1, la valoración no cabe en 15 minutos y
 *  el modelo entero deja de ser viable operativamente.»
 *
 * Each `fila` in a form definition names its live source with `vivo`. The
 * resolvers below are pure — the component gathers every hook once and hands
 * the bundle over — so a row that goes live for one form goes live for every
 * form naming the same source, instead of three bespoke panels drifting apart.
 *
 * A resolver returns null when the platform cannot supply the row. Null is not
 * "nothing happened": the row then keeps its published `falta`, which names
 * what is missing and who owns it. «El sistema jamás autocompleta un valor
 * clínico. Precarga contexto, no resultados.»
 *
 * The bundle's shapes are the hooks' real ones, checked against the data layer
 * rather than assumed: `vitalesUltimos` and `escalasUltimas` are objects keyed
 * by type, not arrays; `barthel` is chronological, oldest first.
 */

import { promedioSemanal, diasRegistrados, bandaIngesta } from './ingesta'
import { adherenciaDe } from './planes'
import { fechaDeVital } from '../../data/nursing'
import { variacionPeso, veredictoPeso } from './antropometria'
import { BARTHEL as DEF_BARTHEL, GDS_15 as DEF_GDS } from '../../scales'
import { deltaVsPrevious, bandFor } from '../../scales/engine'
import { liquidosPorDia, diasSinEvacuar, animoYSueno, dolorDeLaSemana } from '../../data/bitacora'

const DIA_MS = 86_400_000

/**
 * The event kinds a row can name that the platform can actually tell apart.
 * Mirrors IncidentType in the schema; every other kind the cuadernillos print
 * (duelo, cirugía, hospitalización, cambio de cuarto) has no type in the model.
 */
export const TIPOS_DE_EVENTO_MODELADOS = ['caida']

/**
 * A window called «los últimos N días» is bounded at BOTH ends. Only checking
 * the far end let a reading stamped in the future pass: its age is negative, so
 * `edad <= N días` was trivially true and a mistyped year turned into «hay toma
 * de esta semana» on the row. A reading that has not happened yet is not a
 * reading of the last seven days, so it does not count as one.
 *
 * NaN (an unparseable date) fails both comparisons, which is the intent: an
 * unreadable stamp is not evidence of a recent measurement.
 */
const dentroDeDias = (iso, dias, ahora) => {
  if (iso == null || ahora == null) return false
  const edad = ahora - new Date(iso).getTime()
  return edad >= 0 && edad <= dias * DIA_MS
}

/**
 * Lo que las cuatro filas de la bitácora de enfermería tienen que decir.
 *
 * Cuatro filas de tres formatos declaran como fuente la bitácora diaria de
 * enfermería, y esa bitácora es F-06, que lleva capturándola desde que existe.
 * Estaban las cuatro como no conectadas.
 *
 * En Etapa 2 lo que hay son los borradores por turno de este dispositivo, no un
 * registro firmado, y por eso las cuatro salen PARCIAL con esta nota: una cifra
 * de enfermería que el especialista lee como expediente y resulta ser un
 * borrador a medias es peor que una fila vacía. Es el mismo camino que ya
 * recorren las tarjetas entre el Bloque 6 de un especialista y la pantalla de
 * turno.
 */
const DE_BORRADOR = {
  es: 'Leído de las capturas por turno de F-06 en este dispositivo: son borradores, no un registro firmado.',
  en: 'Read from F-06’s per-shift captures on this device: they are drafts, not a signed record.',
}

/* ── the resolvers, keyed by the `vivo` a row declares ───────────────────── */

export const FUENTES = {
  /**
   * F-01: «Caídas desde la última visita · Número + fecha + lugar + lesión».
   *
   * The booklet says "since the last visit", but the date of the last F-01 is
   * not knowable while assessments are not persisted. Every recorded fall is
   * shown, and the row says so — a count whose meaning is trustworthy beats a
   * window invented to look precise.
   */
  CAIDAS: ({ incidents = [] }) => {
    const caidas = incidents
      .filter((i) => i.type === 'FALL')
      .slice()
      .sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1))
    // PARCIAL, no VIVO. La fila publica cuatro piezas —«Número + fecha + lugar
    // + lesión»— y la ventana «desde la última visita». De las cuatro tenemos
    // número, fecha y lugar (`Incident.location`); «lesión» no está modelada.
    // Y la ventana es todo el registro, no desde la última visita, porque las
    // valoraciones aún no se persisten.
    //
    // Esto ya lo decía el comentario de arriba y no lo decía la pantalla: la
    // fila salía con punto verde y sin una sola palabra, así que el
    // fisioterapeuta leía un número creyendo que era el de su ventana.
    return {
      estado: 'PARCIAL',
      n: caidas.length,
      items: caidas,
      falta: {
        es: 'Cuenta TODAS las caídas registradas, no las posteriores a la última visita: el corte depende de persistir las valoraciones. Y de las cuatro piezas publicadas falta «lesión», que el registro de eventos no modela.',
        en: 'Counts EVERY recorded fall, not those since the last visit: the cut-off depends on persisting assessments. And of the four published pieces, «injury» is missing — the event registry does not model it.',
      },
    }
  },

  LIQUIDOS_DIA: ({ bitacora = [], ahora = null }) => {
    const dias = liquidosPorDia(bitacora)
    if (dias.length === 0) return null
    void ahora
    return { estado: 'PARCIAL', dias, ultimo: dias[0], falta: DE_BORRADOR }
  },

  PATRON_INTESTINAL: ({ bitacora = [], ahora = null }) => {
    const r = diasSinEvacuar(bitacora, ahora)
    if (r.estado === 'SIN_DATOS') return null
    return { estado: 'PARCIAL', ...r, falta: DE_BORRADOR }
  },

  ANIMO_SUENO: ({ bitacora = [], ahora = null }) => {
    const r = animoYSueno(bitacora, ahora)
    if (r.estado === 'SIN_DATOS') return null
    return { estado: 'PARCIAL', ...r, falta: DE_BORRADOR }
  },

  DOLOR_SEMANA: ({ bitacora = [], ahora = null }) => {
    const r = dolorDeLaSemana(bitacora, ahora)
    if (r.estado === 'SIN_DATOS') return null
    return { estado: 'PARCIAL', ...r, falta: DE_BORRADOR }
  },

  /**
   * F-04's «Eventos registrados», and the rows that name kinds: F-02's
   * «Eventos: caída, cirugía, hospitalización» and F-03's «Eventos: duelo,
   * hospitalización, caída, cambio de cuarto».
   *
   * The model types an incident as FALL / MEDICATION_ERROR / BEHAVIORAL /
   * SKIN_INJURY / ELOPEMENT / OTHER — so «caída» is distinguishable and duelo,
   * cirugía, hospitalización and cambio de cuarto are not. A row that asks for
   * those gets PARCIAL and says which kinds it cannot tell apart; reporting a
   * count as if it answered the question would be the worse failure, because
   * "0 hospitalisations" and "hospitalisations are not recorded" look identical
   * on screen.
   */
  EVENTOS: ({ incidents = [] }, fila = null) => {
    const items = incidents.slice().sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1))
    const sinModelar = (fila?.tipos ?? []).filter((k) => !TIPOS_DE_EVENTO_MODELADOS.includes(k))
    if (sinModelar.length > 0) return { estado: 'PARCIAL', n: items.length, items, sinModelar }
    return { estado: 'VIVO', n: items.length, items }
  },

  /** F-04: «Medicación activa». */
  MEDICACION: ({ medications = [] }) => ({ estado: 'VIVO', n: medications.length, items: medications }),

  /**
   * A drug list the row wants filtered by a class the platform does not hold:
   * F-01's «Fármacos que afectan la marcha» and F-03's «Psicofármacos activos
   * y cambios recientes».
   *
   * PARCIAL, and the distinction matters: the platform holds the list but not
   * the classification, so it hands the specialist the list to read and keeps
   * saying which classification is missing (each row declares its own `falta`).
   * Filtering by a class nobody published would be the system deciding a
   * clinical fact — Medication carries `name` and `doseMg`, nothing else.
   */
  MEDICACION_SIN_CLASIFICAR: ({ medications = [] }) => {
    if (medications.length === 0) return null
    return { estado: 'PARCIAL', n: medications.length, items: medications }
  },

  /**
   * F-02: «Porcentaje de charola consumido · Enfermería, cada tiempo de comida
   * · Alerta automática si el promedio semanal es menor a 75 %». The 75 % cut
   * is published; the split below it is inferred and says so (ingesta.js).
   */
  CHAROLA: ({ meals = [] }) => {
    const promedio = promedioSemanal(meals)
    if (promedio == null) return null
    return { estado: 'VIVO', promedio, dias: diasRegistrados(meals), banda: bandaIngesta(promedio) }
  },

  /**
   * F-02: «Curva de peso de 6 meses · Enfermería (mensual)».
   *
   * PARCIAL on purpose: weight exists as a vital sign, but only the latest
   * reading is exposed — there is no weight series hook — so the row shows the
   * last weight and cannot draw the curve or evaluate the published 5 %/3-month
   * and 10 %/6-month alerts. Those live in antropometria.js, tested, waiting
   * for the series.
   */
  PESO: ({ vitalesUltimos = {}, vitalesSerie = {}, ahora = null }) => {
    const serie = (vitalesSerie.WEIGHT ?? [])
      .filter((v) => v.value != null && dentroDeDias(fechaDeVital(v), 183, ahora))
      .map((v) => ({ fecha: fechaDeVital(v), valor: Number(v.value) }))
    const ultimo = vitalesUltimos.WEIGHT ?? (serie.length ? { value: serie[serie.length - 1].valor, measuredAt: serie[serie.length - 1].fecha } : null)
    if (!ultimo) return null
    // «Pérdida mayor a 5 % en 3 meses» needs a reading comparable to ~3 months
    // back. The ±14-day tolerance around 91 days is ours — the screen shows the
    // two dates compared, so the basis is never hidden.
    let cambio3m = null
    if (serie.length >= 2) {
      const fin = new Date(serie[serie.length - 1].fecha).getTime()
      const base = serie.find((pt) => {
        const dias = (fin - new Date(pt.fecha).getTime()) / DIA_MS
        return dias >= 77 && dias <= 105
      })
      if (base) {
        const pct = variacionPeso(serie[serie.length - 1].valor, base.valor)
        cambio3m = { ...veredictoPeso(pct), desde: base.fecha }
      }
    }
    return { estado: serie.length >= 2 ? 'VIVO' : 'PARCIAL', ultimo, serie, cambio3m }
  },

  /**
   * F-04: «Signos vitales de los últimos 7 días con gráfica». The values come
   * from the latest-per-type map; the 7-day count from the charted series.
   */
  SIGNOS_7D: ({ vitalesUltimos = {}, vitalesSerie = {}, ahora = null }) => {
    const enVentana = Object.values(vitalesSerie)
      .flat()
      .filter((v) => dentroDeDias(fechaDeVital(v), 7, ahora))
    const algo = ['BP_SYSTOLIC', 'HEART_RATE', 'SPO2', 'TEMPERATURE'].some((k) => vitalesUltimos[k])
    if (!algo) return null
    // «con gráfica» — one series per type, inside the published 7-day window.
    // They are NOT one chart: mmHg, bpm, % and °C share no axis, and forcing
    // them onto one would make the shapes lie about each other.
    const series = {}
    let conUnaSolaToma = 0
    for (const [tipo, puntos] of Object.entries(vitalesSerie)) {
      const dentro = (puntos ?? [])
        .filter((v) => dentroDeDias(fechaDeVital(v), 7, ahora) && v.value != null)
        .map((v) => ({ fecha: fechaDeVital(v), valor: Number(v.value) }))
      // One point is a reading, not a trend: a line through it would draw a
      // flat trajectory the record does not support.
      if (dentro.length >= 2) series[tipo] = dentro
      else if (dentro.length === 1) conUnaSolaToma += 1
    }
    /**
     * Los 7 días son parte del dato publicado, no un detalle de la gráfica.
     *
     * La serie sí se acotaba, pero las cifras de arriba salían de
     * `vitalesUltimos`, que es la última toma de cada tipo SIN filtro de fecha.
     * Un residente sin medir en tres semanas mostraba sus cifras de hace tres
     * semanas bajo el rótulo «Signos vitales de los últimos 7 días», y el
     * médico no tenía forma de saberlo: una TA de hace veinte días junto a un
     * encabezado que dice «7 días» no es un dato viejo, es un dato falso.
     *
     * Cada cifra viaja ahora con su fecha y con si cae o no en la ventana; la
     * fila las pinta atenuadas y fechadas cuando están fuera, en vez de
     * esconderlas — el valor sigue siendo información, deja de ser una
     * afirmación sobre esta semana.
     */
    const conVentana = (v) =>
      v == null ? null : { ...v, fecha: fechaDeVital(v), dentro: dentroDeDias(fechaDeVital(v), 7, ahora) }

    return {
      estado: 'VIVO',
      enVentana: enVentana.length,
      series,
      conUnaSolaToma,
      sistolica: conVentana(vitalesUltimos.BP_SYSTOLIC),
      diastolica: conVentana(vitalesUltimos.BP_DIASTOLIC),
      fc: conVentana(vitalesUltimos.HEART_RATE),
      spo2: conVentana(vitalesUltimos.SPO2),
      temp: conVentana(vitalesUltimos.TEMPERATURE),
    }
  },

  /**
   * F-04: «Notas de los otros especialistas desde la última ronda». PARCIAL:
   * the notes exist, the "since the last round" cut-off does not — it needs the
   * previous signed F-04, which is not persisted.
   */
  NOTAS: ({ notes = [] }) => {
    if (notes.length === 0) return null
    return { estado: 'PARCIAL', n: notes.length, items: notes.slice(0, 3) }
  },

  /**
   * F-01: «Adherencia al plan anterior · % de sesiones ejecutadas».
   *
   * Three states, and they are not the same thing: no cards at all (the plan
   * engine has not run for this resident, so the row keeps its published gap),
   * cards with nothing marked (the plan exists and nursing has not recorded
   * yet — «Enfermería marca Hecho: suma a la adherencia del plan», so no marks
   * is "we do not know" and never 0 %), and cards with marks (live).
   */
  ADHERENCIA: ({ tarjetas = [] }) => {
    if (tarjetas.length === 0) return null
    const a = adherenciaDe(tarjetas)
    if (a.pct == null) {
      return {
        estado: 'PARCIAL',
        ...a,
        falta: {
          es: 'El plan ya generó tarjetas; enfermería aún no registra marcas',
          en: 'The plan has produced cards; nursing has not recorded any marks yet',
        },
      }
    }
    return { estado: 'VIVO', ...a }
  },

  /**
   * F-01: «Índice de Barthel actual y cambio · Puntaje /100 con flecha ▲▼».
   *
   * The series arrives chronological, so the last two rows are current and
   * previous. The change is judged by the engine's Anexo C rule rather than by
   * subtraction: «El sistema nunca reporta "mejoró" con base en la impresión
   * del profesional. Compara el cambio contra un umbral publicado. Por debajo
   * del umbral, reporta "estable".» Barthel's published threshold is 5 points,
   * so a +1 is ESTABLE — an up arrow beside it would be the unbacked "mejoró"
   * the Manual forbids.
   */
  BARTHEL: ({ barthel = [] }) => {
    if (barthel.length === 0) return null
    const actual = barthel[barthel.length - 1]
    const previo = barthel[barthel.length - 2] ?? null
    const cambio = deltaVsPrevious(
      DEF_BARTHEL,
      Number(actual.score),
      previo ? Number(previo.score) : null,
    )
    return { estado: 'VIVO', actual, previo, cambio, umbral: DEF_BARTHEL.cambioRelevante }
  },

  /**
   * F-03: «GDS-15 de las visitas anteriores, **con gráfica** · Histórico
   * LongevAI».
   *
   * The chart is not decoration: Anexo C's preamble makes it part of the rule —
   * «Por debajo del umbral, reporta "estable" y muestra la gráfica de
   * tendencia». GDS-15's threshold is «2 puntos o cambio de categoría», and the
   * engine already knows both halves, so the verdict comes from it rather than
   * from subtraction here.
   */
  GDS: ({ gds = [] }) => {
    if (gds.length === 0) return null
    const actual = gds[gds.length - 1]
    const previo = gds[gds.length - 2] ?? null
    return {
      estado: 'VIVO',
      actual,
      previo,
      cambio: deltaVsPrevious(DEF_GDS, Number(actual.score), previo ? Number(previo.score) : null),
      umbral: DEF_GDS.cambioRelevante,
      banda: bandFor(DEF_GDS, Number(actual.score)),
      rango: DEF_GDS.rango,
      // The published cut-off is where the second stratum starts — «0–4 sin
      // depresión · 5–9 probable» — read off the catalog rather than retyped.
      corte: DEF_GDS.puntosCorte?.[1]?.min ?? null,
      serie: gds.map((a) => ({ fecha: a.assessedAt, valor: Number(a.score) })),
    }
  },

}

/**
 * «SPPB ≤ 6 **o hubo al menos una caída en el ciclo**» — the second half of
 * F-01's Bloque 4 trigger for Tinetti POMA.
 *
 * Three answers, and the third is the one that matters: SI, NO, or "we cannot
 * tell". Without an active cycle there is no window to count falls in, and
 * reporting NO would silently withhold a scale the cuadernillo requires. The
 * caller shows that state instead of pretending the condition is false.
 *
 * The window is the cycle itself — «hubo al menos una caída EN EL CICLO» — so
 * it runs from the cycle's start date to today, never from the resident's whole
 * record.
 */
export function caidasEnCiclo({ incidents = null, cycle = null, ahora = null }) {
  if (!cycle?.startDate || incidents == null || ahora == null) {
    return { estado: 'SIN_DATOS', n: null, desde: cycle?.startDate ?? null }
  }
  const desde = new Date(cycle.startDate).getTime()
  if (Number.isNaN(desde)) return { estado: 'SIN_DATOS', n: null, desde: null }

  const dentro = incidents.filter((i) => {
    if (i.type !== 'FALL' || !i.occurredAt) return false
    const t = new Date(i.occurredAt).getTime()
    // A fall stamped in the future is a data error, not a fall that happened.
    return !Number.isNaN(t) && t >= desde && t <= ahora
  })
  return { estado: dentro.length > 0 ? 'SI' : 'NO', n: dentro.length, desde: cycle.startDate, items: dentro }
}

/**
 * Resolve one published row. A row without a `vivo` key, or whose source
 * returns null, keeps the availability the form definition declared.
 */
export function resolverFila(fila, datos) {
  if (!fila?.vivo) return null
  const fuente = FUENTES[fila.vivo]
  if (!fuente) return null
  try {
    // The row is passed too: a row that names which kinds of event it wants can
    // be answered more honestly than one that just asks for "events".
    return fuente(datos, fila) ?? null
  } catch {
    return null
  }
}

/** How many of a block's published rows the platform fills right now. */
export function filasVivas(filas = [], datos = {}) {
  return filas.filter((f) => resolverFila(f, datos) != null).length
}
