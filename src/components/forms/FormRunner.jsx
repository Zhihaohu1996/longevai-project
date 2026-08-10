import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Lock, Info, AlertTriangle, Check, Clock, Save, CircleAlert, CircleCheck, ArrowUp, ArrowDown, Minus } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import ScaleForm from './ScaleForm'
import ItemList from './ItemList'
import ContextoPrecargado from './ContextoPrecargado'
import TamizajeSeguridad from './TamizajeSeguridad'
import RevisionAutomatica from './RevisionAutomatica'
import BateriaCuantitativa from './BateriaCuantitativa'
import CuadroPrioridades from './CuadroPrioridades'
import AntropometriaDerivada from './AntropometriaDerivada'
import TarjetasTurno from './TarjetasTurno'
import PlanEjecutable from './PlanEjecutable'
import TarjetasDelPlan from './TarjetasDelPlan'
import Identificacion from './Identificacion'
import ConsecuenciasCaida from './ConsecuenciasCaida'
import DisparosCruzados from './DisparosCruzados'
import EstadoCumplimiento from './EstadoCumplimiento'
import SalidasAutomaticas from './SalidasAutomaticas'
import { estadoVgi } from './bateria'
import { getScale } from '../../scales'
import { evaluate, claveDeLectura, deltaVsPrevious } from '../../scales/engine'

/**
 * Runs a form definition as the seven-block wizard the Manual §3 fixes.
 *
 * Capture rules honoured here (Guía §2): "un bloque por pantalla, con barra de
 * progreso. Nunca se pide desplazamiento horizontal."
 *
 * Blocks the specification requires but we could not build carry `bloqueado`
 * with a reason, and that reason is rendered. Leaving a plausible-looking empty
 * panel instead would be worse than useless during the Stage 3 pilot: the
 * clinician has to be able to tell "not built yet, and why" from "nothing to
 * show for this resident".
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

/**
 * De qué tipo de valoración persistida sale «el puntaje de la visita anterior»
 * de cada escala.
 *
 * Son DOS de las diez. `AssessmentType` sólo tiene BARTHEL, GDS, WHOQOL, TUG,
 * MMSE y BMI, así que SPPB, Tinetti-POMA, FES-I, Soledad, Lawton, MNA-SF,
 * SARC-F y EAT-10 no tienen ninguna visita anterior guardada en la plataforma —
 * ni vieja ni reciente. Para ésas, la comparación que publica el §4 no es que
 * esté mal hecha: es que todavía no hay con qué hacerla, y la fila lo dice en
 * lugar de dibujar una flecha inventada.
 */
const TIPO_PERSISTIDO = { GDS_15: 'GDS', BARTHEL: 'BARTHEL' }

/**
 * The line the cuadernillo prints under every core-battery scale —
 * «SPPB TOTAL: /12 → 0–4 limitación grave · 5–6 moderada · …» — kept live
 * while the specialist captures. It was printed on paper and missing on the
 * tablet, which made the tablet the worse instrument of the two.
 *
 * Y, desde el §4, «el puntaje se muestra en vivo junto al de la visita
 * anterior, con flecha y diferencia». La maquinaria estaba entera —
 * `deltaVsPrevious` con los umbrales del Anexo C, y su regla de que por debajo
 * del umbral se reporta «estable»— pero ScaleForm se invocaba sin
 * `previousTotal`, así que el veredicto salía SIN_COMPARACION siempre y la
 * flecha no se dibujaba en ningún formato real.
 */
