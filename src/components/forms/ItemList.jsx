import { Lock, Target, ArrowRightCircle } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { CONTROLS } from './controls'
import CaptureItem from '../capture/CaptureItem'
import { tareaActiva } from './tareas'
import ProximaVisita from './ProximaVisita'

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

/**
 * Renders standalone reactivos — the ones that belong to a block rather than to
 * a scale (the directed interview, the judgement, the plan, the alerts).
 *
 * Handles three things the scale renderer does not need:
 *  · `muestraSi` — a follow-up that only appears once its parent is answered,
 *    e.g. FIS-ENT-02b «¿Qué dejó de hacer?» after answering "Sí" to the fear of
 *    falling, exactly as the cuadernillo lays it out.
 *  · `bloqueado` — a reactivo the specification requires that we could not
 *    build, rendered with its reason instead of omitted.
 *  · META — the cycle goal, which the spec requires to carry indicator, target
 *    value and week together.
 */

/** FIS-JUI-02 · «El sistema obliga a que la meta contenga indicador + valor
 *  objetivo + semana», and rejects goals like "dar continuidad a la brevedad". */
function MetaCiclo({ item, value, onChange, showFieldId }) {
  const { lang } = useLanguage()
  const v = value ?? {}
  const completa = Boolean(v.indicador?.trim() && v.valor?.toString().trim() && v.semana)

  const field = (clave, label, extra = {}) => (
    <label className="flex-1 min-w-[150px]">
      <span className="block text-[11px] uppercase tracking-wide text-brand-muted mb-1">{label}</span>
      <span className="glass-input min-h-[44px] flex items-center px-3">
        <input
          {...extra}
          value={v[clave] ?? ''}
          onChange={(e) => onChange({ ...v, [clave]: e.target.value })}
          className="w-full bg-transparent outline-none text-[14px] text-ink"
        />
      </span>
    </label>
  )

  return (
    <CaptureItem item={item} showFieldId={showFieldId} answered={completa}>
      <div className="flex flex-wrap gap-3">
        {field('indicador', lang === 'en' ? 'Indicator' : 'Indicador', {
          placeholder: lang === 'en' ? 'e.g. SPPB' : 'p. ej. SPPB',
        })}
        {field('valor', lang === 'en' ? 'Target value' : 'Valor objetivo', { placeholder: '7', inputMode: 'decimal' })}
        {field('semana', lang === 'en' ? 'Target week' : 'Semana objetivo', {
          placeholder: '14',
          inputMode: 'numeric',
          type: 'number',
          min: 1,
          max: 16,
        })}
      </div>
      {completa && (
        <p className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-turquesa/18 border border-turquesa/45 text-[13px] text-ink">
          <Target className="w-3.5 h-3.5 text-turquesa-txt" />
          {v.indicador} → {v.valor} · {lang === 'en' ? 'week' : 'semana'} {v.semana}
        </p>
      )}
      {item.pendiente && <p className="mt-2 text-[11.5px] text-amber-700">{t(item.pendiente, lang)}</p>}
    </CaptureItem>
  )
}

/**
 * Some reactivos do more than record an answer: they hand work to somebody.
 * F-02 is explicit about two, and about why they are not dietary advice —
 * «la opción "para no molestar al personal" es un hallazgo real y NO es un
 * problema nutricional: es operativo. Al marcarla, el sistema genera una tarea
 * para el supervisor de enfermería, no sólo una recomendación dietética.»
 *
 * The task is shown, not sent: there is no server to route it to. Saying so is
 * the point — a specialist who believes the referral went out will not make the
 * call themselves.
 */
function TareaGenerada({ tarea }) {
  const { lang } = useLanguage()
  return (
    <div className="-mt-3 mb-5 rounded-2xl border border-violeta/35 bg-violeta/10 px-4 py-3 flex gap-3">
      <ArrowRightCircle className="w-4 h-4 text-violeta shrink-0 mt-0.5" />
      <div className="text-[12.5px] leading-relaxed text-ink">
        <b>{t(tarea.titulo, lang)}</b>
        <div className="text-brand-muted mt-0.5">
          {lang === 'en' ? 'Destination' : 'Destino'}: {t(tarea.destino, lang)} ·{' '}
          <b className="text-ink">
            {lang === 'en'
              ? 'not sent — this prototype has no server to route it'
              : 'no se ha enviado — este prototipo no tiene servidor que la encamine'}
          </b>
        </div>
      </div>
    </div>
  )
}

/**
 * A reactivo the specification requires that we could not build.
 *
 * It goes through CaptureItem like every other control rather than drawing its
 * own header. Doing it by hand cost two things: the field id was printed
 * unconditionally — the Guide says it "no se muestra al especialista, sí al
 * desarrollador", so four blocked reactivos across four forms were leaking a
 * raw id to clinicians — and the ✚ marker never rendered, so ENF-EVT-02i, whose
 * identifier IS ours, was the one field on screen claiming to be the
 * booklet's.
 */
