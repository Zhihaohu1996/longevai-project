import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { instanciaDe, TURNO_LABEL } from './turnos'

/**
 * Draft storage for the Módulo 3 forms.
 *
 * Two capture rules drive this (Guía §2, Manual §4):
 *   "Guardado automático cada 10 segundos."
 *   "Si el especialista intenta salir con campos obligatorios vacíos, el
 *    formato queda en estado «borrador» y aparece en su bandeja como
 *    pendiente, no se pierde."
 *
 * ⚠ Stage 2 only. Drafts live in this browser's localStorage and are never
 * sent anywhere — there is no backend by design at this stage (Manual §12.2
 * recommends not building one before the pilot ends). That also means a draft
 * does not follow the specialist to another device, which the pilot must know.
 * The offline queue with later synchronisation the spec asks for is a separate,
 * much larger piece of work and is NOT what this is.
 */

const PREFIX = 'longevai.m3.draft.'
const AUTOSAVE_MS = 10_000

/**
 * A draft belongs to one capture, and what "one capture" means is the form's
 * published cadence.
 *
 * F-05 and the four specialist formats are per visit, so resident is enough.
 * F-06 declares `instancia: 'TURNO'` because its cadence is «Cada turno, todos
 * los días del ciclo» — without the shift in the key, the evening nurse opened
 * the morning nurse's draft and saved over it, and ENF-DIA-02 «Líquidos totales
 * del turno» silently mixed two shifts into one number.
 */
const key = (formClave, residenteId, instancia = null) => {
  const base = `${PREFIX}${formClave}.${residenteId ?? 'sin-residente'}`
  return instancia ? `${base}.${instancia.fecha}.${instancia.turno}` : base
}

function read(k) {
  try {
    const raw = localStorage.getItem(k)
    return raw ? JSON.parse(raw) : null
  } catch {
    // A corrupt or unreadable draft must not take the form down with it.
    return null
  }
}

/**
 * How many questions actually carry an answer.
 *
 * A draft is «se empezó a capturar» (Manual §7, EN_BORRADOR). Merely opening a
 * format and walking away is not that, so an answerless draft is not one.
 */
export function contarRespuestas(responses = {}) {
  return Object.values(responses).filter(tieneValor).length
}

/**
 * Recursive on purpose: a composite answer such as FIS-PLAN-03's exercise is
 * an object of fields, and an untouched one is `{ series: '', dias: [] }`. A
 * shallow check calls that answered, because an empty array is neither null
 * nor the empty string.
 */
function tieneValor(v) {
  if (v == null || v === '') return false
  if (Array.isArray(v)) return v.some(tieneValor)
  if (typeof v === 'object') return Object.values(v).some(tieneValor)
  return true // 0 and false are answers: SPPB scores 0, a pain scale reads it
}

/**
 * The capture instance a form is on right now, or null when it does not
 * instance. Stamped once when the capture opens rather than read continuously:
 * a nurse who starts at 13:55 and saves at 14:05 is finishing ONE capture, and
 * moving it to the evening shift mid-way would split their work in two.
 */
export function instanciaActual(form, ahoraMs) {
  return form?.instancia === 'TURNO' ? instanciaDe(ahoraMs) : null
}

/** The shift's published label, for the inbox. */
export function etiquetaDeTurno(turno) {
  return TURNO_LABEL[turno] ?? { es: turno, en: turno }
}

/* ── change notification, so the inbox reacts to a save in this tab or another ── */

const listeners = new Set()
let cacheJson = null
let cacheValue = []

function emitir() {
  for (const l of listeners) l()
}

function subscribe(cb) {
  listeners.add(cb)
  // Another tab writing a draft must reach this one's inbox; same-tab writes
  // come through `listeners`, which the storage event never fires for.
  const onStorage = (e) => {
    if (e.key == null || e.key.startsWith(PREFIX)) cb()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

/** Persist and return the save timestamp, or null when nothing was written. */
function persist(k, formClave, residenteId, responses, instancia = null) {
  // An empty draft is noise in the inbox and, worse, a false «pendiente»: it
  // would report capture as begun on a format nobody touched.
  if (contarRespuestas(responses) === 0) {
    try {
      if (localStorage.getItem(k) != null) {
        localStorage.removeItem(k)
        emitir()
      }
    } catch {
      /* nothing readable to clear */
    }
    return null
  }
  try {
    const savedAt = new Date().toISOString()
    localStorage.setItem(k, JSON.stringify({ formClave, residenteId, responses, savedAt, instancia }))
    emitir()
    return savedAt
  } catch {
    // Quota or private-mode failure. The answers stay in memory rather than
    // being cleared; losing a 15-minute assessment is the outcome the spec
    // calls unacceptable.
    return null
  }
}

/**
 * The store surface, separate from the React wrapper.
 *
 * `useFormDraft` is a thin shell over these three; exporting them is what lets
 * a test drive the REAL write path. Before this, every draft test wrote with
 * its own replica of `persist`, so the module's own read/write/discard code —
 * where the resident-crossing bug actually lived — had no coverage at all, and
 * the suite has no DOM to render a hook in.
 */
export function leerBorrador(formClave, residenteId, instancia = null) {
  return read(key(formClave, residenteId, instancia))
}

/** Returns the save timestamp, or null when nothing was written. */
export function guardarBorrador(formClave, residenteId, responses, instancia = null) {
  return persist(key(formClave, residenteId, instancia), formClave, residenteId, responses, instancia)
}

/** Every pending draft, for the specialist's inbox. */
export function listDrafts() {
  const out = []
  let n = 0
  try {
    n = localStorage.length
  } catch {
    return []
  }
  for (let i = 0; i < n; i++) {
    const k = localStorage.key(i)
    if (!k?.startsWith(PREFIX)) continue
    const d = read(k)
    // 'demo' is the dev preview page (FormPreview) — its scratch answers must
    // not surface in a clinician's bandeja as a pending resident.
    if (d?.residenteId === 'demo') continue
    // Drafts written before the empty-draft guard existed are still on disk.
    if (d && contarRespuestas(d.responses) > 0) out.push({ key: k, ...d })
  }
  return out.sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''))
}

