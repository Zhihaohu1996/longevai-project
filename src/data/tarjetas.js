import { useSyncExternalStore } from 'react'
import { generarTarjetas, generarTarjetasDeFormato } from '../components/forms/planes'
import { turnoDe, fechaLocal } from './turnos'

export { turnoDe }

/**
 * The nursing-card store — where a specialist's plan lines live once they
 * become «tarjetas de enfermería» (Manual §6), and where nursing's Hecho /
 * No hecho marks accumulate (F-06).
 *
 * ⚠ Stage 2/4 only. Cards live in this browser's localStorage, like the form
 * drafts and for the same reason: Manual §12.2 forbids a backend before the
 * pilot ends. Within one browser this makes the published flow real — the
 * physiotherapist generates cards in F-01 and the nurse sees and marks them in
 * F-06 — but a card does not travel to another device, and nothing notifies
 * anyone. The store's shape is what the server will persist later.
 *
 * Everything that stamps a time lives HERE, in module scope, so components
 * stay pure: the React Compiler forbids Date.now() anywhere render-scoped, and
 * clinically it is right that the record's clock belongs to the store, not to
 * whichever screen happened to call it.
 */

const PREFIX = 'longevai.m3.tarjetas.'

const key = (residenteId) => `${PREFIX}${residenteId ?? 'sin-residente'}`

/* ── snapshot cache, so useSyncExternalStore gets stable references ──────── */

const cache = new Map()
const listeners = new Set()

function snapshot(k) {
  let raw = null
  try {
    raw = localStorage.getItem(k)
  } catch {
    raw = null
  }
  const c = cache.get(k)
  if (c && c.raw === raw) return c.value
  let value = []
  try {
    value = raw ? JSON.parse(raw) : []
  } catch {
    value = []
  }
  cache.set(k, { raw, value })
  return value
}

function write(k, tarjetas) {
  try {
    const raw = JSON.stringify(tarjetas)
    localStorage.setItem(k, raw)
    cache.set(k, { raw, value: tarjetas })
    for (const l of listeners) l()
    return true
  } catch {
    return false
  }
}

function subscribe(cb) {
  listeners.add(cb)
  // Another tab (the nurse's F-06 next to the physio's F-01) writes → the
  // storage event fires here; same-tab writes notify through `listeners`.
  const onStorage = (e) => {
    if (e.key == null || e.key.startsWith(PREFIX)) cb()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

/* ── public API ──────────────────────────────────────────────────────────── */

/** The resident's cards, outside React (rule evaluation, tests). */
export function listTarjetas(residenteId) {
  return snapshot(key(residenteId))
}


/**
 * Turn the plan captured in F-01's Block 6 into this resident's cards, stamped
 * here. Generation REPLACES the set: the plan is the plan of this assessment,
 * and two copies of «Sentarse-pararse» from two button presses would
 * double-count adherence.
 */
/**
 * The LOCAL calendar date. toISOString() is UTC and flips to tomorrow every
 * evening west of Greenwich — exactly the class of date error the Manual's
 * hallazgo 2 exists to kill («las fechas las pone el sistema»), and it put
 * 2026-08-06 on a card generated on the 5th before this was caught on a real
 * machine.
 */
export function generarDesdePlan(residenteId, respuestas, { opciones, opcionesAlarma, especialista }) {
  const ahora = Date.now()
  const r = generarTarjetas(respuestas, {
    opciones,
    opcionesAlarma,
    especialista,
    fecha: fechaLocal(ahora),
    ahora,
  })
  const guardado = write(key(residenteId), r.tarjetas)
  return { ...r, guardado }
}

/**
 * Append one Hecho / No hecho mark, stamped with time and shift.
 *
 * Returns whether it was actually stored. `write` already reported quota and
 * private-mode failures and nobody read the answer: a nurse tapping «Hecho» on
 * a full device saw the card simply not change, with no way to tell a failed
 * write from a slow one. The mark IS the adherence record; losing it silently
 * is the worst outcome this store has.
 */
export function marcarTarjeta(residenteId, tarjetaId, estado, motivo = undefined) {
  const en = Date.now()
  const k = key(residenteId)
  const next = snapshot(k).map((t) =>
    t.id === tarjetaId
      ? { ...t, marcas: [...(t.marcas ?? []), { en, turno: turnoDe(new Date(en).getHours()), estado, motivo }] }
      : t,
  )
  return write(k, next)
}

/** Render-time "now" for the 24-hour badge, fetched via an opaque helper so
 *  components can hold it in state without calling Date.now() themselves. */
export function ahoraMs() {
  return Date.now()
}

/** Cards for one resident, live across tabs and after same-tab writes. */
export function useTarjetas(residenteId) {
  const k = key(residenteId)
  return useSyncExternalStore(subscribe, () => snapshot(k))
}

/**
 * The same store entry point for the formats that are not F-01.
 *
 * Generation REPLACES the resident's card set, exactly as it does for
 * physiotherapy: the plan of this assessment is the plan, and two copies of a
 * line from two button presses would double-count adherence.
 */
export function generarDesdeFormato(residenteId, form, respuestas, { especialista }) {
  const ahora = Date.now()
  const r = generarTarjetasDeFormato(form, respuestas, { especialista, fecha: fechaLocal(ahora), ahora })
  const guardado = write(key(residenteId), r.tarjetas)
  return { ...r, guardado }
}
