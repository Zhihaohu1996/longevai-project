/**
 * F-02 §3.1 — the anthropometry the system works out for itself, and the two
 * rules the cuadernillo attaches to it.
 *
 * Pure, like the scale engine and bateria.js, because these are the numbers a
 * family report will quote and a server will one day have to reproduce.
 */

/**
 * NUT-ANT-01 · «Método de obtención del peso». The last option matters:
 *
 *   «Si es estimado, el sistema marca el dato con un asterisco en todas las
 *    gráficas y advierte que puede variar entre 2 y 5 kg, para que no se
 *    interprete como cambio real.»
 *
 * So the method is not decoration — it decides whether a weight change may be
 * read as a change at all.
 */
export const METODOS_PESO = [
  { valor: 'BASCULA_PIE', label: { es: 'Báscula de pie', en: 'Standing scale' }, estimado: false },
  { valor: 'BASCULA_SILLA', label: { es: 'Báscula de silla', en: 'Chair scale' }, estimado: false },
  { valor: 'BASCULA_CAMA', label: { es: 'Báscula de cama', en: 'Bed scale' }, estimado: false },
  { valor: 'FORMULA', label: { es: 'Estimado por fórmula', en: 'Estimated by formula' }, estimado: true },
]

export const INCERTIDUMBRE_ESTIMADO_KG = [2, 5]

export function esPesoEstimado(metodo) {
  return METODOS_PESO.find((m) => m.valor === metodo)?.estimado === true
}

/** IMC = kg / m². Null unless both are present and plausible. */
export function imc(pesoKg, tallaM) {
  const p = Number(pesoKg)
  const t = Number(tallaM)
  if (!Number.isFinite(p) || !Number.isFinite(t) || p <= 0 || t <= 0) return null
  return Math.round((p / (t * t)) * 10) / 10
}

/**
 * NUT-ANT-02 · «Igual o mayor a 31 cm — masa muscular aceptable · Menor a 31 cm
 * — señal de masa muscular baja». One published cut-off, so two bands.
 *
 * `edema` is NUT-ANT-03, and it exists because of a real case: «en abril se
 * registró pantorrilla de 35 cm con la anotación "hinchada" y luego 31 cm en
 * mayo. Sin este campo, el sistema leería una pérdida de 4 cm de músculo que
 * nunca ocurrió.» With oedema present the measurement is reported but no
 * muscle-mass reading is issued from it.
 */
export const UMBRAL_PANTORRILLA_CM = 31

export function interpretacionPantorrilla(cm, edema = 'NO') {
  const v = Number(cm)
  if (!Number.isFinite(v) || v <= 0) return null
  if (edema && edema !== 'NO') {
    return {
      key: 'NO_INTERPRETABLE',
      semaforo: null,
      label: {
        es: 'No interpretable como masa muscular — hay edema declarado',
        en: 'Not interpretable as muscle mass — oedema declared',
      },
    }
  }
  return v >= UMBRAL_PANTORRILLA_CM
    ? { key: 'ACEPTABLE', semaforo: 'GREEN', label: { es: 'Masa muscular aceptable', en: 'Acceptable muscle mass' } }
    : { key: 'BAJA', semaforo: 'AMBER', label: { es: 'Señal de masa muscular baja', en: 'Sign of low muscle mass' } }
}

/**
 * The weight alerts, published twice and identically: F-02 Bloque 1 («pérdida
 * mayor a 5 % en 3 meses o 10 % en 6 meses») and Anexo C («peso — 5 % en 3
 * meses, alerta si es pérdida»).
 *
 * Both are LOSS thresholds. Gaining 6 % in three months is not this alert, and
 * the sign check is what keeps the system from reporting a recovering resident
 * as a red flag.
 */
export const ALERTAS_PESO = [
  { meses: 3, pct: 5 },
  { meses: 6, pct: 10 },
]

/** Percentage change from a previous weight. Negative means loss. */
export function variacionPeso(actualKg, previoKg) {
  const a = Number(actualKg)
  const p = Number(previoKg)
  if (!Number.isFinite(a) || !Number.isFinite(p) || p <= 0) return null
  return Math.round(((a - p) / p) * 1000) / 10
}

/**
 * Whether a change over a window trips a published alert. `pct` is signed, so
 * a gain never trips it.
 */
export function alertaPeso(pct, meses) {
  if (pct == null || pct >= 0) return null
  const regla = ALERTAS_PESO.find((r) => r.meses === meses)
  if (!regla) return null
  return Math.abs(pct) >= regla.pct ? { ...regla, pct, semaforo: 'RED' } : null
}

/**
 * Anexo C's improvement rule for weight, which is not a scale and so lives
 * here rather than in a scale definition: «Peso — 5 % en 3 meses (alerta si es
 * pérdida)». Below it, "estable"; above it and downwards, an alert.
 */
export function veredictoPeso(pct) {
  if (pct == null) return { veredicto: 'SIN_COMPARACION', sustancial: false }
  // Anexo C prints «±5 %» as the substantial change — reaching it counts,
  // exactly as deltaVsPrevious treats every other threshold (>=, not >).
  //
  // Y ese «alcanzar cuenta» hay que escribirlo a prueba de coma flotante. `pct`
  // sale de una división, así que la pérdida de exactamente 5 % da a veces
  // -4.999999999999999: un barrido de los pesos entre 40 y 120 kg encuentra 301
  // casos en los que la alerta publicada NO se dispararía. 40.4 kg → 38.38 kg es
  // uno. La tolerancia está muy por debajo de la precisión de una báscula, así
  // que no mueve ningún corte real — sólo impide que lo mueva el binario.
  if (Math.abs(pct) + 1e-9 < 5) return { veredicto: 'ESTABLE', sustancial: false, pct }
  return { veredicto: pct < 0 ? 'PERDIDA' : 'GANANCIA', sustancial: true, pct }
}
