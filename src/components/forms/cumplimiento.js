/**
 * Manual §7 — «Motor de cumplimiento: que nunca se deje de hacer».
 *
 * «Este es el motor que responde a la exigencia de que ninguna valoración se
 *  omita en el periodo que le corresponde. No depende de que alguien se
 *  acuerde: depende de estados, ventanas y escalamiento.»
 *
 * The engine itself is Etapa 5 of the Manual §12.2 route — «después del
 * piloto» — and it needs persisted assessments, an agenda and a notifier, none
 * of which exist. What DOES exist is the specification: seven states, a window,
 * a six-step escalation calendar, four hard blocks, a closed justification
 * catalog and seven indicators. All of it is transcribed here as data and pure
 * functions, for the same reason the scale engine is: this is what the server
 * will have to run, and it must not be reinvented from prose when that day
 * comes.
 *
 * Nothing below is ours except `DIAS_HABILES_NUESTRO`, which is marked.
 */

/* ── 7.1 · Estados de una valoración ──────────────────────────────────────── */

/**
 * The seven states, with what each means and who sees it. Order is the table's.
 */
export const ESTADOS_VALORACION = [
  {
    clave: 'PROGRAMADA',
    label: { es: 'Programada', en: 'Scheduled' },
    significa: {
      es: 'El sistema la creó al activar el ciclo. Tiene fecha objetivo.',
      en: 'The system created it when the cycle was activated. It has a target date.',
    },
    ve: { es: 'Especialista y Gerontología', en: 'Specialist and Gerontology' },
  },
  {
    clave: 'EN_VENTANA',
    label: { es: 'En ventana', en: 'In window' },
    significa: {
      es: 'Estamos dentro de los días permitidos para realizarla.',
      en: 'We are within the days allowed to carry it out.',
    },
    ve: { es: 'Especialista', en: 'Specialist' },
  },
  {
    clave: 'EN_BORRADOR',
    label: { es: 'En borrador', en: 'Draft' },
    significa: {
      es: 'Se empezó a capturar pero faltan campos obligatorios.',
      en: 'Capture has begun but mandatory fields are missing.',
    },
    ve: { es: 'Especialista', en: 'Specialist' },
  },
  {
    clave: 'CUMPLIDA',
    label: { es: 'Cumplida', en: 'Complete' },
    significa: {
      es: 'Formato firmado, con todos los campos obligatorios y el plan vinculado.',
      en: 'Form signed, with every mandatory field and the plan linked.',
    },
    ve: { es: 'Todos', en: 'Everyone' },
  },
  {
    clave: 'VENCIDA',
    label: { es: 'Vencida', en: 'Overdue' },
    significa: { es: 'Pasó la ventana sin firma.', en: 'The window passed without a signature.' },
    ve: { es: 'Gerontología y Dirección Médica', en: 'Gerontology and Medical Direction' },
  },
  {
    clave: 'JUSTIFICADA',
    label: { es: 'Justificada', en: 'Justified' },
    significa: {
      es: 'No se realizó por causa documentada del catálogo cerrado.',
      en: 'It was not carried out, for a documented cause from the closed catalog.',
    },
    ve: { es: 'Todos, con el motivo visible', en: 'Everyone, with the reason visible' },
  },
  {
    clave: 'REPROGRAMADA',
    label: { es: 'Reprogramada', en: 'Rescheduled' },
    significa: {
      es: 'Se movió dentro del ciclo sin perder la periodicidad.',
      en: 'It was moved within the cycle without losing the periodicity.',
    },
    ve: { es: 'Especialista y Gerontología', en: 'Specialist and Gerontology' },
  },
]

/**
 * «LA REGLA QUE HACE QUE ESTO FUNCIONE» — printed in a box in the Manual, and
 * the reason the whole module is worth building.
 */
export const REGLA_CUMPLIDA = {
  es: 'Una visita NO se marca como cumplida por haber ocurrido. Se marca como cumplida cuando el formato está firmado con todos los campos obligatorios completos. Si esta regla no se programa así, el indicador de cumplimiento medirá asistencia y no calidad, y el sistema volverá al problema actual: visitas que sí sucedieron pero que no dejaron un dato comparable.',
  en: 'A visit is NOT marked complete for having happened. It is marked complete when the form is signed with every mandatory field filled. If the rule is not programmed that way, the compliance indicator will measure attendance rather than quality, and the system will return to the current problem: visits that did happen but left no comparable data.',
}

/* ── 7.2 · Ventana y calendario de alertas ────────────────────────────────── */

/**
 * «Ventana de cumplimiento sugerida: tres días hábiles antes y tres después de
 *  la fecha objetivo. La ventana es un parámetro configurable por
 *  especialidad.»
 *
 * Suggested, not fixed: Manual §12.1 decision 6 leaves the per-specialty window
 * with Dirección Clínica, so this is a default and not a rule.
 */
