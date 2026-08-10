/**
 * F-06 · «Vista principal: tarjetas del turno» — the rules, as data.
 *
 * The cuadernillo opens F-06 with the sentence that explains why it exists at
 * all: «Sin este formato, los cinco anteriores son documentación sin efecto
 * clínico. El especialista ve al residente entre 2 y 16 veces por ciclo;
 * enfermería lo ve más de 300 veces.»
 *
 * The card surface itself cannot be built yet — it renders tasks produced by a
 * plan engine that does not exist, and a 15-second video from an institutional
 * catalog that does not exist either. The RULES, though, are published in full,
 * and they are what a server will have to enforce, so they live here as pure
 * functions with tests rather than as prose inside a component.
 *
 * Every list and every number below is transcribed. The one judgement call is
 * marked `NUESTRO_RACHA` and surfaced on screen: see alertaPorNoHechas.
 */

/**
 * «Elemento de la tarjeta / Contenido» — the five things a card shows. Fixed
 * and in this order.
 */
export const ANATOMIA_TARJETA = [
  {
    clave: 'TITULO',
    elemento: { es: 'Título', en: 'Title' },
    contenido: {
      es: 'Nombre de la tarea, por ejemplo «Sentarse y pararse, 3 series de 8»',
      en: 'Name of the task, for example "Sit to stand, 3 sets of 8"',
    },
  },
  {
    clave: 'QUIEN',
    elemento: { es: 'Quién la indicó', en: 'Who ordered it' },
    contenido: { es: 'Especialista y fecha', en: 'Specialist and date' },
  },
  {
    clave: 'COMO',
    elemento: { es: 'Cómo se hace', en: 'How it is done' },
    contenido: {
      es: 'Video de 15 segundos o imagen del catálogo institucional',
      en: '15-second video or image from the institutional catalog',
    },
  },
  {
    clave: 'CUANDO_DETENER',
    elemento: { es: 'Cuándo detener', en: 'When to stop' },
    contenido: { es: 'Señales de alarma explícitas', en: 'Explicit warning signs' },
  },
  {
    clave: 'BOTONES',
    elemento: { es: 'Botones', en: 'Buttons' },
    contenido: { es: 'Hecho · No hecho', en: 'Done · Not done' },
  },
]

/**
 * «Si es "No hecho" · Motivo obligatorio del catálogo». Six values, closed.
 *
 * The catalog is what makes the golden rule work: it is the difference between
 * «rechazó» and «falta de personal», and therefore between a clinical decision
 * and a staffing one.
 */
export const MOTIVOS_NO_HECHO = [
  { valor: 'RECHAZO', label: { es: 'Rechazó', en: 'Refused' } },
  { valor: 'DORMIA', label: { es: 'Dormía', en: 'Was asleep' } },
  { valor: 'AUSENTE_CONSULTA', label: { es: 'Ausente por consulta', en: 'Away at an appointment' } },
  { valor: 'DOLOR', label: { es: 'Dolor', en: 'Pain' } },
  { valor: 'FALTA_PERSONAL', label: { es: 'Falta de personal', en: 'Short-staffed' } },
  { valor: 'OTRO', label: { es: 'Otro', en: 'Other' } },
]

export const ESTADOS_TARJETA = ['SIN_MARCAR', 'HECHO', 'NO_HECHO']

/** A "no hecho" without its reason is not a complete mark. */
export function marcaCompleta(marca) {
  if (!marca || !marca.estado || marca.estado === 'SIN_MARCAR') return false
  if (marca.estado !== 'NO_HECHO') return true
  return MOTIVOS_NO_HECHO.some((m) => m.valor === marca.motivo)
}

/** «Regla de oro: ninguna tarjeta queda sin marcar más de 24 horas.» */
export const HORAS_REGLA_DE_ORO = 24

/**
 * When the card's 24-hour clock last restarted: its most recent complete mark,
 * or its generation if nobody has marked it yet.
 *
 * «Ninguna tarjeta queda sin marcar más de 24 horas», against F-06's cadence
 * of «cada turno, todos los días», is a rolling window — the rule is not
 * satisfied once and forever by a single mark on day one.
 */
export function ultimaMarcaEn(tarjeta) {
  const completas = (tarjeta?.marcas ?? []).filter(marcaCompleta)
  if (completas.length === 0) return tarjeta?.generadaEn ?? null
  return completas.reduce((max, m) => (m.en > max ? m.en : max), completas[0].en)
}