function TotalEnVivo({ def, r, previo = null, cargando = false }) {
  const { lang } = useLanguage()
  if (!def?.rango) return null
  const estratos = (def.puntosCorte ?? [])
    .map((b) => `${b.min}–${b.max} ${t(b.label, lang)}`)
    .join(' · ')

  const d = previo != null && r?.total != null ? deltaVsPrevious(def, r.total, previo) : null
  const Flecha =
    d == null || d.diff == null || d.diff === 0
      ? Minus
      : d.diff > 0 === (def.mayorEsMejor !== false)
        ? ArrowUp
        : ArrowDown
  const dicho = {
    ESTABLE: { es: 'estable', en: 'stable' },
    MEJORA: { es: 'mejoría', en: 'improvement' },
    DETERIORO: { es: 'deterioro', en: 'deterioration' },
    SIN_UMBRAL: { es: 'sin umbral publicado en el Anexo C', en: 'no threshold published in Anexo C' },
    SIN_COMPARACION: { es: 'sin visita previa', en: 'no previous visit' },
  }[d?.veredicto]

  return (
    <p className="mt-3 text-[13px] text-ink">
      {def.clave} TOTAL:{' '}
      <b className="tabular-nums">{r?.total ?? '—'}</b> / {def.rango[1]}
      {r?.total != null && r?.banda && (
        <span className="ml-1.5 font-medium">→ {t(r.banda.label, lang)}</span>
      )}

      {/* La flecha sigue el veredicto del Anexo C, no el signo crudo: «por
          debajo del umbral, reporta "estable"». */}
      {d && (
        <span className="ml-2 inline-flex items-center gap-1 text-[12.5px] text-brand-muted">
          <Flecha className="w-3.5 h-3.5" />
          <span className="tabular-nums">
            {lang === 'en' ? 'previous' : 'anterior'} {previo}
            {d.diff != null && ` · ${d.diff > 0 ? `+${d.diff}` : d.diff}`}
          </span>
          {dicho && <span>{t(dicho, lang)}</span>}
        </span>
      )}

      {/* Sin comparación posible, la razón. Callarla dejaba al especialista
          creyendo que la escala nunca se le había aplicado al residente. */}
      {!d && !cargando && (
        <span className="ml-2 text-[12px] text-brand-muted">
          {TIPO_PERSISTIDO[def.clave]
            ? lang === 'en'
              ? '· no previous visit on file for this resident'
              : '· sin visita anterior registrada para este residente'
            : lang === 'en'
              ? `· ${def.clave} is not persisted yet, so there is no previous visit to compare against`
              : `· ${def.clave} todavía no se persiste, así que no hay visita anterior contra la cual comparar`}
        </span>
      )}

      {/* Los estratos publicados bajo el total, que es como los imprime el
          cuadernillo: «SPPB TOTAL: /12 → 0–4 limitación grave · 5–6 moderada…» */}
      {estratos && <span className="block text-[11.5px] text-brand-muted mt-0.5">{estratos}</span>}
    </p>
  )
}

/**
 * The block strip doubles as the jump control, so each segment is a real tap
 * target even though it draws as a 6px bar. `py-[19px] -my-[19px]` grows the
 * button box to 44px while the negative margin keeps the strip 6px tall in the
 * layout — the finger gets the target the eye does not need to see. The gap
 * below is 20px so the enlarged box never covers the content underneath.
 *
 * A 6px-tall control is not a control on a tablet, which is the device this is
 * captured on: it is a decoration that occasionally reacts.
 */
function Progress({ bloques, actual, onJump }) {
  const { lang } = useLanguage()
  return (
    <div className="flex items-center gap-1.5 mb-5" role="tablist">
      {bloques.map((b, i) => {
        const done = i < actual
        const here = i === actual
        return (
          <button
            key={b.clave}
            type="button"
            role="tab"
            aria-selected={here}
            aria-label={
              b.n == null
                ? t(b.titulo, lang) || b.clave
                : `${lang === 'en' ? 'Block' : 'Bloque'} ${b.n}`
            }
            onClick={() => onJump(i)}
            className="flex-1 py-[19px] -my-[19px] bg-transparent"
          >
            <span
              className={[
                'block h-1.5 w-full rounded-pill transition-colors',
                here ? 'bg-turquesa-txt' : done ? 'bg-turquesa/50' : 'bg-white/60',
              ].join(' ')}
            />
          </button>
        )
      })}
    </div>
  )
}