export const VENTANA_SUGERIDA = {
  habilesAntes: 3,
  habilesDespues: 3,
  configurablePorEspecialidad: true,
  decisionPendiente: {
    numero: 6,
    texto: { es: 'Ventana de cumplimiento por especialidad (se sugieren 3 días hábiles)', en: 'Compliance window per specialty (3 working days suggested)' },
    decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
  },
}

/**
 * ✚ OURS. The Manual says «días hábiles» and never defines them. Monday to
 * Friday is the reading here; the Mexican statutory holidays, and whether the
 * residence observes them, are not published in any of the documents, so a
 * window computed across a holiday will be one day short until Dirección says
 * which calendar governs.
 */
export const DIAS_HABILES_NUESTRO = {
  regla: { es: 'lunes a viernes', en: 'Monday to Friday' },
  decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
  nota: {
    es: 'Ningún documento define qué es un día hábil ni qué días festivos observa la residencia. Aquí se cuentan de lunes a viernes; una ventana que cruce un festivo quedará corta hasta que Dirección fije el calendario.',
    en: 'No document defines a working day or which public holidays the residence observes. Here they are counted Monday to Friday; a window crossing a holiday will be one day short until Direction fixes the calendar.',
  },
}

const DIA_MS = 86_400_000
const esHabil = (fecha) => fecha.getDay() !== 0 && fecha.getDay() !== 6

/** Move `n` working days from a date. Negative `n` goes backwards. */
export function sumarDiasHabiles(fecha, n) {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return null
  const paso = n < 0 ? -1 : 1
  let restantes = Math.abs(n)
  const cursor = new Date(fecha.getTime())
  while (restantes > 0) {
    cursor.setTime(cursor.getTime() + paso * DIA_MS)
    if (esHabil(cursor)) restantes -= 1
  }
  return cursor
}

/** The window around a target date, per §7.2. */
export function ventanaDe(fechaObjetivo, ventana = VENTANA_SUGERIDA) {
  if (!(fechaObjetivo instanceof Date) || Number.isNaN(fechaObjetivo.getTime())) return null
  return {
    desde: sumarDiasHabiles(fechaObjetivo, -ventana.habilesAntes),
    hasta: sumarDiasHabiles(fechaObjetivo, ventana.habilesDespues),
  }
}

/**
 * «Momento / Acción automática / A quién» — the six steps of the escalation
 * calendar, in the table's order.
 */
export const CALENDARIO_ALERTAS = [
  {
    clave: 'D_MENOS_7',
    dias: -7,
    momento: { es: 'D − 7', en: 'D − 7' },
    accion: {
      es: 'Aparece en la agenda del especialista con la lista de residentes por valorar.',
      en: 'It appears in the specialist’s agenda with the list of residents to assess.',
    },
    aQuien: { es: 'Especialista', en: 'Specialist' },
  },
  {
    clave: 'D_MENOS_3',
    dias: -3,
    momento: { es: 'D − 3', en: 'D − 3' },
    accion: {
      es: 'Recordatorio con los formatos precargados listos para abrir.',
      en: 'A reminder with the preloaded forms ready to open.',
    },
    aQuien: { es: 'Especialista', en: 'Specialist' },
  },
  {
    clave: 'D_0',
    dias: 0,
    momento: { es: 'D 0', en: 'D 0' },
    accion: {
      es: 'La visita entra en ventana. Aparece en el Morning Briefing.',
      en: 'The visit enters its window. It appears in the Morning Briefing.',
    },
    aQuien: { es: 'Especialista y equipo', en: 'Specialist and team' },
  },
  {
    clave: 'D_MAS_1',
    dias: 1,
    momento: { es: 'D + 1', en: 'D + 1' },
    accion: { es: 'Cambia a Vencida. Notificación a Gerontología.', en: 'Changes to Overdue. Gerontology is notified.' },
    aQuien: { es: 'Gerontología', en: 'Gerontology' },
  },
  {
    clave: 'D_MAS_3',
    dias: 3,
    momento: { es: 'D + 3', en: 'D + 3' },
    accion: {
      es: 'Escala a Dirección Médica. Se registra incumplimiento del ciclo.',
      en: 'Escalates to Medical Direction. Non-compliance for the cycle is recorded.',
    },
    aQuien: { es: 'Dirección Médica', en: 'Medical Direction' },
  },
  {
    clave: 'D_MAS_7',
    dias: 7,
    momento: { es: 'D + 7', en: 'D + 7' },
    accion: {
      es: 'Aparece en el tablero de dirección como desviación del programa.',
      en: 'It appears on the direction dashboard as a deviation from the programme.',
    },
    aQuien: { es: 'CEO', en: 'CEO' },
  },
]

