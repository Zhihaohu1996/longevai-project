import { useState } from 'react'
import { ClipboardList, CircleAlert, Layers } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useAuth } from '../../auth/AuthContext'
import { useTarjetas, generarDesdeFormato } from '../../data/tarjetas'
import { generarTarjetasDeFormato } from './planes'

/**
 * «Cada línea del plan se convierte en una tarjeta» (Manual §6) para F-02 y
 * F-03.
 *
 * F-01 tiene su propio panel porque su plan trae un protocolo base por estrato
 * de SPPB y seis campos por ejercicio. Estos dos formatos publican líneas de
 * plan más simples pero igual de dirigidas a enfermería, así que comparten el
 * motor genérico y este panel.
 *
 * Lo que la tarjeta NO puede llevar se dice aquí, no se rellena: ninguno de los
 * dos cuadernillos publica señales de alarma para sus líneas, y copiarle las de
 * fisioterapia sería inventar criterio clínico.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

export default function TarjetasDelPlan({ bloque, form, responses, residentId }) {
  const { lang } = useLanguage()
  const { user } = useAuth()
  const tarjetas = useTarjetas(residentId)
  const [resultado, setResultado] = useState(null)
  const [confirmaRegenerar, setConfirmaRegenerar] = useState(false)

  // Preview from the answers on screen: the clock lives in the store, so this
  // pass is only for counting and never stamps anything.
  const previa = generarTarjetasDeFormato(form, responses, { especialista: null, fecha: null, ahora: 0 })
  const marcasExistentes = tarjetas.reduce((n, tj) => n + (tj.marcas?.length ?? 0), 0)

  const onGenerar = () => {
    if (!residentId) return
    // Regenerating replaces the set, marks included — one explicit extra tap.
    if (marcasExistentes > 0 && !confirmaRegenerar) {
      setConfirmaRegenerar(true)
      return
    }
    setConfirmaRegenerar(false)
    setResultado(generarDesdeFormato(residentId, form, responses, { especialista: user?.fullName ?? form.clave }))
  }

  const fuentes = (bloque.generaTarjetas ?? [])
    .map((g) => bloque.reactivos?.find((r) => r.id === g.desde))
    .filter(Boolean)

  return (
    <div className="mt-5 rounded-2xl border border-white/60 bg-white/40 px-4 py-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Layers className="w-4 h-4 text-turquesa-txt shrink-0" />
        <h4 className="font-display font-semibold text-[13.5px] text-brand-dark">
          {lang === 'en' ? 'Nursing cards from this plan' : 'Tarjetas de enfermería de este plan'}
        </h4>
      </div>

      <p className="text-[11.5px] text-brand-muted mb-2">
        {lang === 'en'
          ? 'Manual §6: every line of the plan becomes a card. The lines this booklet directs at nursing:'
          : 'Manual §6: cada línea del plan se convierte en una tarjeta. Las líneas que este cuadernillo dirige a enfermería:'}{' '}
        {fuentes.map((r) => t(r.texto, lang)).join(' · ')}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onGenerar}
          disabled={!residentId || previa.tarjetas.length === 0}
          className="min-h-[44px] px-4 rounded-pill glass-btn text-[13px] font-medium inline-flex items-center gap-2 disabled:opacity-40"
        >
          <ClipboardList className="w-3.5 h-3.5" />
          {lang === 'en' ? 'Generate nursing cards' : 'Generar tarjetas de enfermería'} ({previa.tarjetas.length})
        </button>
        {resultado && (
          <span className="text-[12.5px] text-ink">
            {lang === 'en'
              ? `${resultado.tarjetas.length} card(s) sent to the nursing shift screen.`
              : `${resultado.tarjetas.length} tarjeta(s) enviadas a la pantalla de turno de enfermería.`}
          </span>
        )}
      </div>

      {previa.incompletos.length > 0 && (
        <p className="mt-2 text-[11.5px] text-amber-700">
          {lang === 'en'
            ? `Not yet a card — this line is still empty: ${previa.incompletos.join(', ')}`
            : `Todavía no es tarjeta — esta línea sigue vacía: ${previa.incompletos.join(', ')}`}
        </p>
      )}

      {confirmaRegenerar && (
        <p className="mt-2 text-[12px] text-amber-800 bg-amber-500/12 border border-amber-500/40 rounded-2xl px-3 py-2">
          {lang === 'en'
            ? `Regenerating replaces the current cards and erases ${marcasExistentes} nursing mark(s) — the adherence record so far. Press again to confirm.`
            : `Regenerar reemplaza las tarjetas actuales y borra ${marcasExistentes} marca(s) de enfermería — la adherencia registrada hasta ahora. Pulse de nuevo para confirmar.`}
        </p>
      )}

      {resultado && resultado.guardado === false && (
        <p className="mt-2 text-[12px] text-red-900 bg-red-500/10 border border-red-500/45 rounded-2xl px-3 py-2">
          {lang === 'en'
            ? 'The cards were generated but could NOT be stored on this device (storage full or private mode). Nursing will not see them.'
            : 'Las tarjetas se generaron pero NO se pudieron guardar en este dispositivo (almacenamiento lleno o modo privado). Enfermería no las verá.'}
        </p>
      )}

      {/* La casilla de la anatomía que este formato no publica. */}
      <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-amber-700">
        <CircleAlert className="w-3 h-3 shrink-0 mt-0.5" />
        {lang === 'en'
          ? 'F-06 lists «When to stop · explicit alarm signals» as one of the five card elements, and this booklet publishes none for its plan lines — the physiotherapy one does (FIS-PLAN-04). Requested from Clinical Direction; nothing is filled in by analogy.'
          : 'F-06 lista «Cuándo detener · señales de alarma explícitas» entre los cinco elementos de la tarjeta, y este cuadernillo no publica ninguna para sus líneas de plan — el de fisioterapia sí (FIS-PLAN-04). Solicitado a Dirección Clínica; no se rellena por analogía.'}
      </p>
    </div>
  )
}