function Pendiente({ texto }) {
  const { lang } = useLanguage()
  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex gap-3 mb-4">
      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
      <p className="text-[12.5px] leading-relaxed text-amber-900">{t(texto, lang)}</p>
    </div>
  )
}

function Bloqueado({ motivo }) {
  const { lang } = useLanguage()
  return (
    <div className="rounded-2xl border border-brand-muted/35 bg-white/40 px-4 py-5 flex gap-3">
      <Lock className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
      <div>
        <p className="font-display font-semibold text-[13.5px] text-ink mb-1">
          {lang === 'en' ? 'Not built — pending an external definition' : 'Sin construir — pendiente de una definición externa'}
        </p>
        <p className="text-[12.5px] leading-relaxed text-brand-muted">{t(motivo, lang)}</p>
      </div>
    </div>
  )
}

/** Block 1 — the preloaded context, with each row's source and availability. */
function Contexto({ filas }) {
  const { lang } = useLanguage()
  return (
    <div className="space-y-2">
      {filas.map((f, i) => (
        <div key={i} className="flex items-start gap-3 px-3 py-2.5 rounded-2xl bg-white/45 border border-white/60">
          <span
            className={[
              'shrink-0 mt-1 w-2 h-2 rounded-full',
              f.disponible === true ? 'bg-emerald-500' : f.disponible === 'PARCIAL' ? 'bg-amber-500' : 'bg-brand-muted/40',
            ].join(' ')}
          />
          <div className="flex-1">
            <div className="text-[13.5px] text-ink">{t(f.dato, lang)}</div>
            <div className="text-[11.5px] text-brand-muted">{t(f.fuente, lang)}</div>
            {f.alertaSi && (
              <div className="text-[11.5px] text-ink mt-0.5">
                <span className="text-brand-muted">{lang === 'en' ? 'Automatic alert if' : 'Alerta automática si'}: </span>
                {t(f.alertaSi, lang)}
              </div>
            )}
            {f.falta && <div className="text-[11.5px] text-amber-700 mt-0.5">{t(f.falta, lang)}</div>}
          </div>
          <span className="shrink-0 text-[11px] text-brand-muted">
            {f.disponible === true
              ? lang === 'en' ? 'available' : 'disponible'
              : f.disponible === 'PARCIAL'
                ? lang === 'en' ? 'partial' : 'parcial'
                : lang === 'en' ? 'pending' : 'pendiente'}
          </span>
        </div>
      ))}
      <p className="text-[11.5px] text-brand-muted pt-1">
        {lang === 'en'
          ? 'Values are not wired to live data in this prototype; the rows show what the block will carry and where each comes from.'
          : 'En este prototipo los valores no están conectados a datos reales; las filas muestran qué llevará el bloque y de dónde sale cada dato.'}
      </p>
    </div>
  )
}

/**
 * Printed identically at the foot of Block 7 in all five cuadernillos, so it
 * belongs to the form anatomy rather than to any one format. It was missing
 * from F-01, F-03 and F-04 until an F-05 check caught it.
 *
 * Nothing behind it is implemented: there is no server to time 72 hours or to
 * escalate, so the screen states the rule and says plainly that it is not
 * running. A specialist must not read a printed SLA as a working one.
 */
const SLA_ALERTAS = {
  es: 'SLA de respuesta a alertas: 72 horas. Si nadie actúa, el sistema escala automáticamente a Gerontología y después a Dirección Médica.',
  en: 'Alert response SLA: 72 hours. If nobody acts, the system escalates automatically to Gerontology and then to Medical Direction.',
}

/** Where the Cuadro de Prioridades (its problems and GER-VOZ-01) is stored. */
const CUADRO_KEY = 'GER-CUADRO-01'

/**
 * The two hard blocks of F-05, shown live instead of only firing at the end:
 * "la VGI no se puede firmar si algún campo de este bloque queda vacío" and
 * Manual §7.3 "una valoración no se puede firmar sin los campos obligatorios ni
 * sin vincularse a un problema del Cuadro de Prioridades".
 *
 * A gate the geriatrician only meets after 45 minutes of capture is a gate that
 * costs a visit; this one is readable while there is still time to act on it.
 */