/**
 * «Este calendario reutiliza el SLA de 72 horas ya definido en la arquitectura
 *  de LongevAI para las alertas clínicas, de modo que el equipo aprende una
 *  sola lógica de escalamiento.»
 */
export const SLA_HORAS = 72

/**
 * The last calendar step reached on a given day, or null before D−7.
 * `hoy` and `fechaObjetivo` are Dates; days are calendar days, not working
 * days — the calendar is stated in plain D±n, only the window says «hábiles».
 */
export function momentoDelCalendario(hoy, fechaObjetivo) {
  if (!(hoy instanceof Date) || !(fechaObjetivo instanceof Date)) return null
  const dias = Math.floor((hoy.getTime() - fechaObjetivo.getTime()) / DIA_MS)
  let actual = null
  for (const paso of CALENDARIO_ALERTAS) if (dias >= paso.dias) actual = paso
  return actual
}

/* ── 7.3 · Bloqueos duros ─────────────────────────────────────────────────── */

export const BLOQUEOS_DUROS = [
  {
    clave: 'SEMANA_2_SIN_VGI',
    texto: {
      es: 'La semana 2 de un ciclo no se abre para ningún especialista si la VGI de la semana 1 no está firmada.',
      en: 'Week 2 of a cycle does not open for any specialist while week 1’s VGI is unsigned.',
    },
  },
  {
    clave: 'CIERRE_SEMANA_16',
    texto: {
      es: 'El cierre de la semana 16 no se puede ejecutar, y el informe a la familia no se genera, si hay valoraciones vencidas sin justificar.',
      en: 'The week-16 closure cannot run, and the family report is not generated, while there are unjustified overdue assessments.',
    },
  },
  {
    clave: 'FIRMA_CAMPOS_Y_PROBLEMA',
    texto: {
      es: 'Una valoración no se puede firmar sin los campos obligatorios ni sin vincularse a un problema del Cuadro de Prioridades.',
      en: 'An assessment cannot be signed without its mandatory fields, nor without being linked to a Cuadro de Prioridades problem.',
    },
  },
  {
    clave: 'JUSTIFICACION_CATALOGO',
    texto: {
      es: 'Una justificación sólo se acepta desde el catálogo cerrado.',
      en: 'A justification is accepted only from the closed catalog.',
    },
  },
]

/**
 * «Una justificación sólo se acepta desde el catálogo cerrado: residente
 *  hospitalizado, residente egresado, rechazo documentado del residente,
 *  incapacidad del profesional, contingencia institucional.» Five values.
 */
export const JUSTIFICACIONES = [
  { clave: 'HOSPITALIZADO', label: { es: 'Residente hospitalizado', en: 'Resident hospitalised' } },
  { clave: 'EGRESADO', label: { es: 'Residente egresado', en: 'Resident discharged' } },
  { clave: 'RECHAZO', label: { es: 'Rechazo documentado del residente', en: 'Documented refusal by the resident' } },
  { clave: 'INCAPACIDAD', label: { es: 'Incapacidad del profesional', en: 'Professional’s sick leave' } },
  { clave: 'CONTINGENCIA', label: { es: 'Contingencia institucional', en: 'Institutional contingency' } },
]

export function justificacionValida(clave) {
  return JUSTIFICACIONES.some((j) => j.clave === clave)
}

/* ── 7.4 · Indicadores de cumplimiento ────────────────────────────────────── */

/**
 * «Estos siete indicadores son los que hacen auditable el modelo. Son también
 *  los que permiten sostener frente a una familia, o frente a una autoridad,
 *  que el programa se ejecutó como se prometió.»
 *
 * None can be measured yet: every one of them counts over signed, persisted
 * assessments. `medible` says so per indicator rather than showing a zero,
 * which would read as a failing score rather than as an absent one.
 */
