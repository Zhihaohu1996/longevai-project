import { useState } from 'react'
import { ClipboardList, Layers, CircleAlert, CircleCheck, Lock, AlertTriangle } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useAuth } from '../../auth/AuthContext'
import ItemList from './ItemList'
import { useTarjetas, generarDesdePlan } from '../../data/tarjetas'
import { TURNOS } from '../../data/turnos'
import {
  PROTOCOLOS_SPPB,
  propuestaPorSPPB,
  CAMPOS_EJERCICIO,
  ejercicioCompleto,
  clavePlan03,
  adherenciaDe,
} from './planes'

/**
 * F-01 Bloque 6 as the Manual §6 plan engine.
 *
 *  · FIS-PLAN-01 — the published four-stratum table, with the row matching the
 *    captured SPPB proposed: «el sistema lo propone según el SPPB; el
 *    fisioterapeuta lo edita. El especialista edita, agrega o quita. Nunca
 *    escribe desde cero.»
 *  · FIS-PLAN-02/04/05/06 — the block's published reactivos, unchanged.
 *  · FIS-PLAN-03 — the six mandatory fields per selected exercise, which were
 *    simply absent from this form until now.
 *  · Generation — «cada línea del plan se convierte en una tarjeta». In
 *    production it happens on signing; signing awaits Legal, so here it is an
 *    explicit button that says exactly that.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

const DIAS = [
  { valor: 'L', label: { es: 'Lun', en: 'Mon' } },
  { valor: 'M', label: { es: 'Mar', en: 'Tue' } },
  { valor: 'X', label: { es: 'Mié', en: 'Wed' } },
  { valor: 'J', label: { es: 'Jue', en: 'Thu' } },
  { valor: 'V', label: { es: 'Vie', en: 'Fri' } },
  { valor: 'S', label: { es: 'Sáb', en: 'Sat' } },
  { valor: 'D', label: { es: 'Dom', en: 'Sun' } },
]


const ETIQUETA_CAMPO = {
  series: { es: 'Series', en: 'Sets' },
  repeticiones: { es: 'Repeticiones', en: 'Repetitions' },
  dias: { es: 'Días de la semana', en: 'Days of the week' },
  turno: { es: 'Turno', en: 'Shift' },
  progresion: { es: 'Regla de progresión', en: 'Progression rule' },
  senalDetener: { es: 'Señal para detener', en: 'Signal to stop' },
}

/** FIS-PLAN-01 — the proposal table, with the captured stratum highlighted. */
function ProtocoloBase({ sppbTotal, showFieldId }) {
  const { lang } = useLanguage()
  const propuesta = propuestaPorSPPB(sppbTotal)

  return (
    <div className="mb-5">
      <div className="flex items-baseline gap-2 mb-1 flex-wrap">
        {showFieldId && <span className="font-mono text-[10px] text-brand-muted/80 glass-chip px-2 py-0.5">FIS-PLAN-01</span>}
        <span className="font-display font-semibold text-[15px] text-ink">
          {lang === 'en' ? 'Base protocol' : 'Protocolo base'}
        </span>
        <span className="text-[11.5px] text-brand-muted">
          {lang === 'en'
            ? 'the system proposes it from the SPPB; the physiotherapist edits it'
            : 'el sistema lo propone según el SPPB; el fisioterapeuta lo edita'}
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white/45 border border-white/60">
        <table className="w-full text-[12px] border-collapse">
          <thead>
            <tr className="text-left text-brand-muted">
              <th className="font-normal py-1.5 px-3">SPPB</th>
              <th className="font-normal py-1.5 px-3">{lang === 'en' ? 'Suggested protocol' : 'Protocolo sugerido automáticamente'}</th>
              <th className="font-normal py-1.5 px-3 whitespace-nowrap">{lang === 'en' ? 'Frequency' : 'Frecuencia'}</th>
              <th className="font-normal py-1.5 px-3 whitespace-nowrap">{lang === 'en' ? 'Who executes' : 'Quién ejecuta'}</th>
            </tr>
          </thead>
          <tbody>
            {PROTOCOLOS_SPPB.map((p) => {
              const activa = propuesta === p
              return (
                <tr key={p.estrato.join('-')} className={activa ? 'bg-turquesa/15' : undefined}>
                  <td className="py-1.5 px-3 tabular-nums whitespace-nowrap text-ink">
                    {p.estrato[0]}–{p.estrato[1]}
                    {activa && (
                      <span className="ml-1.5 text-[10.5px] text-turquesa-txt font-medium">
                        {lang === 'en' ? 'proposed' : 'propuesto'}
                      </span>
                    )}
                  </td>
                  <td className={`py-1.5 px-3 leading-snug ${activa ? 'text-ink' : 'text-brand-muted'}`}>{t(p.protocolo, lang)}</td>
                  <td className={`py-1.5 px-3 whitespace-nowrap ${activa ? 'text-ink' : 'text-brand-muted'}`}>{t(p.frecuencia, lang)}</td>
                  <td className={`py-1.5 px-3 whitespace-nowrap ${activa ? 'text-ink' : 'text-brand-muted'}`}>{t(p.quienEjecuta, lang)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {propuesta == null && (
        <p className="mt-1.5 text-[11.5px] text-brand-muted">
          {lang === 'en'
            ? 'No SPPB captured yet, so no row is proposed. The system preloads context, never results.'
            : 'Sin SPPB capturado no hay fila propuesta. El sistema precarga contexto, nunca resultados.'}
        </p>
      )}

      {/* La mitad del reactivo que todavía no existe.
          El encabezado publicado promete dos cosas: que el sistema propone —
          eso está arriba— y que «el fisioterapeuta lo edita». Lo segundo no
          está: esta tabla es de sólo lectura y no hay ninguna respuesta
          FIS-PLAN-01 en el formato. La pantalla anunciaba la capacidad igual.
          Qué se edita no lo publica ningún documento: si el texto del
          protocolo, si la frecuencia, si quién ejecuta, si las tres. Decidirlo
          es de Dirección Clínica, no de ingeniería, así que se dice y se pide
          en lugar de inventar el formulario. */}
      <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-snug text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        {lang === 'en'
          ? 'The booklet says the system proposes this protocol AND that the physiotherapist edits it. Only the proposal is built: the table is read-only and nothing is captured for FIS-PLAN-01. Which cells are editable — the protocol text, the frequency, who executes — is published nowhere; requested from Clinical Direction.'
          : 'El cuadernillo dice que el sistema propone este protocolo Y que el fisioterapeuta lo edita. Sólo está construida la propuesta: la tabla es de sólo lectura y no se captura nada en FIS-PLAN-01. Qué celdas son editables —el texto del protocolo, la frecuencia, quién ejecuta— no lo publica ningún documento; solicitado a Dirección Clínica.'}
      </p>
    </div>
  )
}

/** FIS-PLAN-03 — the six mandatory fields for one selected exercise. */
function CamposEjercicio({ nombre, valor, onChange }) {
  const { lang } = useLanguage()
  const v = valor ?? {}
  const set = (campo, x) => onChange({ ...v, [campo]: x })
  const completo = ejercicioCompleto(v)

  const chipGroup = (campo, opciones, multi) => (
    <div className="flex flex-wrap gap-1.5">
      {opciones.map((o) => {
        const on = multi ? (v[campo] ?? []).includes(o.valor) : v[campo] === o.valor
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={on}
            aria-label={`${t(ETIQUETA_CAMPO[campo], lang)} ${t(o.label, lang)} — ${t(nombre, lang)}`}
            onClick={() =>
              set(
                campo,
                multi ? (on ? (v[campo] ?? []).filter((x) => x !== o.valor) : [...(v[campo] ?? []), o.valor]) : o.valor,
              )
            }
            className={`min-h-[44px] px-3 rounded-pill border text-[12.5px] ${
              on ? 'bg-turquesa/25 border-turquesa/60 text-ink' : 'bg-white/45 border-white/60 text-brand-muted'
            }`}
          >
            {t(o.label, lang)}
          </button>
        )
      })}
    </div>
  )

  const numero = (campo) => (
    <span className="glass-input min-h-[44px] flex items-center px-3 w-[92px]">
      <input
        type="number"
        inputMode="numeric"
        min={1}
        value={v[campo] ?? ''}
        onChange={(e) => set(campo, e.target.value === '' ? null : Number(e.target.value))}
        aria-label={`${t(ETIQUETA_CAMPO[campo], lang)} — ${t(nombre, lang)}`}
        className="w-full bg-transparent outline-none text-[14px] tabular-nums text-ink"
      />
    </span>
  )

  const texto = (campo, placeholder) => (
    <span className="glass-input min-h-[44px] flex items-center px-3">
      <input
        value={v[campo] ?? ''}
        onChange={(e) => set(campo, e.target.value)}
        aria-label={`${t(ETIQUETA_CAMPO[campo], lang)} — ${t(nombre, lang)}`}
        placeholder={placeholder}
        className="w-full bg-transparent outline-none text-[13.5px] text-ink"
      />
    </span>
  )

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-2.5">
      <div className="flex items-center gap-2 mb-2">
        {completo ? (
          <CircleCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <CircleAlert className="w-4 h-4 text-amber-600 shrink-0" />
        )}
        <span className="font-display font-semibold text-[13.5px] text-ink">{t(nombre, lang)}</span>
        {!completo && (
          <span className="text-[11px] text-amber-700">
            {lang === 'en' ? 'the six fields are mandatory' : 'los seis campos son obligatorios'}
          </span>
        )}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="block">
          <span className="block text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">{t(ETIQUETA_CAMPO.series, lang)}</span>
          {numero('series')}
        </label>
        <label className="block">
          <span className="block text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">{t(ETIQUETA_CAMPO.repeticiones, lang)}</span>
          {numero('repeticiones')}
        </label>
        <div className="sm:col-span-2">
          <span className="block text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">{t(ETIQUETA_CAMPO.dias, lang)}</span>
          {chipGroup('dias', DIAS, true)}
        </div>
        <div className="sm:col-span-2">
          <span className="block text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">{t(ETIQUETA_CAMPO.turno, lang)}</span>
          {chipGroup('turno', TURNOS, false)}
        </div>
        <label className="block sm:col-span-2">
          <span className="block text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">{t(ETIQUETA_CAMPO.progresion, lang)}</span>
          {texto('progresion', lang === 'en' ? 'e.g. add a set when 8 reps are easy' : 'p. ej. subir una serie cuando 8 repeticiones salgan fáciles')}
        </label>
        <label className="block sm:col-span-2">
          <span className="block text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">{t(ETIQUETA_CAMPO.senalDetener, lang)}</span>
          {texto('senalDetener', lang === 'en' ? 'e.g. stop on pain over 5/10' : 'p. ej. detener si el dolor pasa de 5/10')}
        </label>
      </div>
    </div>
  )
}

export default function PlanEjecutable({ bloque, responses, onChange, showFieldId, sppbTotal, residentId }) {
  const { lang } = useLanguage()
  const { user } = useAuth()
  const tarjetas = useTarjetas(residentId)
  const [resultado, setResultado] = useState(null)

  const plan02 = bloque.reactivos.find((r) => r.id === 'FIS-PLAN-02')
  const plan04 = bloque.reactivos.find((r) => r.id === 'FIS-PLAN-04')
  const seleccion = responses['FIS-PLAN-02'] ?? []
  const completos = seleccion.filter((e) => ejercicioCompleto(responses[clavePlan03(e)]))
  const adherencia = adherenciaDe(tarjetas)

  const marcasExistentes = tarjetas.reduce((n, tj) => n + (tj.marcas?.length ?? 0), 0)
  const [confirmaRegenerar, setConfirmaRegenerar] = useState(false)

  const onGenerar = () => {
    // Generation REPLACES the card set — including nursing's Hecho/No hecho
    // marks, which are the adherence record. Overwriting a colleague's marks
    // deserves one explicit extra tap, not a silent wipe.
    if (marcasExistentes > 0 && !confirmaRegenerar) {
      setConfirmaRegenerar(true)
      return
    }
    setConfirmaRegenerar(false)
    // The timestamp is stamped by the store, not here: components stay pure
    // and the record's clock has one owner.
    setResultado(
      generarDesdePlan(residentId, responses, {
        opciones: plan02.opciones,
        opcionesAlarma: plan04.opciones,
        // `fullName` — the session object has no `name`, so this silently fell
        // back to the discipline and the card never carried who ordered it.
        especialista: user?.fullName ?? 'Fisioterapia',
      }),
    )
  }

  return (
    <div>
      <ProtocoloBase sppbTotal={sppbTotal} showFieldId={showFieldId} />

      {/* El cuadernillo publica 01 · 02 · 03 · 04 · 05 · 06, y FIS-PLAN-03
          —«Para cada ejercicio, el sistema pide obligatoriamente…»— va
          inmediatamente debajo de los ejercicios que acaba de elegir (p.10,
          y=261.80, entre FIS-PLAN-02 en y=379.50 y FIS-PLAN-04 en y=195.80).
          Pintar primero la lista entera y los subformularios al final dejaba el
          orden en 01 · 02 · 04 · 05 · 06 · 03: el fisioterapeuta elegía los
          ejercicios, pasaba por señales de alarma, auxiliar de marcha y turno
          nocturno, y sólo entonces se le pedían series y repeticiones de lo que
          había elegido seis campos atrás.
          La Guía general lo pone como regla, no como preferencia: «cada
          pregunta aparece siempre en el mismo orden y con la misma anatomía». */}
      <ItemList items={[plan02]} responses={responses} onChange={onChange} showFieldId={showFieldId} />

      {/* FIS-PLAN-03 — one sub-form per selected exercise. */}
      {seleccion.length > 0 && (
        <div className="mt-2 mb-4">
          <div className="flex items-baseline gap-2 mb-2 flex-wrap">
            {showFieldId && <span className="font-mono text-[10px] text-brand-muted/80 glass-chip px-2 py-0.5">FIS-PLAN-03</span>}
            <span className="font-display font-semibold text-[15px] text-ink">
              {lang === 'en' ? 'For each exercise, the system requires' : 'Para cada ejercicio, el sistema pide obligatoriamente'}
            </span>
            <span className="text-[11.5px] text-brand-muted">
              {CAMPOS_EJERCICIO.map((c) => t(ETIQUETA_CAMPO[c], lang)).join(' · ')}
            </span>
          </div>
          {seleccion.map((e) => (
            <CamposEjercicio
              key={e}
              nombre={plan02.opciones.find((o) => o.valor === e)?.label ?? { es: e, en: e }}
              valor={responses[clavePlan03(e)]}
              onChange={(v) => onChange(clavePlan03(e), v)}
            />
          ))}
        </div>
      )}

      {/* …y el resto del bloque en su orden publicado: 04, 05, 06. */}
      <ItemList
        items={bloque.reactivos.filter((r) => r.id !== 'FIS-PLAN-02')}
        responses={responses}
        onChange={onChange}
        showFieldId={showFieldId}
      />

      {/* Generation — automatic on signing in production; explicit here, and it
          says why. */}
      <div className="rounded-2xl border border-turquesa/45 bg-turquesa/12 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={completos.length === 0 || !residentId}
            onClick={onGenerar}
            className="btn-primary min-h-[44px] px-4 inline-flex items-center gap-2 text-[13.5px] disabled:opacity-45"
          >
            <Layers className="w-4 h-4" />
            {lang === 'en' ? 'Generate nursing cards' : 'Generar tarjetas de enfermería'} ({completos.length})
          </button>
          {resultado && resultado.tarjetas?.length > 0 && (
            <p className="mt-2 text-[11.5px] text-brand-muted">
              {/* Manual §6, verbatim: «Las tarjetas aparecen en la agenda del
                  Módulo 6 y en la pantalla de turno de enfermería». Sólo la
                  segunda mitad existe; callar la primera hacía creer que el
                  destino publicado estaba completo. */}
              {lang === 'en'
                ? 'Published destinations: Module 6’s agenda and the nursing shift screen. Only the shift screen exists — the Module 6 agenda does not receive them yet.'
                : 'Destinos publicados: la agenda del Módulo 6 y la pantalla de turno de enfermería. Sólo existe la pantalla de turno — la agenda del Módulo 6 todavía no las recibe.'}
            </p>
          )}
          {resultado && resultado.guardado === false && (
            <p className="mt-2 text-[12px] text-red-900 bg-red-500/10 border border-red-500/45 rounded-2xl px-3 py-2">
              {lang === 'en'
                ? 'The cards were generated but could NOT be stored on this device (storage full or private mode). Nursing will not see them.'
                : 'Las tarjetas se generaron pero NO se pudieron guardar en este dispositivo (almacenamiento lleno o modo privado). Enfermería no las verá.'}
            </p>
          )}
          {confirmaRegenerar && (
            <p className="mt-2 text-[12px] text-amber-800 bg-amber-500/12 border border-amber-500/40 rounded-2xl px-3 py-2">
              {lang === 'en'
                ? `Regenerating replaces the current cards and erases ${marcasExistentes} nursing mark(s) — the adherence record so far. Press again to confirm.`
                : `Regenerar reemplaza las tarjetas actuales y borra ${marcasExistentes} marca(s) de enfermería — la adherencia registrada hasta ahora. Pulse de nuevo para confirmar.`}
            </p>
          )}
          {tarjetas.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink">
              <ClipboardList className="w-3.5 h-3.5 text-turquesa-txt" />
              {tarjetas.length} {lang === 'en' ? 'active cards in F-06' : 'tarjetas activas en F-06'}
              {adherencia.pct != null && (
                <span className="text-brand-muted">
                  · {lang === 'en' ? 'adherence' : 'adherencia'} {adherencia.pct} %
                </span>
              )}
            </span>
          )}
        </div>
        {!residentId && (
          <p className="mt-1.5 text-[11.5px] text-brand-muted">
            {lang === 'en' ? 'Select a resident to generate cards.' : 'Seleccione un residente para generar tarjetas.'}
          </p>
        )}
        {resultado?.incompletos.length > 0 && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[12px] text-amber-700">
            <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            {lang === 'en'
              ? `${resultado.incompletos.length} selected exercises were NOT turned into cards because their six mandatory fields are incomplete.`
              : `${resultado.incompletos.length} ejercicios seleccionados NO se convirtieron en tarjeta porque sus seis campos obligatorios están incompletos.`}
          </p>
        )}
        <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] text-brand-muted">
          <Lock className="w-3 h-3 shrink-0 mt-0.5" />
          {lang === 'en'
            ? 'In production this happens automatically on signing. Signing awaits Direction and Legal, so here it is an explicit button. Nobody is notified: there is no server.'
            : 'En producción esto ocurre automáticamente al firmar. La firma está pendiente de Dirección y Legal, por eso aquí es un botón explícito. No se notifica a nadie: no hay servidor.'}
        </p>
      </div>
    </div>
  )
}
