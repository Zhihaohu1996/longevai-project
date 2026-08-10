/**
 * Scale engine — Módulo 3, Manual §5 «Motor de cálculo».
 *
 * The Manual's rule is that a scale is a versioned object in the master base,
 * "nunca escrito dentro del código de la pantalla": when a scientific society
 * moves a cut-point, you change the record, not the application. Everything in
 * this file is therefore a pure function over a definition object — no imports,
 * no persistence, no React. That is deliberate: in Stage 2 the definitions live
 * as data files the frontend reads; when the backend arrives they become
 * `FixedInput` rows (server/prisma/schema.prisma — key, version, payload,
 * isActive, effectiveFrom, already the right shape) and this same module runs
 * server-side unchanged.
 *
 * A definition carries the nine attributes the Manual lists for SPPB:
 *   clave · version · fuente · idiomaVersionValidada · reactivos · formula
 *   rango · puntosCorte · cambioRelevante · semaforo · disparadores · vigencia · licencia
 *
 * Two invariants the Manual states explicitly and this module enforces:
 *   1. "Modificar la redacción de un reactivo invalida los puntos de corte
 *      publicados" — wording and scoring travel together inside one version.
 *   2. "Las escalas se versionan y se auditan; nunca se editan en el lugar" —
 *      a captured result must record the version it was scored against, so
 *      `computeScore` returns `clave`/`version` for the caller to persist.
 */

/** A response map is `{ [fieldId]: number | null }`, keyed by the field ID
 *  printed in the cuadernillo (FIS-SPPB-03, PSI-GDS-01…). The Manual is
 *  explicit that this identifier IS the database field name. */

/** Items that carry no score (free text, the resident's quote) are excluded
 *  from every total. They still belong to the definition because the form
 *  renders from it. */
const isScored = (item) => item.tipo !== 'TEXT' && item.tipo !== 'QUOTE'

/**
 * The score a stored response is worth.
 *
 * Normally the response IS the score. The exception is an item whose options
 * are distinct answers that happen to score the same — MNA-SF's F reads
 * "IMC menor a 19" and "Alternativa — pantorrilla menor a 31 cm", both worth 0,
 * and a resident is on one path or the other. Those options carry a `clave`,
 * the response stores the clave, and the score is looked up. Storing the bare 0
 * would make the two answers indistinguishable in the record and light up both
 * buttons on screen.
 */
export function scoreOf(item, response) {
  if (response == null) return null
  if (item?.opciones?.some((o) => o.clave)) {
    const o = item.opciones.find((x) => (x.clave ?? x.valor) === response)
    return o ? o.valor : null
  }
  return Number.isNaN(response) ? null : response
}

/** What a control should compare against to know which option is selected. */
export const claveDeOpcion = (o) => o.clave ?? o.valor

/**
 * Where a timed reactivo's raw reading lives, beside its score.
 *
 * F-01 publishes «Se registra el mejor de dos intentos» — se REGISTRA, not
 * "is used to compute". The stopwatch produced both halves and the form kept
 * only the score, so the seconds that gait speed and the 0.8 m/s frailty marker
 * derive from were discarded at save time and could never be re-derived.
 *
 * A sibling key rather than an object value, because computeScore reads the
 * item's own key expecting a number. Mirrors clavePlan03's convention.
 */
export const claveDeLectura = (id) => `${id}::lectura`

/**
 * Sum the responses for a set of field IDs. Returns `null` if any is missing,
 * because a partial subtotal is a clinically misleading number — the Manual
 * requires "no medible" with a recorded reason rather than a silent zero.
 */
function sumOf(fieldIds, responses, byId = {}) {
  let total = 0
  for (const id of fieldIds) {
    const v = scoreOf(byId[id], responses[id])
    if (v == null || Number.isNaN(v)) return null
    total += v
  }
  return total
}

/**
 * Compute a scale total from item responses.
 *
 * Returns the subtotals as well as the headline number: SPPB is reported as
 * equilibrio/marcha/fuerza and a physiotherapist reads the three, not just the
 * 0–12. `missing` lists the scored items still unanswered so the form can
 * block signing (Manual §7.1 — a visit only counts as complete when every
 * mandatory field is filled).
 */
export function computeScore(def, responses = {}) {
  const scored = def.reactivos.filter(isScored)
  const byId = Object.fromEntries(def.reactivos.map((i) => [i.id, i]))
  const missing = scored.filter((i) => scoreOf(i, responses[i.id]) == null).map((i) => i.id)

  const f = def.formula
  let total = null
  const subtotals = {}

  if (f.kind === 'SUM') {
    total = sumOf(f.items ?? scored.map((i) => i.id), responses, byId)
  } else if (f.kind === 'SUM_OF_SUBTOTALS') {
    let running = 0
    let complete = true
    for (const [name, ids] of Object.entries(f.groups)) {
      const s = sumOf(ids, responses, byId)
      subtotals[name] = s
      if (s == null) complete = false
      else running += s
    }
    total = complete ? running : null
  } else if (f.kind === 'REVERSE_SCORED_SUM') {
    // GDS-15: the starred answer scores 1. The definition marks which option
    // value counts, so reversal is data, not a branch in the engine.
    total = sumOf(scored.map((i) => i.id), responses, byId)
  } else {
    throw new Error(`Unknown formula kind: ${f.kind}`)
  }

  return {
    clave: def.clave,
    version: def.version,
    total,
    subtotals,
    missing,
    complete: missing.length === 0,
  }
}

