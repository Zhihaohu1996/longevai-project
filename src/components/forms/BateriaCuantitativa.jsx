import { useState } from 'react'
import { Lock, CircleAlert, CircleCheck, ListChecks, ChevronDown, Plus, TriangleAlert } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { getScale, SEMAFORO_NO_PUBLICADO } from '../../scales'
import { bandFor, evaluate } from '../../scales/engine'
import { estadoDominio, estadoBateria, fueraDeRango, VACIO } from './bateria'
import ScaleForm from './ScaleForm'

/**
 * F-05 Bloque 3 — the twelve mandatory domains.
 *
 * The cuadernillo publishes, for each domain, the instrument, its range and its
 * interpretation — but not its items. So the row captures the SCORE, which is
 * exactly what the block is for: "lo que este formato agrega es el número".
 *
 * Two things this screen must not do:
 *  · invent a band for an instrument whose strata are unpublished (Lawton) —
 *    it shows the total and stays quiet;
 *  · let a domain be skipped in silence. Every row is either captured or
 *    explicitly "no medible" with a reason, and the header keeps the count in
 *    view so the geriatrician knows what still blocks the signature.
 *
 * ✚ Added by us: where the catalog carries the full instrument, the row offers
 * to capture it item by item and lets the engine compute the total, so a score
 * transcribed by hand is not the only path. Marked on screen as ours.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

const SEMAFORO = {
  GREEN: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800',
  AMBER: 'bg-amber-500/15 border-amber-500/40 text-amber-800',
  RED: 'bg-red-500/15 border-red-500/40 text-red-800',
}

/**
 * ⚠ OURS. Manual §4 sanctions the control — "de 3 a 5 frases tocables
 * editables" — but no document publishes the phrases for this field, so these
 * five are our wording. They are marked as ours on screen; the specialist edits
 * freely and F-05 asks only that a reason be recorded.
 */
const MOTIVOS_SUGERIDOS = [
  { es: 'Instrumento sin licencia vigente', en: 'Instrument without a current licence' },
  { es: 'Residente rechazó la prueba', en: 'Resident declined the test' },
  { es: 'Condición clínica lo impide hoy', en: 'Today’s clinical condition prevents it' },
  { es: 'Falta el equipo necesario', en: 'The necessary equipment is missing' },
  { es: 'Residente hospitalizado', en: 'Resident hospitalised' },
]

