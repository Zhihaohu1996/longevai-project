/**
 * Scale catalog — the master base the Manual §5 describes.
 *
 * In Stage 2 the catalog is these data files. When the backend lands, each
 * definition becomes a `FixedInput` row keyed (clave, version) and this module
 * becomes a thin client over `GET /scales/:clave`. Nothing that consumes the
 * catalog needs to change: `getScale()` is the only entry point.
 */

import { SPPB } from './definitions/sppb'
import { TINETTI_POMA } from './definitions/tinetti-poma'
import { FES_I } from './definitions/fes-i'
import { GDS_15, SOLEDAD } from './definitions/gds-15'
import { BARTHEL } from './definitions/barthel'
import { LAWTON } from './definitions/lawton'
import { MNA_SF } from './definitions/mna-sf'
import { SARC_F } from './definitions/sarc-f'
import { EAT_10 } from './definitions/eat-10'

const CATALOG = {
  [SPPB.clave]: SPPB,
  [TINETTI_POMA.clave]: TINETTI_POMA,
  [FES_I.clave]: FES_I,
  [GDS_15.clave]: GDS_15,
  [SOLEDAD.clave]: SOLEDAD,
  [BARTHEL.clave]: BARTHEL,
  [LAWTON.clave]: LAWTON,
  [MNA_SF.clave]: MNA_SF,
  [SARC_F.clave]: SARC_F,
  [EAT_10.clave]: EAT_10,
}

/**
 * The traffic light is an attribute of the scale object in Manual §5 — "regla
 * que traduce el rango a 🟢 🟡 🔴" — but no document publishes the rule for any
 * instrument. Every `semaforo` in this catalog is therefore OUR mapping of the
 * published bands, made conservatively (no band that names a dependence,
 * deficit or risk is painted green). It is surfaced on screen rather than
 * presented as if it came from Dirección, and it is in the Solicitud de
 * Definiciones.
 */
export const SEMAFORO_NO_PUBLICADO = {
  decide: { es: 'Dirección Clínica', en: 'Clinical Direction' },
  nota: {
    es: 'El Manual §5 lista el semáforo como atributo de cada escala pero no publica la regla. Los colores de este catálogo los derivamos de las bandas publicadas y están pendientes de confirmación.',
    en: 'Manual §5 lists the traffic light as an attribute of every scale but never publishes the rule. The colours in this catalog are derived from the published bands and await confirmation.',
  },
}

/**
 * Instruments the specification requires that we have deliberately NOT
 * implemented, and why. This list is not decoration: without it the catalog
 * silently looks complete, and a specialist opening F-02 would not know that
 * MNA-SF is missing for a licensing reason rather than an oversight. The UI
 * renders these as unavailable with the reason visible.
 *
 * Sources: Manual §10 (licence table) and pending decisions 2 and 3.
 */
export const NO_DISPONIBLES = {
  MINI_COG: {
    label: { es: 'Mini-Cog©', en: 'Mini-Cog©' },
    formato: 'F-05',
    motivo: {
      es: 'Requiere permiso para uso en producto comercial',
      en: 'Requires permission for commercial-product use',
    },
  },
  MMSE: {
    label: { es: 'MMSE', en: 'MMSE' },
    formato: 'F-05',
    motivo: {
      es: 'Licencia comercial de pago — el Manual §10 recomienda sustituirlo por MoCA o Mini-Cog (decisión pendiente 3)',
      en: 'Paid commercial licence — Manual §10 recommends replacing it with MoCA or Mini-Cog (pending decision 3)',
    },
  },
  MOCA: {
    label: { es: 'MoCA', en: 'MoCA' },
    formato: 'F-05',
    motivo: {
      es: 'Gratuito pero requiere certificación del aplicador — falta definir quién se certifica',
      en: 'Free but requires rater certification — who gets certified is undefined',
    },
  },
  WHOQOL_BREF: {
    label: { es: 'WHOQOL-BREF', en: 'WHOQOL-BREF' },
    formato: 'F-03',
    motivo: { es: 'Requiere permiso de la OMS', en: 'Requires WHO permission' },
  },
}

/**
 * Instruments whose CONTENT the booklet publishes but whose USE still needs an
 * authorisation (MNA®-SF's written Nestlé permission, EAT-10's commercial
 * confirmation). This is a different situation from NO_DISPONIBLES, and
 * collapsing the two costs real work: MNA-SF sat in NO_DISPONIBLES until we
 * noticed F-02 §3.2 prints all six domains with their option values and says
 * only that the literal wording must come from the official MNA® form.
 *
 * The distinction the code has to hold:
 *   · NO_DISPONIBLES — no content at all, nothing to build (Mini-Cog, MoCA).
 *   · licencia.estado === 'PENDIENTE' — content in hand, use not yet allowed.
 *     The prototype renders it so a specialist can validate the questions in
 *     Stage 2, with a visible notice that it must not be applied to a real
 *     resident until the authorisation arrives.
 */
export function requiereAutorizacion(claveOrDef) {
  const def = typeof claveOrDef === 'string' ? CATALOG[claveOrDef] : claveOrDef
  return def?.licencia?.estado === 'PENDIENTE' ? def.licencia : null
}

/** Every implemented instrument still waiting on a licence decision. */
export function listPendientesDeLicencia() {
  return listScales().filter((s) => s.licencia?.estado === 'PENDIENTE')
}

/** The active definition for a scale, or `undefined` if we do not carry it. */
export function getScale(clave) {
  return CATALOG[clave]
}

/** Every implemented scale. */
export function listScales() {
  return Object.values(CATALOG)
}

/** Why a required scale is absent, if it is one we chose not to implement. */
export function whyUnavailable(clave) {
  return NO_DISPONIBLES[clave] ?? null
}

/**
 * True while any implemented scale still carries the cuadernillo's operational
 * wording instead of the validated Spanish text. Drives the global PROVISIONAL
 * banner — the form must never look definitive while its items are not.
 */
export function catalogIsProvisional() {
  return listScales().some((s) => s.provisional === true)
}

export { SPPB, TINETTI_POMA, FES_I, GDS_15, SOLEDAD, BARTHEL, LAWTON, MNA_SF, SARC_F, EAT_10 }