/**
 * The cut-point band a total falls into, or `null` when the total is unknown —
 * or when the instrument has no published strata at all (Lawton). Returning
 * null there is the point: the screen then shows the total and the trend and
 * withholds the verdict, instead of inventing a band.
 */
export function bandFor(def, total) {
  if (total == null || def.puntosCorte == null) return null
  return def.puntosCorte.find((b) => total >= b.min && total <= b.max) ?? null
}

/** Traffic light. The Guide is explicit that this is engine-generated and
 *  "nunca capturado a mano" — it reads off the band, never off an input. */
export function semaphoreFor(def, total) {
  return bandFor(def, total)?.semaforo ?? null
}

/**
 * What this result opens (Manual §5 `disparadores`, Block 4 of every form, and
 * the cross-trigger table of Manual §8). A trigger has exactly one destination:
 * `abre`, another instrument in the catalog, or `abreModulo`, a module or
 * protocol we have not built. Once open the form may not skip it — that gate
 * belongs to the form, not here.
 *
 * Both destinations are carried through. Dropping `abreModulo` (as this did
 * until MNA-SF's densification plan came back with an undefined destination)
 * silently turns every module trigger into a no-op: the rule fires, the screen
 * gets a reason with nowhere to point, and the specialist is never told what
 * should have opened.
 */
export function triggersFor(def, result) {
  const out = []
  for (const t of def.disparadores ?? []) {
    const value = t.sobre === 'total' ? result.total : result.subtotals?.[t.sobre]
    if (value == null) continue
    const hit =
      (t.op === 'lte' && value <= t.valor) ||
      (t.op === 'gte' && value >= t.valor) ||
      (t.op === 'eq' && value === t.valor)
    if (!hit) continue
    out.push(t.abre ? { abre: t.abre, motivo: t.motivo } : { abreModulo: t.abreModulo, motivo: t.motivo })
  }
  return out
}

/**
 * Change against the previous visit, judged against the published threshold.
 *
 * This is Anexo C, and it is the rule that protects the whole model's
 * credibility: "El sistema nunca reporta 'mejoró' con base en la impresión del
 * profesional. Compara el cambio contra un umbral publicado. Por debajo del
 * umbral, reporta 'estable'." A change smaller than `cambioRelevante` is
 * therefore ESTABLE, never MEJORA — including when it is visibly non-zero.
 *
 * `mayorEsMejor` lives on the definition because direction is a property of the
 * instrument: +2 on SPPB is improvement, +2 on GDS-15 is deterioration.
 */
export function deltaVsPrevious(def, total, previousTotal) {
  if (total == null || previousTotal == null) return { diff: null, veredicto: 'SIN_COMPARACION', sustancial: false }

  const diff = total - previousTotal

  // Anexo C does not publish a threshold for every instrument (FES-I, the
  // loneliness scale). Where none exists we report the raw difference and
  // SIN_UMBRAL — never a verdict. Inventing a cut-off would be precisely the
  // unbacked "mejoró" the Manual forbids.
  if (def.cambioRelevante == null && def.estratoCuentaComoSustancial !== true) {
    return { diff, veredicto: 'SIN_UMBRAL', sustancial: false }
  }

  const magnitude = Math.abs(diff)
  const sustancial = def.cambioRelevante != null && magnitude >= def.cambioRelevante

  // A stratum change counts as substantial on its own for the instruments whose
  // Anexo C row says "N puntos o cambio de estrato de riesgo" (Tinetti, GDS-15).
  const cruzoEstrato =
    def.estratoCuentaComoSustancial === true &&
    bandFor(def, total)?.key !== bandFor(def, previousTotal)?.key

  const relevante = sustancial || cruzoEstrato
  if (!relevante) return { diff, veredicto: 'ESTABLE', sustancial: false }

  const mejoro = def.mayorEsMejor ? diff > 0 : diff < 0
  return { diff, veredicto: mejoro ? 'MEJORA' : 'DETERIORO', sustancial: true }
}

/** Convenience: score, band, semaphore, triggers and delta in one pass. */
export function evaluate(def, responses, previousTotal = null) {
  const result = computeScore(def, responses)
  return {
    ...result,
    banda: bandFor(def, result.total),
    semaforo: semaphoreFor(def, result.total),
    disparadores: triggersFor(def, result),
    delta: deltaVsPrevious(def, result.total, previousTotal),
  }
}