/**
 * The specialist's inbox, live. Returns a stable reference while nothing has
 * changed, because useSyncExternalStore compares snapshots by identity and a
 * fresh array every read is an infinite render loop.
 */
export function useDrafts(formClave = null) {
  const todos = useSyncExternalStore(subscribe, () => {
    const lista = listDrafts()
    const json = JSON.stringify(lista)
    if (json !== cacheJson) {
      cacheJson = json
      cacheValue = lista
    }
    return cacheValue
  })
  // Filtering here rather than inside the snapshot keeps one cache serving
  // every caller — «su bandeja» is this specialist's own format.
  return formClave ? todos.filter((d) => d.formClave === formClave) : todos
}

export function discardDraft(formClave, residenteId, instancia = null) {
  try {
    localStorage.removeItem(key(formClave, residenteId, instancia))
    emitir()
  } catch {
    /* already unreachable — nothing to discard */
  }
}

/**
 * Holds a form's answers and persists them every 10 seconds while they change,
 * plus on demand and on unmount.
 */
export function useFormDraft(formClave, residenteId, instancia = null) {
  const k = key(formClave, residenteId, instancia)
  const [responses, setResponses] = useState(() => read(k)?.responses ?? {})
  const [savedAt, setSavedAt] = useState(() => read(k)?.savedAt ?? null)

  // The initializers above run ONCE. Without this reset, switching resident
  // (or shift) kept the previous draft's answers on screen, and the first
  // keystroke merged them into the NEW resident's draft — answers from one
  // clinical record leaking into another. React's sanctioned during-render
  // adjustment: state derived from a prop that changed.
  const [claveActual, setClaveActual] = useState(k)
  if (k !== claveActual) {
    setClaveActual(k)
    const d = read(k)
    setResponses(d?.responses ?? {})
    setSavedAt(d?.savedAt ?? null)
  }

  // The autosave timer must not restart on every keystroke, so it reads the
  // current answers through a ref. Both the write and the read happen inside
  // effects — never during render.
  const latest = useRef(responses)
  const lastWritten = useRef(null)
  useEffect(() => {
    latest.current = responses
  }, [responses])

  /**
   * Another tab (or the same nurse on a second window) saving THIS draft.
   *
   * Deliberately NOT auto-applied: overwriting what someone is typing mid
   * assessment is worse than the staleness it fixes, and merging two answer
   * sets without a rule is inventing clinical data. The conflict is reported
   * and the person decides — `recargar()` takes the stored version.
   */
  const [conflicto, setConflicto] = useState(null)
  useEffect(() => {
    setConflicto(null)
    const onStorage = (e) => {
      if (e.key !== k) return
      const guardado = read(k)
      if (!guardado) return
      const mismo = JSON.stringify(guardado.responses) === JSON.stringify(latest.current)
      setConflicto(mismo ? null : { savedAt: guardado.savedAt })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [k])

  useEffect(() => {
    const flush = () => {
      const json = JSON.stringify(latest.current)
      if (json === lastWritten.current) return
      const iso = guardarBorrador(formClave, residenteId, latest.current, instancia)
      if (iso) {
        lastWritten.current = json
        setSavedAt(iso)
      } else if (contarRespuestas(latest.current) === 0) {
        // Nothing answered: there is deliberately nothing to write, which is
        // settled rather than failed. A quota failure, by contrast, leaves
        // lastWritten alone so the next tick tries again.
        lastWritten.current = json
      }
    }
    const id = setInterval(flush, AUTOSAVE_MS)
    return () => {
      clearInterval(id)
      flush()
    }
    // `instancia` is intentionally NOT a dependency: `k` already encodes it,
    // and the object is rebuilt by the caller every render — depending on it
    // restarted this interval on each keystroke, so the 10-second autosave
    // never fired while someone was typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, formClave, residenteId])

  const set = useCallback((id, valor) => {
    setResponses((r) => ({ ...r, [id]: valor }))
  }, [])

  // Manual save reads the state value directly, so no ref is involved.
  const save = () => {
    const iso = guardarBorrador(formClave, residenteId, responses, instancia)
    if (iso) setSavedAt(iso)
  }

  const reset = () => {
    setResponses({})
    setSavedAt(null)
    discardDraft(formClave, residenteId, instancia)
  }

  /** Take the version stored by the other tab, discarding what is on screen. */
  const recargar = () => {
    const d = read(k)
    setResponses(d?.responses ?? {})
    setSavedAt(d?.savedAt ?? null)
    lastWritten.current = JSON.stringify(d?.responses ?? {})
    setConflicto(null)
  }

  return { responses, set, save, reset, savedAt, conflicto, recargar }
}