export const KPIS = [
  {
    clave: 'CUMPLIDAS_EN_VENTANA',
    indicador: { es: 'Valoraciones cumplidas en ventana, por especialista', en: 'Assessments completed within window, per specialist' },
    meta: { es: '95 % o más', en: '95 % or more' },
    frecuencia: { es: 'Mensual', en: 'Monthly' },
    medible: false,
  },
  {
    clave: 'CICLO_COMPLETO',
    indicador: { es: 'Residentes con ciclo completo sin valoración vencida', en: 'Residents with a complete cycle and no overdue assessment' },
    meta: { es: '100 %', en: '100 %' },
    frecuencia: { es: 'Por ciclo', en: 'Per cycle' },
    medible: false,
  },
  {
    clave: 'DIAS_A_FIRMA',
    indicador: { es: 'Días promedio entre fecha objetivo y firma', en: 'Average days between target date and signature' },
    meta: { es: '2 días o menos', en: '2 days or fewer' },
    frecuencia: { es: 'Mensual', en: 'Monthly' },
    medible: false,
  },
  {
    clave: 'FIRMADOS_COMPLETOS',
    indicador: { es: 'Formatos firmados con todos los campos obligatorios', en: 'Forms signed with every mandatory field' },
    meta: { es: '100 %', en: '100 %' },
    frecuencia: { es: 'Mensual', en: 'Monthly' },
    medible: false,
  },
  {
    clave: 'PLANES_VINCULADOS',
    indicador: { es: 'Planes vinculados a un problema de la VGI', en: 'Plans linked to a VGI problem' },
    meta: { es: '100 %', en: '100 %' },
    frecuencia: { es: 'Mensual', en: 'Monthly' },
    medible: false,
  },
  {
    clave: 'ALERTAS_EN_SLA',
    indicador: { es: 'Alertas atendidas dentro del SLA de 72 horas', en: 'Alerts handled within the 72-hour SLA' },
    meta: { es: '95 % o más', en: '95 % or more' },
    frecuencia: { es: 'Mensual', en: 'Monthly' },
    medible: false,
  },
  {
    clave: 'TARJETAS_EN_24H',
    indicador: { es: 'Tarjetas de enfermería marcadas en menos de 24 horas', en: 'Nursing cards marked within 24 hours' },
    meta: { es: '98 % o más', en: '98 % or more' },
    frecuencia: { es: 'Semanal', en: 'Weekly' },
    medible: false,
  },
]

/* ── The state machine ────────────────────────────────────────────────────── */

/**
 * Which of the seven states a valoración is in.
 *
 * The order of the checks is the specification's own priority: a signed form is
 * Cumplida whatever the calendar says, a justified absence outranks the window,
 * and — the rule the Manual boxes — occurrence alone never produces Cumplida.
 * `ocurrio` is accepted precisely so it can be shown to make no difference.
 */
export function estadoDeValoracion({
  firmada = false,
  camposCompletos = false,
  planVinculado = false,
  justificacion = null,
  reprogramada = false,
  capturaIniciada = false,
  hoy = null,
  fechaObjetivo = null,
  ventana = VENTANA_SUGERIDA,
} = {}) {
  // «Se marca como cumplida cuando el formato está firmado con todos los campos
  // obligatorios completos» — and §7.3 adds the link to a Cuadro problem.
  if (firmada && camposCompletos && planVinculado) return 'CUMPLIDA'
  if (justificacion && justificacionValida(justificacion)) return 'JUSTIFICADA'

  const v = fechaObjetivo ? ventanaDe(fechaObjetivo, ventana) : null
  const vencida = v && hoy && hoy.getTime() > v.hasta.getTime()
  if (vencida) return 'VENCIDA'

  if (capturaIniciada) return 'EN_BORRADOR'
  if (reprogramada) return 'REPROGRAMADA'
  if (v && hoy && hoy.getTime() >= v.desde.getTime()) return 'EN_VENTANA'
  return 'PROGRAMADA'
}

/**
 * §7.2 publishes two rules that cannot both hold, and engineering does not get
 * to pick — it declares, like TENSION_TIPO_VISITA in bloque0.js.
 *
 *   «Ventana de cumplimiento sugerida: tres días hábiles antes y tres después
 *    de la fecha objetivo.»            (§7.2, párrafo)
 *   «D+1  Cambia a Vencida. Notificación a Gerontología.»   (§7.2, tabla)
 *
 * A window that runs to D+3 and a state that flips at D+1 contradict each
 * other. estadoValoracion() follows the WINDOW, because the same paragraph
 * calls it «un parámetro configurable por especialidad» — a configurable rule
 * outranks a fixed row of an example timeline. That choice is ours and is on
 * screen; Dirección Clínica settles which one governs.
 */
export const TENSION_VENCIDA = {
  decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
  nota: {
    es: '§7.2 publica una ventana de ±3 días hábiles y, en la misma sección, que en D+1 la valoración «cambia a Vencida». No pueden regir las dos. Aquí se sigue la ventana — el propio texto la declara configurable por especialidad — y la contradicción está solicitada a Dirección Clínica.',
    en: '§7.2 publishes a ±3 working-day window and, in the same section, that at D+1 the assessment «changes to Overdue». Both cannot govern. This follows the window — the text itself calls it configurable per specialty — and the contradiction is with Clinical Direction.',
  },
}

/** Look up a state's published meaning and audience. */
export function estadoInfo(clave) {
  return ESTADOS_VALORACION.find((e) => e.clave === clave) ?? null
}
