import { describe, it, expect } from 'vitest'
import { computeScore, bandFor, semaphoreFor, deltaVsPrevious, evaluate, scoreOf } from './engine'
import {
  getScale,
  listScales,
  whyUnavailable,
  catalogIsProvisional,
  requiereAutorizacion,
  listPendientesDeLicencia,
  NO_DISPONIBLES,
  SEMAFORO_NO_PUBLICADO,
} from './index'
import { claveDeOpcion } from './engine'
import { veredictoVelocidad } from './definitions/sppb'

const answerAll = (def, valor) =>
  Object.fromEntries(def.reactivos.map((i) => [i.id, typeof valor === 'function' ? valor(i) : valor]))

/**
 * Best and worst possible answers — what a form would STORE, which is the
 * option's identity, not its score. Those coincide everywhere except MNA-SF's
 * item F, where two options score 0 and two score 3.
 */
const bestOpt = (i) => i.opciones.reduce((a, b) => (b.valor > a.valor ? b : a))
const worstOpt = (i) => i.opciones.reduce((a, b) => (b.valor < a.valor ? b : a))
const best = (i) => claveDeOpcion(bestOpt(i))
const worst = (i) => claveDeOpcion(worstOpt(i))

describe('catalog integrity', () => {
  // Every check below is an `it.each` over the catalog, so an empty catalog —
  // a broken barrel export, a definition file renamed — would generate zero
  // cases and report the whole block green. Pin the roster explicitly: adding a
  // scale is a deliberate act and updating this line is part of it.
  it('holds exactly the scales the cuadernillos publish', () => {
    expect(listScales().map((s) => s.clave)).toEqual([
      'SPPB', 'TINETTI_POMA', 'FES_I', 'GDS_15', 'SOLEDAD',
      'BARTHEL', 'LAWTON', 'MNA_SF', 'SARC_F', 'EAT_10',
    ])
  })

  it.each(listScales().map((s) => [s.clave, s]))('%s: every item id is unique', (_clave, def) => {
    const ids = def.reactivos.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(listScales().map((s) => [s.clave, s]))('%s: the maximum reachable score equals the declared range', (_clave, def) => {
    // Catches a mis-transcribed option value, which would silently shift every
    // cut-point without any test failing.
    const max = computeScore(def, answerAll(def, best)).total
    const min = computeScore(def, answerAll(def, worst)).total
    expect([min, max]).toEqual(def.rango)
    // And the identity round-trip holds: what the form stores resolves back to
    // the score the range was computed from.
    const conOpciones = def.reactivos.filter((x) => x.opciones)
    // Without this line the round-trip below is only as strong as the filter:
    // a definition whose items stopped carrying `opciones` would iterate zero
    // times and report green, which is the failure mode this whole block exists
    // to catch.
    expect(conOpciones.length, `${def.clave} has no option-based item to round-trip`).toBeGreaterThan(0)
    for (const i of conOpciones) {
      expect(scoreOf(i, best(i)), `${def.clave}/${i.id}`).toBe(bestOpt(i).valor)
    }
  })

  it.each(listScales().map((s) => [s.clave, s]))('%s: cut-points cover every reachable score, with no gap or overlap', (_clave, def) => {
    // A scale may legitimately have no published strata (Lawton) — but then it
    // must say who owes them, so the blank is a declared gap and not an
    // omission. Anything else gets checked band by band.
    if (def.puntosCorte == null) {
      expect(def.puntosCorteNoPublicados?.decide?.es, `${def.clave} has no bands and no owner`).toBeTruthy()
      return
    }
    const sorted = [...def.puntosCorte].sort((a, b) => a.min - b.min)
    expect(sorted[0].min).toBe(def.rango[0])
    expect(sorted[sorted.length - 1].max).toBe(def.rango[1])

    // Barthel only yields multiples of 5, so its published bands (…35, 40…)
    // are stated on that lattice. Checking min === prevMax + 1 would flag a gap
    // at 36-39 that no resident can ever score. Walk the reachable scores
    // instead: every one lands in exactly one band.
    const paso = def.incremento ?? 1
    for (let total = def.rango[0]; total <= def.rango[1]; total += paso) {
      const hits = sorted.filter((b) => total >= b.min && total <= b.max)
      expect(hits.length, `${def.clave}: total ${total} matched ${hits.length} bands`).toBe(1)
    }
  })

  it.each(listScales().map((s) => [s.clave, s]))('%s: declares the traffic light as derived, since no document publishes the rule', (_clave, def) => {
    // Manual §5 names `semaforo` as an attribute but never gives the rule, so
    // every colour here is ours. A scale must either carry colours AND admit
    // they are derived, or carry no colour at all.
    //
    // This used to assert `SEMAFORO_NO_PUBLICADO.decide.es` — a module-level
    // constant, identical for all ten cases and independent of `def`. It could
    // not fail, and under it five scales (SPPB, TINETTI-POMA, FES-I, GDS-15,
    // SOLEDAD) painted 🟢🟡🔴 with no admission the colours were ours.
    const conColor = (def.puntosCorte ?? []).filter((b) => b.semaforo != null)
    if (conColor.length === 0) {
      expect(def.semaforoDerivado, `${def.clave} declares a derived light but paints nothing`).toBeUndefined()
      return
    }
    expect(def.semaforoDerivado, `${def.clave} paints ${conColor.length} band(s) without declaring the rule is ours`).toBe(true)
    expect(SEMAFORO_NO_PUBLICADO.decide.es).toBeTruthy() // and there is an owner to ask
  })

  it.each(listScales().map((s) => [s.clave, s]))('%s: every grouped formula covers exactly its scored items', (_clave, def) => {
    if (def.formula.kind !== 'SUM_OF_SUBTOTALS') return
    const inGroups = Object.values(def.formula.groups).flat().sort()
    const scored = def.reactivos.filter((i) => i.tipo !== 'TEXT' && i.tipo !== 'QUOTE').map((i) => i.id).sort()
    expect(inGroups).toEqual(scored)
  })

  it('every scale-opening trigger points at a scale the catalog actually carries', () => {
    // A trigger either unfolds another instrument (`abre`) or opens a module we
    // have not built yet (`abreModulo`). Only the first kind must resolve; the
    // second is deliberately dangling and is surfaced to the specialist as a
    // pending item rather than silently dropped.
    for (const def of listScales()) {
      for (const t of def.disparadores ?? []) {
        if (!t.abre) continue
        expect(getScale(t.abre), `${def.clave} → ${t.abre}`).toBeDefined()
      }
    }
  })

  it('every trigger declares exactly one destination', () => {
    for (const def of listScales()) {
      for (const t of def.disparadores ?? []) {
        expect(Boolean(t.abre) !== Boolean(t.abreModulo), `${def.clave}: ${JSON.stringify(t)}`).toBe(true)
      }
    }
  })

  it('flags the catalog as provisional while any wording is unvalidated', () => {
    expect(catalogIsProvisional()).toBe(true)
  })
})

describe('Tinetti POMA', () => {
  const T = getScale('TINETTI_POMA')

  it('scores 28 at best and 0 at worst, split 16 balance / 12 gait', () => {
    const r = computeScore(T, answerAll(T, best))
    expect(r.total).toBe(28)
    expect(r.subtotals).toEqual({ equilibrio: 16, marcha: 12 })
  })

  it.each([
    [28, 'BAJO', 'GREEN'],
    [25, 'BAJO', 'GREEN'],
    [24, 'MODERADO', 'AMBER'],
    [19, 'MODERADO', 'AMBER'],
    [18, 'ALTO', 'RED'],
    [0, 'ALTO', 'RED'],
  ])('total %i is %s (%s)', (total, key, semaforo) => {
    expect(bandFor(T, total).key).toBe(key)
    expect(semaphoreFor(T, total)).toBe(semaforo)
  })

  it('treats a stratum crossing as substantial even when the move is 1 point', () => {
    // Anexo C: "3 puntos o cambio de estrato de riesgo". 19 → 18 drops the
    // resident from riesgo moderado into riesgo ALTO.
    expect(deltaVsPrevious(T, 18, 19)).toMatchObject({ diff: -1, veredicto: 'DETERIORO', sustancial: true })
  })

  it('reports ESTABLE for a 2-point move inside the same stratum', () => {
    expect(deltaVsPrevious(T, 21, 23)).toMatchObject({ diff: -2, veredicto: 'ESTABLE', sustancial: false })
  })
})

describe('FES-I corta', () => {
  const F = getScale('FES_I')

  it('scores 7 at least concern and 28 at most', () => {
    expect(computeScore(F, answerAll(F, 1)).total).toBe(7)
    expect(computeScore(F, answerAll(F, 4)).total).toBe(28)
  })

  it('is scored so that a lower total is better', () => {
    expect(F.mayorEsMejor).toBe(false)
    expect(semaphoreFor(F, 7)).toBe('GREEN')
    expect(semaphoreFor(F, 28)).toBe('RED')
  })

  it('refuses to judge improvement — Anexo C publishes no threshold for it', () => {
    // The module's credibility rests on "hay un número y una referencia
    // detrás". With no published minimal change we report the difference and
    // stop; we do not invent a cut-off.
    expect(F.cambioRelevante).toBeNull()
    expect(deltaVsPrevious(F, 12, 20)).toMatchObject({ diff: -8, veredicto: 'SIN_UMBRAL', sustancial: false })
  })
})

describe('unavailable instruments', () => {
  it('names a reason for every instrument we chose not to implement', () => {
    for (const [clave, entry] of Object.entries(NO_DISPONIBLES)) {
      expect(getScale(clave), `${clave} must not be in the active catalog`).toBeUndefined()
      expect(entry.motivo.es.length).toBeGreaterThan(10)
      expect(entry.formato).toMatch(/^F-\d\d$/)
    }
  })

  it('keeps "no content" apart from "content, but not authorised to use it"', () => {
    // MNA-SF spent a week in NO_DISPONIBLES until we read F-02 §3.2, which
    // prints all six domains with their option values. Nothing was missing but
    // Nestlé's written permission to USE it. Mini-Cog is the other case: the
    // booklet never publishes its items, so there is nothing to build.
    expect(whyUnavailable('MNA_SF'), 'MNA-SF is buildable, not unavailable').toBeNull()
    expect(getScale('MNA_SF')).toBeDefined()
    expect(requiereAutorizacion('MNA_SF').titular).toBe('Nestlé')

    expect(getScale('MINI_COG'), 'Mini-Cog has no published content').toBeUndefined()
    expect(whyUnavailable('MINI_COG').motivo.es).toMatch(/permiso/)

    expect(whyUnavailable('SPPB')).toBeNull()
    expect(requiereAutorizacion('SPPB')).toBeNull()
  })

  it('lists every instrument whose use still waits on a licence', () => {
    // Four, not two: FES-I and the loneliness scale have licence terms the
    // Manual §10 table never states, which we recorded as PENDIENTE when we
    // built them and had never surfaced anywhere until this gate existed.
    expect(listPendientesDeLicencia().map((s) => s.clave).sort()).toEqual(['EAT_10', 'FES_I', 'MNA_SF', 'SOLEDAD'])
  })
})

describe('the F-01 conditional chain end to end', () => {
  it('an SPPB of 6 unfolds Tinetti, which then scores on its own version', () => {
    const sppb = evaluate(getScale('SPPB'), {
      'FIS-SPPB-01': 1, 'FIS-SPPB-02': 1, 'FIS-SPPB-03': 2, 'FIS-SPPB-04': 1, 'FIS-SPPB-05': 1,
    })
    expect(sppb.total).toBe(6)
    expect(sppb.disparadores.map((d) => d.abre)).toEqual(['TINETTI_POMA'])

    const T = getScale(sppb.disparadores[0].abre)
    const tin = evaluate(T, answerAll(T, worst))
    expect(tin.total).toBe(0)
    expect(tin.banda.key).toBe('ALTO')
    expect(tin.version).toBe(T.version)
  })
})

describe('Barthel — Anexo A', () => {
  const B = getScale('BARTHEL')

  it('scores 100 at full independence and 0 at total dependence', () => {
    expect(computeScore(B, answerAll(B, best)).total).toBe(100)
    expect(computeScore(B, answerAll(B, worst)).total).toBe(0)
  })

  it('only ever produces multiples of five', () => {
    // Guards the two 15-point items (transfer and mobility): a mis-transcribed
    // option value would break the lattice the published bands sit on.
    for (const i of B.reactivos) for (const o of i.opciones) expect(o.valor % 5).toBe(0)
    expect(B.incremento).toBe(5)
  })

  it.each([
    [100, 'INDEPENDIENTE', 'GREEN'],
    [95, 'LEVE', 'AMBER'],
    [60, 'LEVE', 'AMBER'],
    [55, 'MODERADA', 'AMBER'],
    [40, 'MODERADA', 'AMBER'],
    [35, 'SEVERA', 'RED'],
    [20, 'SEVERA', 'RED'],
    [15, 'TOTAL', 'RED'],
    [0, 'TOTAL', 'RED'],
  ])('total %i is %s (%s)', (total, key, semaforo) => {
    expect(bandFor(B, total).key).toBe(key)
    expect(semaphoreFor(B, total)).toBe(semaforo)
  })

  it('records that Anexo A and F-05 publish different strata for the same instrument', () => {
    // Both come from Direction and they disagree; engineering does not get to
    // pick. Anexo A is applied and the conflict is declared for confirmation.
    expect(B.conflictoPuntosCorte.usados).toBe('Anexo A')
    expect(B.conflictoPuntosCorte.alternativa.fuente).toMatch(/F-05/)
    expect(B.conflictoPuntosCorte.decide.es).toBeTruthy()
  })

  it('uses the Anexo C threshold of 5 points', () => {
    expect(B.cambioRelevante).toBe(5)
    expect(deltaVsPrevious(B, 65, 60)).toMatchObject({ diff: 5, veredicto: 'MEJORA', sustancial: true })
    expect(deltaVsPrevious(B, 60, 60)).toMatchObject({ diff: 0, veredicto: 'ESTABLE', sustancial: false })
  })
})

describe('Lawton-Brody — Anexo B', () => {
  const L = getScale('LAWTON')

  it('scores 8 at most and 0 at least, one point per activity', () => {
    expect(computeScore(L, answerAll(L, best)).total).toBe(8)
    expect(computeScore(L, answerAll(L, worst)).total).toBe(0)
    expect(L.reactivos).toHaveLength(8)
  })

  it('issues no band and no traffic light — no document publishes its strata', () => {
    expect(L.puntosCorte).toBeNull()
    expect(bandFor(L, 4)).toBeNull()
    expect(semaphoreFor(L, 4)).toBeNull()
    expect(L.puntosCorteNoPublicados.decide.es).toBeTruthy()
  })

  it('refuses to judge improvement — Anexo C does not list Lawton', () => {
    expect(deltaVsPrevious(L, 5, 3)).toMatchObject({ diff: 2, veredicto: 'SIN_UMBRAL', sustancial: false })
  })
})

describe('MNA-SF — F-02 §3.2', () => {
  const M = getScale('MNA_SF')

  it('scores 0 to 14 across its six domains', () => {
    expect(M.reactivos).toHaveLength(6)
    expect(computeScore(M, answerAll(M, best)).total).toBe(14)
    expect(computeScore(M, answerAll(M, worst)).total).toBe(0)
  })

  it.each([
    [14, 'NORMAL'],
    [12, 'NORMAL'],
    [11, 'RIESGO'],
    [8, 'RIESGO'],
    [7, 'DESNUTRICION'],
    [0, 'DESNUTRICION'],
  ])('total %i is %s', (total, key) => {
    expect(bandFor(M, total).key).toBe(key)
  })

  it('tells the BMI path apart from the calf path even though both score the same', () => {
    // Item F offers two routes; the record has to say which one was used, or a
    // later reader cannot tell a measured BMI from an estimated calf.
    const F = M.reactivos.find((i) => i.id === 'NUT-MNA-F')
    expect(scoreOf(F, 'IMC_LT19')).toBe(0)
    expect(scoreOf(F, 'PANT_LT31')).toBe(0)
    expect(scoreOf(F, 'IMC_GTE23')).toBe(3)
    expect(scoreOf(F, 'PANT_GTE31')).toBe(3)
    expect(new Set(F.opciones.map(claveDeOpcion)).size).toBe(6)
  })

  it('judges improvement by category change, as Anexo C says, with no point threshold', () => {
    expect(M.cambioRelevante).toBeNull()
    expect(M.estratoCuentaComoSustancial).toBe(true)
    // 11 → 12 is one point but crosses RIESGO into NORMAL.
    expect(deltaVsPrevious(M, 12, 11)).toMatchObject({ diff: 1, veredicto: 'MEJORA', sustancial: true })
    // 8 → 11 is three points inside the same category.
    expect(deltaVsPrevious(M, 11, 8)).toMatchObject({ diff: 3, veredicto: 'ESTABLE', sustancial: false })
  })

  it('opens the densification plan at 11 or less', () => {
    const e = evaluate(M, answerAll(M, worst))
    expect(e.disparadores.map((d) => d.abreModulo ?? d.abre)).toEqual(['PLAN_DENSIFICACION'])
  })
})

describe('SARC-F and EAT-10 — F-02 §3.3 and §3.4', () => {
  const S = getScale('SARC_F')
  const E = getScale('EAT_10')

  it('SARC-F runs 0 to 10 over five questions and suspects sarcopenia at 4', () => {
    expect(S.reactivos).toHaveLength(5)
    // `best`/`worst` here mean highest/lowest option value, not better or worse
    // clinically — SARC-F scores difficulty, so its 10 is the bad end.
    expect(computeScore(S, answerAll(S, worst)).total).toBe(0)
    expect(computeScore(S, answerAll(S, best)).total).toBe(10)
    expect(S.mayorEsMejor).toBe(false)
    expect(bandFor(S, 3).key).toBe('SIN_SOSPECHA')
    expect(bandFor(S, 4).key).toBe('SOSPECHA')
  })

  it('EAT-10 runs 0 to 40 over ten items and screens positive at 3', () => {
    expect(E.reactivos).toHaveLength(10)
    expect(computeScore(E, answerAll(E, 4)).total).toBe(40)
    expect(bandFor(E, 2).key).toBe('NEGATIVO')
    expect(bandFor(E, 3).key).toBe('POSITIVO')
  })

  it('neither invents an improvement threshold — Anexo C lists neither', () => {
    expect(S.cambioRelevante).toBeNull()
    expect(E.cambioRelevante).toBeNull()
    expect(deltaVsPrevious(S, 2, 6)).toMatchObject({ veredicto: 'SIN_UMBRAL' })
    expect(deltaVsPrevious(E, 1, 9)).toMatchObject({ veredicto: 'SIN_UMBRAL' })
  })

  it('carries the two Manual §8 cross-triggers that fire from nutrition', () => {
    expect(evaluate(S, answerAll(S, best)).disparadores[0].abreModulo).toBe('PLAN_PROTEICO')
    expect(evaluate(S, answerAll(S, worst)).disparadores).toEqual([])
    expect(evaluate(E, answerAll(E, 4)).disparadores[0].abreModulo).toBe('PROTOCOLO_DISFAGIA')
  })
})

describe('Manual §10 — licence table, read off the PDF glyph positions', () => {
  // The flat text extraction of that table misaligns its columns: it pairs
  // MNA®-SF with «Uso libre» (which belongs to SARC-F) and «Marca registrada de
  // Nestlé» with MMSE. The true rows, confirmed by glyph coordinates:
  //   SPPB → Uso libre, desarrollada con fondos públicos
  //   Tinetti POMA → Uso libre con citación
  //   SARC-F → Uso libre → Incorporar sin restricción
  //   MNA®-SF → Marca registrada de Nestlé → Solicitar autorización por escrito
  it('gates exactly the instruments the Manual leaves unresolved', () => {
    // EAT-10 «Confirmar antes del lanzamiento», MNA-SF Nestlé's written
    // authorisation, and FES-I + the loneliness scale because §10's table does
    // not list them at all — unknown is not the same as free.
    expect(listPendientesDeLicencia().map((s) => s.clave).sort()).toEqual([
      'EAT_10',
      'FES_I',
      'MNA_SF',
      'SOLEDAD',
    ])
  })

  it('separates a known restriction from an unpublished status', () => {
    // Only the trademark case prohibits use; the rest are cautions. Collapsing
    // them would put a red legal blocker on FES-I, which no document restricts.
    expect(requiereAutorizacion('MNA_SF').tipo).toBe('MARCA_REGISTRADA')
    for (const clave of ['EAT_10', 'FES_I', 'SOLEDAD']) {
      expect(requiereAutorizacion(clave).tipo, clave).toBe('POR_CONFIRMAR')
    }
  })

  it('keeps MNA-SF behind Nestlé’s written authorisation', () => {
    const l = requiereAutorizacion('MNA_SF')
    expect(l).toBeTruthy()
    expect(l.titular).toBe('Nestlé')
  })

  it('does not gate the freely licensed core scales', () => {
    for (const clave of ['SPPB', 'TINETTI_POMA', 'SARC_F', 'BARTHEL', 'LAWTON', 'GDS_15']) {
      expect(requiereAutorizacion(clave), clave).toBeNull()
    }
    expect(getScale('TINETTI_POMA').licencia.tipo).toBe('LIBRE_CON_CITACION')
  })

  it('el SPPB aplica la más restrictiva de las DOS licencias que publica el Manual, y lo declara', () => {
    // Esta aserción decía `licencia.tipo === 'LIBRE'` con el comentario «SPPB
    // carries no citation clause — the document says only "Uso libre,
    // desarrollada con fondos públicos"». Salía de leer sólo el §10. El §5
    // publica la licencia del SPPB otra vez, en el cuadro «Atributo del objeto
    // escala | Ejemplo con SPPB» (p.7, y=439.50), y ahí dice «Uso libre CON
    // CITACIÓN». Dos documentos de Dirección, dos textos.
    const sppb = getScale('SPPB')
    expect(sppb.licencia.tipo).toBe('LIBRE_CON_CITACION')
    // Y el desacuerdo no se resuelve en silencio: se declara, con quién decide.
    expect(sppb.conflictoLicencia.usada).toBe('Manual §5')
    expect(sppb.conflictoLicencia.alternativa.fuente).toMatch(/§10/)
    expect(sppb.conflictoLicencia.decide.es).toBeTruthy()
    expect(sppb.conflictoLicencia.decide.en).toBeTruthy()
    // Declararlo no lo convierte en un bloqueo legal: sigue siendo de uso libre.
    expect(requiereAutorizacion('SPPB')).toBeNull()
  })
})

describe('Anexo C · la velocidad de marcha tiene sus DOS umbrales publicados', () => {
  /**
   * 07_07 p.4, y=240.75 — «Velocidad de marcha 4 m | 0.05 m/s | 0.10 m/s».
   * Es la única fila del Anexo C con dos números, y por eso el veredicto tiene
   * tres tramos: por debajo de 0.05 no hay cambio, de 0.05 a 0.10 hay un cambio
   * pequeño que NO es mejora, y desde 0.10 se reporta como mejora.
   *
   * Antes no existía ninguno de los dos en el catálogo: la velocidad se
   * calculaba y se graficaba, pero no había con qué compararla entre visitas.
   */
  const marcha = getScale('SPPB').reactivos.find((r) => r.id === 'FIS-SPPB-04')
  const d = marcha.derivadas.find((x) => x.clave === 'velocidadMs')

  it('los declara con el valor publicado', () => {
    expect(d.cambioPequeno).toBe(0.05)
    expect(d.cambioRelevante).toBe(0.1)
    expect(d.umbralFragilidad).toBe(0.8) // y conserva el marcador de F-01
  })

  it.each([
    [0.9, 0.87, 'ESTABLE', false],
    [0.9, 0.85, 'PEQUENO_MEJORA', false],   // 0.05 exacto: alcanzar el umbral cuenta
    [0.85, 0.9, 'PEQUENO_DETERIORO', false],
    [1.0, 0.9, 'MEJORA', true],             // 0.10 exacto
    [0.9, 1.05, 'DETERIORO', true],
  ])('%s vs %s → %s', (actual, previa, veredicto, sustancial) => {
    const r = veredictoVelocidad(actual, previa, d)
    expect(r.veredicto).toBe(veredicto)
    expect(r.sustancial).toBe(sustancial)
  })

  it('sin medición previa no inventa un veredicto', () => {
    expect(veredictoVelocidad(0.9, null, d).veredicto).toBe('SIN_COMPARACION')
    expect(veredictoVelocidad(null, 0.9, d).veredicto).toBe('SIN_COMPARACION')
  })

  it('un cambio pequeño NUNCA se reporta como mejora', () => {
    // «Por debajo del umbral, reporta "estable"» — el tramo intermedio es
    // justo el que un umbral único habría convertido en mejora.
    for (const diff of [0.05, 0.06, 0.07, 0.08, 0.09]) {
      const r = veredictoVelocidad(0.8 + diff, 0.8, d)
      expect(r.sustancial, `+${diff}`).toBe(false)
    }
  })
})
