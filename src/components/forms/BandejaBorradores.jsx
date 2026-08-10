import { Inbox, RotateCcw, Trash2 } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useDrafts, discardDraft, contarRespuestas, etiquetaDeTurno } from '../../data/formDrafts'
import { estadoInfo } from './cumplimiento'

/**
 * «Su bandeja» — the specialist's pending drafts.
 *
 * The rule this exists for is one sentence, and it is a promise to the person
 * capturing: «Si el especialista intenta salir con campos obligatorios vacíos,
 * el formato queda en estado "borrador" y aparece en su bandeja como
 * pendiente, no se pierde.» The storage half was built; the bandeja half was
 * not, so `listDrafts()` sat exported with no caller and the promise held only
 * for the resident whose form happened to be on screen.
 *
 * The state shown is EN_BORRADOR from Manual §7 — «Se empezó a capturar pero
 * faltan campos obligatorios», visible to «Especialista» — read from the same
 * published catalog the compliance panel reads, rather than a label retyped
 * here.
 *
 * ⚠ Stage 2. Drafts live in this browser's localStorage, so this bandeja is
 * this device's, not the specialist's across devices. The pilot must know that.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function BandejaBorradores({
  form,
  residentes = [],
  residentIdActivo = null,
  instanciaActual = null,
  onAbrir,
}) {
  const { lang } = useLanguage()
  const borradores = useDrafts(form.clave)
  const estado = estadoInfo('EN_BORRADOR')

  const nombre = (id) => {
    const r = residentes.find((x) => x.id === id)
    if (r) return r.fullName ?? r.name
    return lang === 'en' ? 'Resident not on the current roster' : 'Residente fuera del listado actual'
  }

  const cuando = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toLocaleString(lang === 'en' ? 'en-GB' : 'es-MX', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (borradores.length === 0) {
    return (
      <div className="rounded-2xl border border-white/60 bg-white/40 px-4 py-3 flex gap-3">
        <Inbox className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
        <p className="text-[12.5px] text-brand-muted">
          {lang === 'en'
            ? `No pending drafts of ${form.clave} on this device.`
            : `Sin borradores pendientes de ${form.clave} en este dispositivo.`}
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-white/60 bg-white/40 px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <Inbox className="w-4 h-4 text-turquesa-txt shrink-0" />
        <h4 className="font-display font-semibold text-[13.5px] text-brand-dark">
          {lang === 'en' ? 'Pending drafts' : 'Borradores pendientes'}
        </h4>
        <span className="px-2 py-0.5 rounded-pill bg-amber-500/18 border border-amber-500/45 text-[11px] text-amber-800">
          {t(estado.label, lang)}
        </span>
      </div>

      <p className="text-[11.5px] text-brand-muted mb-2.5">{t(estado.significa, lang)}</p>

      <ul className="space-y-1.5">
        {borradores.map((d) => {
          // On F-06 a resident has one draft per shift per day, so "the one on
          // screen" is the one matching BOTH the resident and the instance.
          // Exact on both sides: a legacy draft (no instance) and the live
          // shift are different captures, and neither must claim the other's
          // «En pantalla».
          const mismaInstancia =
            (d.instancia?.fecha ?? null) === (instanciaActual?.fecha ?? null) &&
            (d.instancia?.turno ?? null) === (instanciaActual?.turno ?? null)
          const activo = d.residenteId === residentIdActivo && mismaInstancia
          return (
            <li
              key={d.key}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl bg-white/55 border border-white/70 px-3 py-2"
            >
              <span className="text-[13px] text-ink flex-1 min-w-0">
                {nombre(d.residenteId)}
                {/* Without this, three shifts of the same resident are three
                    identical rows and «Retomar» looks like a coin flip. */}
                {d.instancia && (
                  <span className="ml-2 text-[11.5px] text-brand-muted">
                    {d.instancia.fecha} · {t(etiquetaDeTurno(d.instancia.turno), lang)}
                  </span>
                )}
              </span>
              <span className="text-[11.5px] text-brand-muted tabular-nums">
                {contarRespuestas(d.responses)}{' '}
                {lang === 'en' ? 'answers' : contarRespuestas(d.responses) === 1 ? 'respuesta' : 'respuestas'}
              </span>
              <span className="text-[11.5px] text-brand-muted tabular-nums">{cuando(d.savedAt)}</span>

              {/* The accessible name has to follow the state, not the action:
                  a disabled button reading "On screen" must not announce
                  itself as "Resume draft". */}
              <button
                type="button"
                disabled={activo}
                onClick={() => onAbrir?.(d.residenteId, d.instancia ?? null)}
                aria-label={`${
                  activo
                    ? lang === 'en'
                      ? 'Draft on screen'
                      : 'Borrador en pantalla'
                    : lang === 'en'
                      ? 'Resume draft'
                      : 'Retomar borrador'
                } · ${nombre(d.residenteId)}${d.instancia ? ` · ${d.instancia.fecha} ${d.instancia.turno}` : ''}`}
                className="min-h-[44px] px-3 rounded-pill glass-btn text-[12.5px] inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {activo
                  ? lang === 'en'
                    ? 'On screen'
                    : 'En pantalla'
                  : lang === 'en'
                    ? 'Resume'
                    : 'Retomar'}
              </button>

              <button
                type="button"
                onClick={() => discardDraft(d.formClave, d.residenteId, d.instancia ?? null)}
                aria-label={`${lang === 'en' ? 'Discard draft' : 'Descartar borrador'} · ${nombre(d.residenteId)}${
                  d.instancia ? ` · ${d.instancia.fecha} ${d.instancia.turno}` : ''
                }`}
                className="min-h-[44px] px-3 rounded-pill glass-btn text-[12.5px] inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Discard' : 'Descartar'}
              </button>
            </li>
          )
        })}
      </ul>

      <p className="text-[11px] text-brand-muted mt-2">
        {lang === 'en'
          ? 'Drafts are held in this browser only — they do not follow you to another device.'
          : 'Los borradores se guardan sólo en este navegador — no le siguen a otro dispositivo.'}
      </p>
    </div>
  )
}