function ListaDeFirma({ estado }) {
  const { lang } = useLanguage()
  const MOTIVO = {
    BATERIA_INCOMPLETA: (m) =>
      lang === 'en'
        ? `${m.n} of the twelve battery domains are neither captured nor marked "not measurable" with a reason`
        : `${m.n} de los doce dominios de la batería no están capturados ni marcados «no medible» con motivo`,
    SIN_VOZ: () =>
      lang === 'en' ? 'GER-VOZ-01, the resident’s own words, is empty' : 'GER-VOZ-01, la voz del residente, está vacía',
    SIN_PROBLEMA: () =>
      lang === 'en'
        ? 'No complete problem in the Cuadro de Prioridades — no specialist plan could be linked to anything'
        : 'Ningún problema completo en el Cuadro de Prioridades — ningún plan de especialista podría vincularse a nada',
    PROBLEMA_INCOMPLETO: (m) =>
      lang === 'en'
        ? m.n === 1
          ? '1 started problem row is missing required columns'
          : `${m.n} started problem rows are missing required columns`
        : m.n === 1
          ? '1 problema iniciado tiene columnas obligatorias vacías'
          : `${m.n} problemas iniciados tienen columnas obligatorias vacías`,
    EXCEDE_MAXIMO: (m) =>
      lang === 'en' ? `More than the maximum of ${m.n} problems` : `Más del máximo de ${m.n} problemas`,
  }

  if (estado.puedeFirmar) {
    return (
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-3 flex gap-3 mb-3">
        <CircleCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <p className="text-[12.5px] leading-relaxed text-emerald-900">
          {lang === 'en'
            ? 'Every field the rule requires is filled. The signature itself is still disabled for the reason below.'
            : 'Todos los campos que exige la regla están llenos. La firma sigue deshabilitada por el motivo de abajo.'}
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 mb-3">
      <p className="font-display font-semibold text-[13px] text-amber-900 mb-1.5">
        {lang === 'en' ? 'What still blocks the signature' : 'Qué impide firmar todavía'}
      </p>
      <ul className="space-y-1.5">
        {estado.motivos.map((m) => (
          <li key={m.clave} className="flex gap-2 text-[12.5px] leading-snug text-amber-900">
            <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{MOTIVO[m.clave]?.(m) ?? m.clave}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function FormRunner({
  form,
  responses,
  onChange,
  showFieldId,
  onSaveDraft,
  savedAt,
  residentId = null,
  residente = null,
  farmacosActivos = null,
  adherencia = null,
  // «o hubo al menos una caída en el ciclo» — resolved by the panel that owns
  // the resident, so this component stays free of data fetching and clocks.
  caidas = null,
  // Sólo los consume el reactivo de cierre «próxima visita programada».
  // «El puntaje se muestra en vivo junto al de la visita anterior» (Manual §4).
  // Lo trae el panel, que es quien tiene al residente: este componente no pide
  // datos ni conoce relojes. Objeto {AssessmentType: fila}, tal como lo
  // devuelve useLatestAssessments.
  escalasUltimas = null,
  escalasCargando = false,
  cycle = null,
  cicloCargando = false,
  cicloError = false,
  ahora = null,
}) {
  const { lang } = useLanguage()
  const [i, setI] = useState(0)
  const bloques = form.bloques
  const b = bloques[i]

  /** Scores for every scale the form embeds, so conditionals can read them. */
  const scores = useMemo(() => {
    const out = {}
    for (const bl of bloques) {
      for (const s of bl.secciones ?? []) if (s.escala) out[s.escala] = evaluate(getScale(s.escala), responses)
      for (const c of bl.condicionales ?? []) if (c.escala) out[c.escala] = evaluate(getScale(c.escala), responses)
    }
    return out
  }, [bloques, responses])

  /**
   * El total de la visita anterior de una escala, o null si la plataforma no lo
   * tiene. Devolver 0 o el total en vivo por defecto habría dibujado una flecha
   * contra una comparación inexistente, que es lo contrario de lo que pide el
   * Anexo C.
   */
  const previoDe = (clave) => {
    const tipo = TIPO_PERSISTIDO[clave]
    if (!tipo) return null
    const fila = escalasUltimas?.[tipo]
    return fila?.score != null ? Number(fila.score) : null
  }

  /**
   * One clause of a trigger. Returns true, false, or null when the platform
   * cannot answer — null is not false, and the difference is clinical: a
   * resident whose fall history is unknown has not been shown to be fall-free.
   */
  const clausula = (d) => {
    if (d?.escala) {
      const s = scores[d.escala]
      const v = d.sobre === 'total' ? s?.total : s?.subtotals?.[d.sobre]
      if (v == null) return false // the specialist simply has not answered yet
      return d.op === 'lte' ? v <= d.valor : v >= d.valor
    }
    if (d?.campo) return responses[d.campo] === d.igual
    // Conditions read from the platform rather than from this form's answers.
    if (d?.contexto === 'CAIDA_EN_CICLO') {
      if (caidas?.estado === 'SIN_DATOS') return null
      return caidas?.estado === 'SI'
    }
    return false
  }

  /** «SPPB ≤ 6 **o** hubo al menos una caída en el ciclo» — the booklet's own
   *  disjunction, so a trigger can carry more than one way to fire. */
  const clausulasDe = (c) => c.disparador?.o ?? [c.disparador]

  const activo = (c) => clausulasDe(c).some((d) => clausula(d) === true)

  /** A clause that could not be evaluated, so the screen can say which. */
  const indeterminadas = (c) => clausulasDe(c).filter((d) => clausula(d) === null)

  /** Which half actually fired, for the banner above the unfolded scale. */
  const motivoActivo = (c) => clausulasDe(c).find((d) => clausula(d) === true)?.motivo ?? c.motivo

  /**
   * A control may report a value AND the raw reading behind it (the stopwatch
   * reports the score plus the attempt times). The reading goes to its sibling
   * key so «Se registra el mejor de dos intentos» is literally true — this
   * used to drop the second argument on the floor.
   */
  const set = (id, v, lectura) => {
    onChange(id, v)
    if (lectura !== undefined) onChange(claveDeLectura(id), lectura ?? null)
  }

  // F-05 only: the battery feeds the Cuadro de Prioridades, and both feed the
  // signing gate. A form without those blocks gets `vgi === null` and the
  // signature panel renders exactly as it did before.
  const bateria = bloques.find((x) => x.tipoSeccion === 'BATERIA_CUANTITATIVA')
  const dominios = bateria?.dominios ?? []
  const cuadro = bloques.find((x) => x.tipoSeccion === 'CUADRO_PRIORIDADES')
  const vgi =
    bateria && cuadro
      ? estadoVgi({
          dominios,
          respuestas: responses,
          problemas: responses[CUADRO_KEY]?.problemas ?? [],
          voz: responses[CUADRO_KEY]?.voz ?? '',
        })
      : null

  return (
    <div>
      <Progress bloques={bloques} actual={i} onJump={setI} />

      <div className="flex items-baseline justify-between gap-3 mb-1">
        <h2 className="font-display font-semibold text-[17px] text-ink">
          {/* F-06 numbers none of its sections and gives no per-section minutes.
              Printing "undefined ·" or "undefined min" would be inventing a
              structure the booklet does not have. */}
          {b.n != null && <span className="text-brand-muted font-normal">{b.n} · </span>}
          {t(b.titulo, lang)}
        </h2>
        <span className="text-[11.5px] text-brand-muted shrink-0 inline-flex items-center gap-1">
          {b.minutos != null && (
            <>
              <Clock className="w-3 h-3" />
              {Array.isArray(b.minutos) ? `${b.minutos[0]}–${b.minutos[1]}` : b.minutos} min ·{' '}
            </>
          )}
          {b.llenaPor === 'SISTEMA'
            ? lang === 'en' ? 'system' : 'sistema'
            : b.llenaPor === 'ENFERMERIA'
              ? lang === 'en' ? 'nursing' : 'enfermería'
              : lang === 'en' ? 'specialist' : 'especialista'}
        </span>
      </div>
      {b.nota && <p className="text-[12px] text-brand-muted mb-4">{t(b.nota, lang)}</p>}

      {/* A block that declares its own renderer shows its own blocked state, with
          the published content the gap is made of. The generic notice is for
          blocks that have nothing else to say. */}
      {b.bloqueado && !b.tipoSeccion ? (
        <Bloqueado motivo={b.bloqueado.motivo} />
      ) : (
        <>
          {b.avisoParcial && <Pendiente texto={b.avisoParcial} />}

          {/* Block 0 — «autollenado por el sistema», and now actually filled */}
          {b.campos && (
            <Identificacion
              bloque={b}
              residente={residente}
              residentId={residentId}
              responses={responses}
              onChange={set}
              showFieldId={showFieldId}
            />
          )}

          {/* Block 1 — preloaded context. With a real resident the block reads
              the platform's own data; without one it falls back to describing
              what each row will carry. */}
          {/* Block 1. The panel is generic now: it renders the rows THIS form
              publishes and resolves the ones that name a live source. The old
              gate existed because the panel hard-coded F-01's seven rows and
              showed them inside F-02, F-03 and F-04. */}
          {b.filas &&
            (residentId ? <ContextoPrecargado bloque={b} residentId={residentId} /> : <Contexto filas={b.filas} />)}

          {/* F-05 Block 3 — the twelve-domain quantitative battery. It is a
              block, not a section: the whole screen is one table. */}
          {b.tipoSeccion === 'TARJETAS_TURNO' && <TarjetasTurno bloque={b} residentId={residentId} />}

          {/* F-01 Block 6 — the Manual §6 plan engine: the published protocol
              proposal, the six mandatory fields per exercise, and the
              plan-to-cards conversion. */}
          {b.tipoSeccion === 'PLAN_EJECUTABLE' && (
            <PlanEjecutable
              bloque={b}
              responses={responses}
              onChange={set}
              showFieldId={showFieldId}
              sppbTotal={scores.SPPB?.total ?? null}
              residentId={residentId}
            />
          )}

          {b.tipoSeccion === 'BATERIA_CUANTITATIVA' && (
            <BateriaCuantitativa bloque={b} responses={responses} onChange={set} showFieldId={showFieldId} />
          )}

          {/* F-05 Block 6 — Cuadro de Prioridades. It reads the battery so the
              evidence column can be filled from the score already captured. */}
          {b.tipoSeccion === 'CUADRO_PRIORIDADES' && (
            <CuadroPrioridades
              bloque={b}
              dominios={dominios}
              respuestas={responses}
              value={responses[CUADRO_KEY]}
              onChange={(v) => set(CUADRO_KEY, v)}
              showFieldId={showFieldId}
            />
          )}

          {/* Block 3 — sections, each a scale or a list of reactivos */}
          {b.secciones?.map((s, k) => (
            <section key={k} className={k ? 'mt-6 pt-5 border-t border-white/60' : ''}>
              <h3 className="font-display font-semibold text-[14.5px] text-ink mb-1">{t(s.titulo, lang)}</h3>
              {s.nota && <p className="text-[12px] text-brand-muted mb-3">{t(s.nota, lang)}</p>}
              {s.aviso && <Pendiente texto={s.aviso} />}
              {s.escala ? (
                <>
                  <ScaleForm
                    def={getScale(s.escala)}
                    responses={responses}
                    onChange={set}
                    showFieldId={showFieldId}
                  />
                  <TotalEnVivo
                    def={getScale(s.escala)}
                    r={scores[s.escala]}
                    previo={previoDe(s.escala)}
                    cargando={escalasCargando}
                  />
                </>
              ) : s.tipoSeccion === 'REVISION_AUTOMATICA' ? (
                <RevisionAutomatica residentId={residentId} />
              ) : s.tipoSeccion === 'TAMIZAJE_SEGURIDAD' ? (
                <TamizajeSeguridad
                  items={s.reactivos}
                  responses={responses}
                  onChange={set}
                  showFieldId={showFieldId}
                />
              ) : (
                <>
                  <ItemList items={s.reactivos} responses={responses} onChange={set} showFieldId={showFieldId} formato={form.clave} cycle={cycle} ahora={ahora} cicloCargando={cicloCargando} cicloError={cicloError} />
                  {s.tipoSeccion === 'ANTROPOMETRIA' && <AntropometriaDerivada responses={responses} />}
                </>
              )}
            </section>
          ))}

          {/* Block 4 — conditionals */}
          {b.condicionales && (
            <div>
              {b.condicionales.length > 0 && b.condicionales.every((c) => !activo(c)) && (
                <p className="text-[13px] text-brand-muted px-4 py-6 text-center rounded-2xl bg-white/40 border border-white/60">
                  {lang === 'en'
                    ? 'No conditional scale is active. None of the triggers in Block 3 fired.'
                    : 'Ninguna escala condicional está activa. No se disparó ningún criterio del Bloque 3.'}
                </p>
              )}

              {/* A clause the platform cannot evaluate is not a clause that did
                  not fire. Saying "nothing triggered" while one half of a rule
                  is unreadable would hide a scale the cuadernillo requires. */}
              {b.condicionales.flatMap(indeterminadas).length > 0 && (
                <div className="mt-3 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex gap-3">
                  <CircleAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-[12px] leading-relaxed text-amber-900">
                    {lang === 'en'
                      ? 'One half of a trigger could not be evaluated, so "nothing fired" is not established:'
                      : 'Una mitad de un criterio no se pudo evaluar, así que «no se disparó nada» no está establecido:'}
                    <ul className="mt-1 space-y-0.5">
                      {b.condicionales.flatMap((c) =>
                        indeterminadas(c).map((d, k) => (
                          <li key={`${c.escala}-${k}`}>· {t(d.sinDatos ?? d.motivo, lang)}</li>
                        )),
                      )}
                    </ul>
                  </div>
                </div>
              )}
              {b.condicionalesPendientes?.length > 0 && (
                <div className="mt-4 rounded-2xl border border-brand-muted/30 bg-white/40 px-4 py-3">
                  <p className="font-display font-semibold text-[13px] text-ink mb-2">
                    {lang === 'en' ? 'Conditionals the booklet requires, not built yet' : 'Condicionales que pide el cuadernillo, sin construir'}
                  </p>
                  <ul className="space-y-1.5">
                    {b.condicionalesPendientes.map((c, k) => (
                      <li key={k} className="text-[12px] text-brand-muted">
                        <span className="text-ink">{t(c.disparo, lang)}</span> → {t(c.abre, lang)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {b.condicionales.map((c) => {
                if (!activo(c)) return null
                const def = getScale(c.escala)
                const r = scores[c.escala]
                return (
                  <section key={c.escala} className="mb-6">
                    <div className="rounded-2xl border border-violeta/35 bg-violeta/10 px-4 py-2.5 mb-3 text-[12.5px] text-ink">
                      <b>{t(motivoActivo(c), lang)}</b> — {lang === 'en' ? 'unfolded, cannot be skipped' : 'desplegada, no se puede saltar'}
                    </div>
                    <h3 className="font-display font-semibold text-[14.5px] text-ink mb-3">{t(c.titulo, lang)}</h3>
                    {c.pendiente && <Pendiente texto={c.pendiente} />}
                    <ScaleForm def={def} responses={responses} onChange={set} showFieldId={showFieldId} />
                    {r?.total != null && (
                      <p className="mt-2 text-[13px] text-ink">
                        {def.clave} <b className="tabular-nums">{r.total}</b> / {def.rango[1]} —{' '}
                        {t(r.banda?.label, lang)}
                      </p>
                    )}
                  </section>
                )
              })}
            </div>
          )}

          {/* Blocks 5, 6, 7 — plain reactivo lists */}
          {b.reactivos && <ItemList items={b.reactivos} responses={responses} onChange={set} showFieldId={showFieldId} formato={form.clave} cycle={cycle} ahora={ahora} cicloCargando={cicloCargando} cicloError={cicloError} />}

          {/* «Cada línea del plan se convierte en una tarjeta» para los
              formatos que declaran cuáles de sus líneas van a enfermería. */}
          {b.generaTarjetas?.length > 0 && (
            <TarjetasDelPlan bloque={b} form={form} responses={responses} residentId={residentId} />
          )}
          {b.clave === 'EVENTO' && responses['ENF-EVT-01'] === 'CAIDA' && <ConsecuenciasCaida />}

          {/* Where the specialist decides the alert they leave for the team.
              Matched structurally — the signature block, whatever it is called
              (F-01/F-03/F-04 say ALERTAS_FIRMA, F-02/F-05 say ALERTAS) — plus
              F-06's event block, which has no signature but is where a fall is
              recorded and rule 8 fires. */}
          {b.firma != null && <SalidasAutomaticas />}

          {b.firma != null && (
            <EstadoCumplimiento
              capturaIniciada={Object.keys(responses).length > 0}
              camposCompletos={vgi ? vgi.puedeFirmar : false}
            />
          )}

          {(b.firma != null || b.clave === 'EVENTO') && (
            <DisparosCruzados
              respuestas={responses}
              escalas={Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, v?.total]))}
              farmacosActivos={farmacosActivos}
              adherencia={adherencia}
            />
          )}

          {b.firma && (
            <div className="mt-5 pt-4 border-t border-white/60">
              <div className="rounded-2xl border border-brand-muted/30 bg-white/40 px-4 py-3 flex gap-3 mb-3">
                <Clock className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
                <div className="text-[12.5px] leading-relaxed text-brand-muted">
                  {t(SLA_ALERTAS, lang)}{' '}
                  <b className="text-ink">
                    {lang === 'en'
                      ? 'The countdown and the escalation are not running in this prototype: there is no server behind them.'
                      : 'El conteo y el escalamiento no están funcionando en este prototipo: no hay servidor detrás.'}
                  </b>
                </div>
              </div>
              {vgi && <ListaDeFirma estado={vgi} />}
              <Pendiente texto={b.firma.pendiente} />
              <button
                type="button"
                disabled
                className="btn-primary min-h-[44px] px-5 opacity-45 cursor-not-allowed inline-flex items-center gap-2 text-[14px]"
              >
                <Check className="w-4 h-4" />
                {lang === 'en' ? 'Sign the assessment' : 'Firmar la valoración'}
              </button>
            </div>
          )}
        </>
      )}

      {/* ── Navigation ─────────────────────────────────────────────────── */}
      <div className="mt-6 pt-4 border-t border-white/60 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setI((n) => Math.max(0, n - 1))}
          disabled={i === 0}
          className="glass-btn min-h-[44px] px-4 inline-flex items-center gap-1.5 text-[13.5px] disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          {lang === 'en' ? 'Back' : 'Atrás'}
        </button>

        <div className="flex items-center gap-2">
          {onSaveDraft && (
            <button
              type="button"
              onClick={onSaveDraft}
              className="glass-btn min-h-[44px] px-4 inline-flex items-center gap-1.5 text-[13px]"
            >
              <Save className="w-3.5 h-3.5" />
              {lang === 'en' ? 'Save draft' : 'Guardar borrador'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setI((n) => Math.min(bloques.length - 1, n + 1))}
            disabled={i === bloques.length - 1}
            className="btn-primary min-h-[44px] px-5 inline-flex items-center gap-1.5 text-[14px] disabled:opacity-40"
          >
            {lang === 'en' ? 'Continue' : 'Continuar'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {savedAt && (
        <p className="mt-2 text-[11.5px] text-brand-muted text-right">
          {lang === 'en' ? 'Draft saved' : 'Borrador guardado'} · {savedAt}
        </p>
      )}
    </div>
  )
}
