/**
 * Bloque 0 · Identificación — «autollenado por el sistema».
 *
 * Named bloque0.js and not identificacion.js: the component beside it is
 * Identificacion.jsx, and on a case-insensitive filesystem the two resolve to
 * the same path — Vite served the logic module for the component import and the
 * page died on a missing default export.
 *
 * The five cuadernillos print the same eight-column table (F-06 has no Bloque
 * 0 at all), so the catalog lives here once instead of in each form:
 *
 *   Residente · Expediente · Ciclo / Semana · Fecha y hora
 *   Profesional · Cédula profesional · Sede · Tipo de visita
 *
 * Guía §1 lists the block's content as «Residente, ciclo, semana, profesional»
 * filled by «Sistema»; Manual §3 lists «Residente, expediente, ciclo, semana,
 * profesional, cédula» with the rule «Solo lectura. Timestamp automático.»
 *
 * ⚠ TENSIÓN ENTRE LOS DOCUMENTOS — «Tipo de visita». The block is declared
 * auto-filled and read-only, but the table prints that field as four
 * checkboxes (☐ Basal ☐ Seguimiento ☐ Cierre ☐ Urgente), and no document says
 * how the system would derive it. Both readings are defensible and the choice
 * is not engineering's, so the field renders as the four published options with
 * the tension stated on screen. See TENSION_TIPO_VISITA.
 *
 * Why this block matters beyond bookkeeping: Manual §2.2 hallazgo 2 («una
 * columna dice "FEBRERO 2020" en un informe de 2026» → «las fechas las pone el
 * sistema, no se escriben») and hallazgo 4 («el informe de un residente varón
 * lo describe como "FEMENINO de 66 años"» → «vienen precargados del Módulo 1 y
 * son de solo lectura»). Auto-filling this block IS the fix for two of the
 * fifteen findings.
 */

/** «Sede · Amatista Life» — printed as a value in the table, not a blank. */
export const SEDE = 'Amatista Life'

/** «Tipo de visita · ☐ Basal ☐ Seguimiento ☐ Cierre ☐ Urgente» */
export const TIPOS_DE_VISITA = [
  { valor: 'BASAL', label: { es: 'Basal', en: 'Baseline' } },
  { valor: 'SEGUIMIENTO', label: { es: 'Seguimiento', en: 'Follow-up' } },
  { valor: 'CIERRE', label: { es: 'Cierre', en: 'Closing' } },
  { valor: 'URGENTE', label: { es: 'Urgente', en: 'Urgent' } },
]

export const TENSION_TIPO_VISITA = {
  decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
  nota: {
    es: 'El bloque se declara «autollenado por el sistema» y de sólo lectura, pero el cuadernillo imprime este campo con cuatro casillas y ningún documento dice cómo lo derivaría el sistema. Se deja capturable y la contradicción está solicitada a Dirección Clínica.',
    en: 'The block is declared "auto-filled by the system" and read-only, yet the booklet prints this field with four checkboxes and no document says how the system would derive it. It is left capturable and the contradiction is requested from Clinical Direction.',
  },
}

/** Where the response for the visit type is stored. */
export const CLAVE_TIPO_VISITA = 'BLOQUE0-TIPO-VISITA'

/**
 * How each published field is obtained today.
 *
 *   'SISTEMA'    — the platform holds it and fills it in.
 *   'PUBLICADO'  — the value is printed in the cuadernillo itself.
 *   'CAPTURA'    — the specialist selects it (see the tension above).
 *   'SIN_MODELAR'— the field exists in the booklet and nowhere in the data
 *                  model; it renders as a declared gap with its owner.
 */
export const CAMPOS_IDENTIFICACION = {
  residente: { origen: 'SISTEMA', fuente: { es: 'Módulo 1', en: 'Module 1' } },
  expediente: {
    origen: 'SIN_MODELAR',
    falta: {
      es: 'El modelo de residente no tiene número de expediente. El Manual §2.2 hallazgo 15 lo pide como identificador único en todos los formatos («la misma residente aparece con iniciales en un documento y con nombre completo en otro»), así que no es un detalle: está solicitado a Dirección.',
      en: 'The resident model has no record number. Manual §2.2 finding 15 asks for it as the single identifier across every form ("the same resident appears with initials in one document and a full name in another"), so it is not a detail: it is requested from Direction.',
    },
  },
  cicloSemana: { origen: 'SISTEMA', fuente: { es: 'Ciclo de 16 semanas', en: '16-week cycle' } },
  fechaHora: { origen: 'SISTEMA', fuente: { es: 'Timestamp automático', en: 'Automatic timestamp' } },
  profesional: { origen: 'SISTEMA', fuente: { es: 'Sesión iniciada', en: 'Signed-in session' } },
  cedula: {
    origen: 'SIN_MODELAR',
    falta: {
      es: 'La cédula profesional no está en el modelo de usuario. F-05 deja pendiente con Dirección y Legal si la firma la exige, y la NOM-004-SSA3-2012 pide nombre completo y firma del profesional en cada nota.',
      en: 'The professional licence number is not in the user model. F-05 leaves it pending with Direction and Legal whether the signature requires it, and NOM-004-SSA3-2012 requires the professional’s full name and signature on every note.',
    },
  },
  sede: { origen: 'PUBLICADO', valor: SEDE },
  tipoVisita: { origen: 'CAPTURA' },
}

/**
 * Resolve the block for one capture. Pure: every input is passed in, including
 * the timestamp, so the same function could run on a server and so the
 * component never touches an impure clock.
 *
 * A field the platform cannot supply resolves to `valor: null` with its
 * declared gap, never to a blank that looks like an oversight.
 */
export function resolverIdentificacion({ residente = null, cycle = null, usuario = null, ahora = null } = {}) {
  const semana = cycle?.currentWeek ?? null
  const ciclo = cycle?.cycleNumber ?? null

  return {
    residente: residente?.name ?? null,
    expediente: null,
    cicloSemana: ciclo != null && semana != null ? `${ciclo} / ${semana}` : null,
    fechaHora: ahora,
    profesional: usuario?.fullName ?? null,
    cedula: null,
    sede: SEDE,
    tipoVisita: null,
  }
}

/** «Fecha y hora» as the record shows it — local, never UTC (hallazgo 2). */
export function fechaHoraLocal(ms, lang = 'es') {
  if (ms == null) return null
  return new Date(ms).toLocaleString(lang === 'en' ? 'en-GB' : 'es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