function Fila({ d, valor, onChange, showFieldId }) {
  const { lang } = useLanguage()
  const [abierta, setAbierta] = useState(false)
  const v = { ...VACIO, ...(valor ?? {}) }
  const estado = estadoDominio(d, v)
  const def = d.escala ? getScale(d.escala) : null

  const set = (patch) => onChange({ ...v, ...patch })

  // The band comes from the catalog when we carry the instrument. Lawton
  // deliberately returns null here — no published strata, no verdict.
  const puntajeNum = v.puntaje === '' || v.puntaje == null ? null : Number(v.puntaje)
  const banda = def && puntajeNum != null && !fueraDeRango(d, puntajeNum) ? bandFor(def, puntajeNum) : null

  const marca =
    estado === 'CAPTURADO' || estado === 'NO_MEDIBLE'
      ? { Icon: CircleCheck, cls: estado === 'CAPTURADO' ? 'text-emerald-600' : 'text-brand-muted' }
      : { Icon: CircleAlert, cls: 'text-amber-600' }

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-2.5">
      <div className="flex items-start gap-2.5">
        <marca.Icon className={`w-4 h-4 shrink-0 mt-0.5 ${marca.cls}`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            {showFieldId && <span className="font-mono text-[10px] text-brand-muted/80 glass-chip px-2 py-0.5">{d.id}</span>}
            <span className="font-display font-semibold text-[14px] text-ink">{t(d.dominio, lang)}</span>
            <span className="text-[13px] text-brand-muted">· {t(d.instrumento, lang)}</span>
            {/* La unidad no depende del rango. La fila de Marcha publica en su
                columna «Rango» exactamente «m/s» y ningún número (p.2,
                y=261.00), así que su `rango` es null — y colgar la unidad de
                `d.rango` hacía que la única celda que esa fila publica no
                llegara nunca a la pantalla. */}
            {(d.rango || d.unidad) && (
              <span className="text-[11.5px] text-brand-muted tabular-nums">
                {d.rango ? `${d.rango[0]}–${d.rango[1]}` : ''}
                {d.unidad ? (d.rango ? ` ${d.unidad}` : d.unidad) : ''}
              </span>
            )}
          </div>
          <p className="text-[11.5px] text-brand-muted mt-0.5">{t(d.interpretacion, lang)}</p>
          {/* Where two documents from Dirección publish different strata for
              the same instrument, the row prints one interpretation and bands
              by the other. Saying which one is in force, and that they differ,
              is the difference between a disagreement and a contradiction. */}
          {def?.conflictoPuntosCorte && (
            <p className="mt-1 flex items-start gap-1.5 text-[11px] text-amber-700">
              <TriangleAlert className="w-3 h-3 shrink-0 mt-0.5" />
              {lang === 'en'
                ? `The band shown comes from ${def.conflictoPuntosCorte.usados}, whose strata differ from the interpretation printed above (${def.conflictoPuntosCorte.alternativa.fuente}: ${t(def.conflictoPuntosCorte.alternativa.texto, lang)}). Which one governs is requested from ${t(def.conflictoPuntosCorte.decide, lang)}.`
                : `La banda mostrada viene del ${def.conflictoPuntosCorte.usados}, cuyos estratos difieren de la interpretación impresa arriba (${def.conflictoPuntosCorte.alternativa.fuente}: ${t(def.conflictoPuntosCorte.alternativa.texto, lang)}). Cuál rige está solicitado a ${t(def.conflictoPuntosCorte.decide, lang)}.`}
            </p>
          )}

          {d.bloqueado ? (
            <div className="mt-2 rounded-xl border border-brand-muted/35 bg-white/40 px-3 py-2 flex gap-2">
              <Lock className="w-3.5 h-3.5 text-brand-muted shrink-0 mt-0.5" />
              <p className="text-[11.5px] leading-relaxed text-brand-muted">{t(d.bloqueado.motivo, lang)}</p>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2">
                <span className="text-[11px] uppercase tracking-wide text-brand-muted">
                  {lang === 'en' ? 'Score' : 'Puntaje'}
                </span>
                <span className="glass-input min-h-[44px] flex items-center px-3 w-[120px]">
                  <input
                    type="number"
                    inputMode="decimal"
                    step={d.paso ?? 1}
                    min={d.rango?.[0]}
                    max={d.rango?.[1]}
                    disabled={v.noMedible}
                    value={v.puntaje ?? ''}
                    onChange={(e) => set({ puntaje: e.target.value === '' ? null : Number(e.target.value) })}
                    aria-label={`${t(d.dominio, lang)} — ${t(d.instrumento, lang)}`}
                    className="w-full bg-transparent outline-none text-[15px] tabular-nums text-ink disabled:opacity-40"
                  />
                </span>
              </label>

              {banda && (
                <span className={`px-3 py-1.5 rounded-pill border text-[12.5px] font-medium ${SEMAFORO[banda.semaforo]}`}>
                  {t(banda.label, lang)}
                </span>
              )}
              {def && def.puntosCorte == null && puntajeNum != null && (
                <span className="text-[11.5px] text-brand-muted">
                  {t(def.puntosCorteNoPublicados.nota, lang)}
                </span>
              )}
              {estado === 'FUERA_DE_RANGO' && (
                <span className="text-[12px] text-red-800">
                  {lang === 'en' ? 'Outside the published range' : 'Fuera del rango publicado'}
                  {/* Only reachable for domains whose range the cuadernillo
                      really prints — a domain with `rango: null` never gets
                      here, so the sentence can safely say «publicado». */}
                </span>
              )}

              {def && (
                <button
                  type="button"
                  onClick={() => setAbierta((x) => !x)}
                  className="glass-pill min-h-[44px] px-3.5 inline-flex items-center gap-1.5 text-[12.5px] text-ink"
                >
                  <ListChecks className="w-3.5 h-3.5 text-turquesa-txt" />
                  {lang === 'en' ? 'Capture item by item' : 'Capturar por reactivos'}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${abierta ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
          )}

          {/* No medible — the escape the rule itself provides. */}
          <div className="mt-2">
            <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={v.noMedible}
                onChange={(e) => set({ noMedible: e.target.checked, puntaje: e.target.checked ? null : v.puntaje })}
                className="w-4 h-4 accent-[#0E8C7E]"
              />
              <span className="text-[12.5px] text-ink">{lang === 'en' ? 'Not measurable' : 'No medible'}</span>
            </label>

            {v.noMedible && (
              <div className="mt-1">
                <span className="glass-input flex items-center px-3 min-h-[44px]">
                  <input
                    value={v.motivo}
                    onChange={(e) => set({ motivo: e.target.value })}
                    aria-label={`${lang === 'en' ? 'Reason' : 'Motivo'} — ${t(d.dominio, lang)}`}
                    placeholder={lang === 'en' ? 'Reason (required)' : 'Motivo (obligatorio)'}
                    className="w-full bg-transparent outline-none text-[13.5px] text-ink"
                  />
                </span>
                <p className="mt-1.5 text-[11px] text-brand-muted">
                  ✚ {lang === 'en' ? 'Suggested phrases are ours, not the booklet’s' : 'Las frases sugeridas son nuestras, no del cuadernillo'}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {MOTIVOS_SUGERIDOS.map((m, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => set({ motivo: t(m, lang) })}
                      className="glass-chip px-2.5 py-1 text-[11.5px] text-ink inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3 text-brand-muted" />
                      {t(m, lang)}
                    </button>
                  ))}
                </div>
                {estado === 'FALTA_MOTIVO' && (
                  <p className="mt-1 text-[11.5px] text-amber-700">
                    {lang === 'en'
                      ? '"Not measurable" does not count as filled until the reason is recorded.'
                      : '«No medible» no cuenta como lleno hasta que se registra el motivo.'}
                  </p>
                )}
              </div>
            )}
          </div>

          {d.avisoParcial && <p className="mt-2 text-[11.5px] text-amber-700">{t(d.avisoParcial, lang)}</p>}
        </div>
      </div>

      {abierta && def && (
        <div className="mt-3 pt-3 border-t border-white/60">
          <p className="text-[11.5px] text-brand-muted mb-2">
            ✚{' '}
            {lang === 'en'
              ? 'Added by us, not in the booklet: capture the instrument’s items and the engine writes the total above.'
              : 'Añadido nuestro, no está en el cuadernillo: capture los reactivos del instrumento y el motor escribe el total de arriba.'}
          </p>
          <ScaleForm
            def={def}
            responses={v.reactivos ?? {}}
            showFieldId={showFieldId}
            onChange={(id, val) => {
              const reactivos = { ...(v.reactivos ?? {}), [id]: val }
              const r = evaluate(def, reactivos, null)
              set({ reactivos, puntaje: r.complete ? r.total : v.puntaje })
            }}
          />
        </div>
      )}
    </div>
  )
}

export default function BateriaCuantitativa({ bloque, responses, onChange, showFieldId }) {
  const { lang } = useLanguage()
  const dominios = bloque.dominios ?? []
  const estado = estadoBateria(dominios, responses)

  return (
    <div>
      <div className="rounded-2xl border border-turquesa/45 bg-turquesa/12 px-4 py-3 mb-3">
        <p className="text-[12.5px] leading-relaxed text-ink">{t(bloque.regla, lang)}</p>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <span className="px-3 py-1.5 rounded-pill bg-white/60 border border-white/70 text-[12.5px] text-ink tabular-nums">
            {estado.capturados + estado.noMedibles}/{dominios.length}{' '}
            {lang === 'en' ? 'domains resolved' : 'dominios resueltos'}
          </span>
          {estado.noMedibles > 0 && (
            <span className="text-[12px] text-brand-muted">
              {estado.noMedibles} {lang === 'en' ? 'as not measurable' : 'como no medibles'}
            </span>
          )}
        </div>
        {estado.bloqueados > 0 && (
          <p className="mt-2 text-[11.5px] text-amber-700">
            {lang === 'en'
              ? `As specified today, ${estado.bloqueados} of the twelve domains have no capturable instrument (licence or privacy), so no VGI can be signed without marking them "not measurable". That is a consequence of the pending authorisations, not of the data entry.`
              : `Tal como está especificado hoy, ${estado.bloqueados} de los doce dominios no tienen instrumento capturable (licencia o privacidad), así que ninguna VGI se puede firmar sin marcarlos como «no medibles». Es consecuencia de las autorizaciones pendientes, no de la captura.`}
            {estado.bloqueadosSinResolver > 0 && (
              <>
                {' '}
                {lang === 'en'
                  ? `${estado.bloqueadosSinResolver} of them are still unresolved.`
                  : `Faltan ${estado.bloqueadosSinResolver} por resolver.`}
              </>
            )}
          </p>
        )}
        <p className="mt-2 text-[11px] text-brand-muted">{t(SEMAFORO_NO_PUBLICADO.nota, lang)}</p>
      </div>

      {dominios.map((d) => (
        <Fila key={d.id} d={d} valor={responses[d.id]} showFieldId={showFieldId} onChange={(v) => onChange(d.id, v)} />
      ))}
    </div>
  )
}