function Bloqueado({ item, showFieldId }) {
  const { lang } = useLanguage()
  return (
    <CaptureItem item={item} showFieldId={showFieldId} required={false} answered>
      <div className="rounded-2xl border border-brand-muted/35 bg-white/40 px-4 py-3 flex gap-3">
        <Lock className="w-3.5 h-3.5 text-brand-muted shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-[12px] leading-relaxed text-brand-muted">{t(item.bloqueado.motivo, lang)}</p>
          {/* What the booklet prints for this reactivo is published content and
              belongs on screen even while the control is not built: hiding it
              makes the paper form and the tablet disagree on what was asked. */}
          {item.opciones?.length > 0 && (
            <div className="mt-2">
              <div className="text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">
                {lang === 'en' ? 'Printed in the booklet' : 'Impreso en el cuadernillo'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {item.opciones.map((o) => (
                  <span
                    key={o.clave ?? o.valor}
                    className="px-2.5 py-1 rounded-pill bg-white/55 border border-white/70 text-[12px] text-ink"
                  >
                    {t(o.label, lang)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </CaptureItem>
  )
}

export default function ItemList({
  items,
  responses,
  onChange,
  showFieldId,
  disabled = false,
  // Sólo los usa el reactivo de cierre derivado; el resto de la lista los ignora.
  formato = null,
  cycle = null,
  ahora = null,
  cicloCargando = false,
  cicloError = false,
}) {
  const { lang } = useLanguage()

  return (
    <div>
      {items.map((item) => {
        if (item.bloqueado) return <Bloqueado key={item.id} item={item} showFieldId={showFieldId} />

        // A follow-up stays hidden until its parent answer calls for it —
        // either by matching a value (`muestraSi`) or by being anything other
        // than one (`muestraSiDistinto`, e.g. MED-07c is mandatory whenever the
        // medication decision is not "sin cambios").
        if (item.muestraSi && responses[item.muestraSi.campo] !== item.muestraSi.igual) return null
        if (item.muestraSiDistinto) {
          const v = responses[item.muestraSiDistinto.campo]
          if (v == null || v === item.muestraSiDistinto.de) return null
        }
        // NUT-ENT-07b appears for two of the four classifications — «obligatorio
        // si se niega» covers both "contraindicada" and "requiere valoración
        // médica», so the condition is a set, not a single value.
        if (item.muestraSiEnConjunto && !item.muestraSiEnConjunto.en.includes(responses[item.muestraSiEnConjunto.campo])) {
          return null
        }

        // El reactivo de cierre lo deriva el sistema del calendario publicado
        // (§11) y del ciclo del residente — el cuadernillo lo marca
        // «autocalculada por el sistema», así que no es una pregunta.
        if (item.derivado === 'PROXIMA_VISITA') {
          return (
            <CaptureItem key={item.id} item={item} showFieldId={showFieldId} required={false} answered>
              <ProximaVisita
                formato={formato}
                cycle={cycle}
                ahora={ahora}
                cargando={cicloCargando}
                error={cicloError}
              />
            </CaptureItem>
          )
        }

        // Un enunciado impreso que introduce a los reactivos que le siguen —
        // PSI-PLAN-04 «Guion breve para enfermería: qué decir y qué evitar ante
        // una conducta concreta», y debajo sus tres campos rotulados.
        //
        // NO es un noveno componente de captura: no captura nada. Es la línea
        // que el cuadernillo imprime encima de un grupo de campos, y sin ella
        // los campos quedan sueltos y el especialista no sabe de qué conducta
        // se le está hablando. Mismo criterio que META y que PROXIMA_VISITA:
        // se resuelve aquí, no añadiendo una entrada a CONTROLS, que es donde
        // vive la lista cerrada del §4.
        if (item.tipo === 'ENUNCIADO') {
          return (
            <p key={item.id} className="mb-2 text-[14px] leading-snug text-ink">
              {showFieldId && (
                <span className="mr-2 font-mono text-[10px] text-brand-muted/80 glass-chip px-2 py-0.5">{item.id}</span>
              )}
              {t(item.texto, lang)}
            </p>
          )
        }

        if (item.tipo === 'META') {
          return (
            <MetaCiclo
              key={item.id}
              item={item}
              value={responses[item.id]}
              onChange={(v, lectura) => onChange(item.id, v, lectura)}
              showFieldId={showFieldId}
            />
          )
        }

        const Control = CONTROLS[item.tipo]
        if (!Control) {
          return (
            <div key={item.id} className="mb-5 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-[12.5px] text-red-800">
              <b>{item.id}</b> —{' '}
              {lang === 'en' ? 'no capture control for tipo' : 'sin control de captura para el tipo'}{' '}
              <code className="font-mono">{item.tipo}</code>
            </div>
          )
        }

        const tarea = tareaActiva(item, responses[item.id])
        return (
          <div key={item.id}>
            <Control
              item={item}
              value={responses[item.id]}
              showFieldId={showFieldId}
              disabled={disabled}
              onChange={(v, lectura) => onChange(item.id, v, lectura)}
            />
            {tarea && <TareaGenerada tarea={tarea} />}
          </div>
        )
      })}
    </div>
  )
}