/**
 * Whether a card has broken the golden rule. `ahora` is milliseconds; time is
 * passed in rather than read, so the rule is pure and the same function can
 * run on a server.
 *
 * ⚠ This read `tarjeta.marca` — singular — for a week. The store only ever
 * writes `marcas`, an array, so the check never exonerated anything: every
 * card older than 24 h wore the red badge, including ones marked "Hecho" an
 * hour earlier. The card contradicted itself on screen, next to «4 marcas ·
 * última: hecha». The unit tests passed throughout because they built
 * `{ marca: … }` by hand — a shape production never produces. Tests now build
 * cards through generarTarjetas and mark them through the same helper the UI
 * uses, so a shape mismatch cannot pass again.
 */
export function rompeReglaDeOro(tarjeta, ahora) {
  const desde = ultimaMarcaEn(tarjeta)
  if (desde == null || ahora == null) return false
  const horas = (ahora - desde) / 3_600_000
  return horas > HORAS_REGLA_DE_ORO
}

/** «Tres "no hechas" consecutivas de la misma tarjeta.» */
export const NO_HECHAS_PARA_ALERTA = 3

/**
 * ✚ OURS, and it changes when the alert fires.
 *
 * The booklet says «tres "no hechas" consecutivas de la misma tarjeta» and
 * stops there. It never says what an UNMARKED card sitting between two "no
 * hechas" does to the run, and three readings are defensible: ignore the gap,
 * break the run, or count the gap as a fourth failure. We ignore it — an
 * unmarked card is already caught by the 24-hour rule, and letting it break the
 * run would hide a real streak behind a shift that forgot to record.
 *
 * That is our reading, not Dirección's, so it is declared rather than buried:
 * the screen says so and the Solicitud de Definiciones asks for a ruling.
 */
export const NUESTRO_RACHA = {
  decide: { es: 'Dirección de Enfermería', en: 'Nursing Direction' },
  nota: {
    es: 'El cuadernillo no dice qué pasa cuando entre dos «no hechas» hay una tarjeta sin marcar. Aquí la racha continúa a través del hueco, porque una tarjeta sin marcar ya la atrapa la regla de las 24 horas. Es criterio nuestro y está pendiente de confirmación.',
    en: 'The booklet does not say what happens when an unmarked card sits between two "not done" marks. Here the run continues across the gap, because an unmarked card is already caught by the 24-hour rule. This is our reading and awaits confirmation.',
  },
}

/**
 * Whether a card's history has tripped the automatic alert, which goes «al
 * especialista que la prescribió, antes de su siguiente visita».
 *
 * `historial` is ordered oldest first. A "hecho" in between resets the count —
 * the rule is about a run, not a total. «Así se distingue el fracaso
 * terapéutico del fracaso de ejecución, que exigen decisiones distintas.»
 * For an unmarked entry see NUESTRO_RACHA above.
 */
export function alertaPorNoHechas(historial = []) {
  let racha = 0
  const motivos = []
  for (const m of historial) {
    if (m?.estado === 'NO_HECHO') {
      racha += 1
      motivos.push(m.motivo)
    } else if (m?.estado === 'HECHO') {
      racha = 0
      motivos.length = 0
    }
  }
  if (racha < NO_HECHAS_PARA_ALERTA) return null
  // `atravesoHueco` lets the caller show that the run only holds under our
  // reading, so a specialist acting on the alert knows what it rests on.
  const atravesoHueco = historial.some((m) => m?.estado !== 'HECHO' && m?.estado !== 'NO_HECHO')
  return { racha, motivos: motivos.slice(-racha), atravesoHueco }
}

/**
 * «Cada caída registrada dispara automáticamente…» — the three consequences
 * F-06 publishes for a recorded fall. The same rule appears in the Manual §8
 * cross-trigger table («Registro de una caída»).
 */
export const CONSECUENCIAS_CAIDA = [
  {
    clave: 'FISIO_ANTICIPADA',
    texto: {
      es: 'Valoración anticipada de fisioterapia, sin esperar su semana',
      en: 'Physiotherapy assessment brought forward, without waiting for its week',
    },
  },
  {
    clave: 'REVISION_FARMACOS',
    texto: { es: 'Revisión de fármacos por el médico familiar', en: 'Medication review by the family physician' },
  },
  {
    clave: 'MORNING_BRIEFING',
    texto: { es: 'Entrada al Morning Briefing del día siguiente', en: 'Entry into the next day’s Morning Briefing' },
  },
]

/** «Registro por evento (obligatorio en menos de 1 hora)». */
export const HORAS_REGISTRO_EVENTO = 1
