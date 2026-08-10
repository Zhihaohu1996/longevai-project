import { useState } from 'react'
import { Activity, AlertTriangle, ArrowDown, ArrowUp, Minus, Zap, Eye, EyeOff, Ban } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import ScaleForm from '../components/forms/ScaleForm'
import Scale0to10 from '../components/capture/Scale0to10'
import ChipMulti from '../components/capture/ChipMulti'
import NumberValidated from '../components/capture/NumberValidated'
import SuggestedText from '../components/capture/SuggestedText'
import ResidentQuote from '../components/capture/ResidentQuote'
import { getScale, NO_DISPONIBLES } from '../scales'
import { evaluate } from '../scales/engine'

/**
 * Component preview — Módulo 3, Etapa 2.
 *
 * A bench for the iPad capture components, the scale engine and the conditional
 * chain, so they can be exercised on a real screen before the F-01 form is
 * assembled around them. It renders NO resident data and calls no API:
 * everything comes from the definitions in src/scales, which is why the route
 * needs no session. Not part of the clinical product; delete it once F-01 ships.
 *
 * Every reactivo shown here is transcribed from the cuadernillo — F-01 for the
 * physiotherapy items, F-02 for the anthropometry one that demonstrates the
 * implausible-change warning.
 */

const SEMAFORO_STYLE = {
  RED: 'bg-red-500/15 border-red-500/40 text-red-800',
  AMBER: 'bg-amber-500/15 border-amber-500/40 text-amber-800',
  GREEN: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800',
}

const VEREDICTO = {
  MEJORA: { es: 'Mejoría', en: 'Improvement', icon: ArrowUp, cls: 'text-emerald-700' },
  DETERIORO: { es: 'Deterioro', en: 'Deterioration', icon: ArrowDown, cls: 'text-red-700' },
  ESTABLE: { es: 'Estable', en: 'Stable', icon: Minus, cls: 'text-brand-muted' },
  SIN_UMBRAL: { es: 'Sin umbral publicado', en: 'No published threshold', icon: Minus, cls: 'text-brand-muted' },
  SIN_COMPARACION: { es: 'Primera valoración', en: 'First assessment', icon: Minus, cls: 'text-brand-muted' },
}

/* ── Reactivos usados para demostrar los componentes 2, 3, 4, 6 y 8 ───────── */

const DOLOR = {
  id: 'FIS-ENT-05',
  texto: {
    es: 'Cuando camina o se mueve, ¿le duele algo? Marque la intensidad de hoy.',
    en: 'When walking or moving, does anything hurt? Mark today’s intensity.',
  },
}

// Verbatim from F-01: the preview used to drop «Fisioterapia» and add an
// invented exclusive «A nadie por ahora» to a PUBLISHED reactivo id — a demo
// page still may not rewrite Dirección's options. Exclusivity is demonstrated
// by the real forms that publish an exclusive option (F-03 «Nada en
// particular», F-04 «Ninguno») and by chips.test.js.
const NOTIFICAR = {
  id: 'FIS-ALERT-02',
  texto: { es: 'Notificar a', en: 'Notify' },
  opciones: [
    { valor: 'GERIATRIA', label: { es: 'Geriatría', en: 'Geriatrics' } },
    { valor: 'MEDICO_FAMILIAR', label: { es: 'Médico familiar', en: 'Family physician' } },
    { valor: 'GERONTOLOGA', label: { es: 'Gerontóloga', en: 'Gerontologist' } },
    { valor: 'ENFERMERIA', label: { es: 'Enfermería', en: 'Nursing' } },
    { valor: 'NUTRICION', label: { es: 'Nutrición', en: 'Nutrition' } },
    { valor: 'PSICOLOGIA', label: { es: 'Psicología', en: 'Psychology' } },
    { valor: 'FISIOTERAPIA', label: { es: 'Fisioterapia', en: 'Physiotherapy' } },
    { valor: 'FAMILIA', label: { es: 'Familia', en: 'Family' } },
  ],
}

// F-02 NUT-ANT-01/03. Chosen because it demonstrates both halves of componente
// 4 at once: a hard range and the implausible-change warning that finding 6 of
// the Manual's diagnosis asks for.
const PANTORRILLA = {
  id: 'NUT-ANT-01',
  texto: { es: 'Circunferencia de pantorrilla, pierna dominante', en: 'Calf circumference, dominant leg' },
  unidad: 'cm',
  rango: [15, 70],
  paso: 0.1,
  cambioImplausible: {
    delta: 2,
    exige: {
      es: 'Confirme la medición y responda si hay edema (NUT-ANT-03) antes de continuar.',
      en: 'Confirm the measurement and answer whether there is oedema (NUT-ANT-03) before continuing.',
    },
  },
}

// F-01 FIS-JUI-01 — the five phrases are the ones printed in the cuadernillo.
const JUICIO = {
  id: 'FIS-JUI-01',
  texto: { es: 'Interpretación funcional', en: 'Functional interpretation' },
  frasesSugeridas: [
    { es: 'Mejoría sostenida', en: 'Sustained improvement' },
    { es: 'Estable', en: 'Stable' },
    { es: 'Deterioro leve', en: 'Mild deterioration' },
    { es: 'Deterioro significativo', en: 'Significant deterioration' },
    { es: 'Primera valoración', en: 'First assessment' },
  ],
}

// F-01 FIS-ENT-06 — "el que más predice la adherencia al plan".
const META_SIGNIFICATIVA = {
  id: 'FIS-ENT-06',
  texto: { es: '¿Qué actividad le gustaría volver a hacer?', en: 'What activity would you like to do again?' },
  ayuda: {
    es: 'Se guarda como cita textual del residente y encabeza el informe a la familia.',
    en: 'Stored as the resident’s verbatim quote and heads the family report.',
  },
}

/** The previous visit's SPPB, so the Anexo C delta rule has a comparison. */
const VISITA_ANTERIOR_SPPB = 8
/** The previous calf measurement, so the implausible-change warning can fire. */
const PANTORRILLA_PREVIA = 31

function Metric({ label, value, sub }) {
  return (
    <div className="px-3 py-2 rounded-2xl bg-white/45 border border-white/60">
      <div className="text-[10.5px] uppercase tracking-wide text-brand-muted">{label}</div>
      <div className="font-display font-semibold text-[19px] text-ink tabular-nums leading-tight">{value}</div>
      {sub && <div className="text-[11px] text-brand-muted">{sub}</div>}
    </div>
  )
}

function Veredicto({ delta, def }) {
  const { lang } = useLanguage()
  const v = VEREDICTO[delta.veredicto]
  const Icon = v.icon
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] ${v.cls}`}>
      <Icon className="w-3.5 h-3.5" />
      {v[lang] ?? v.es}
      {delta.diff != null && (
        <span className="tabular-nums">
          ({delta.diff > 0 ? '+' : ''}
          {delta.diff})
        </span>
      )}
      {delta.veredicto === 'SIN_UMBRAL' && (
        <span className="text-brand-muted">
          · {def.clave} {lang === 'en' ? 'is not listed in Anexo C' : 'no figura en el Anexo C'}
        </span>
      )}
    </span>
  )
}

export default function CapturePreview() {
  const { lang } = useLanguage()
  const sppb = getScale('SPPB')
  const tinetti = getScale('TINETTI_POMA')

  const [rSppb, setRSppb] = useState({})
  const [rTinetti, setRTinetti] = useState({})
  const [dolor, setDolor] = useState(null)
  const [notificar, setNotificar] = useState([])
  const [pantorrilla, setPantorrilla] = useState(null)
  const [juicio, setJuicio] = useState('')
  const [meta, setMeta] = useState('')
  const [showFieldId, setShowFieldId] = useState(true)

  const evalSppb = evaluate(sppb, rSppb, VISITA_ANTERIOR_SPPB)
  const evalTinetti = evaluate(tinetti, rTinetti)
  const abreTinetti = evalSppb.disparadores.some((d) => d.abre === 'TINETTI_POMA')

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <header className="mb-5">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-turquesa-txt" />
            <h1 className="font-display font-bold text-[22px] text-ink">
              {lang === 'en' ? 'Capture component bank' : 'Banco de componentes de captura'}
            </h1>
          </div>
          <p className="text-[13px] text-brand-muted">
            {lang === 'en'
              ? 'Module 3 · Stage 2 — on-screen verification of the components, the scoring engine and the conditional chain, before assembling format F-01. This page reads no resident’s data.'
              : 'Módulo 3 · Etapa 2 — verificación en pantalla real de los componentes, el motor de cálculo y la cadena condicional, antes de armar el formato F-01. Esta página no lee datos de ningún residente.'}
          </p>
        </header>

        <div className="mb-5 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-[12.5px] leading-relaxed text-amber-900">
            <b>Provisional.</b> La redacción de los reactivos es la operativa del cuadernillo, no la versión validada
            en español. Modificar la redacción invalida los puntos de corte publicados, por lo que este contenido se
            sustituye — como versión nueva, nunca editando la existente — cuando Dirección Clínica lo entregue.
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFieldId((v) => !v)}
          className="mb-5 glass-btn px-3 py-2 text-[12.5px] inline-flex items-center gap-2"
        >
          {showFieldId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {showFieldId ? 'Ocultar identificadores de campo' : 'Mostrar identificadores de campo'}
          <span className="text-brand-muted">· solo desarrollo</span>
        </button>

        {/* ── Bloque 3 · Batería núcleo ──────────────────────────────────── */}
        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">
            3.1 · SPPB — Batería Corta de Desempeño Físico
          </h2>
          <p className="text-[12px] text-brand-muted mb-4">
            Componentes 1 «opción única grande» y 5 «cronómetro integrado» · el tiempo se convierte solo a puntaje
          </p>

          <ScaleForm
            def={sppb}
            responses={rSppb}
            onChange={(id, v) => setRSppb((r) => ({ ...r, [id]: v }))}
            showFieldId={showFieldId}
            previousTotal={VISITA_ANTERIOR_SPPB}
          />

          <div className="mt-3 pt-4 border-t border-white/60">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              <Metric label="Equilibrio" value={evalSppb.subtotals.equilibrio ?? '—'} sub="/ 4" />
              <Metric label="Marcha" value={evalSppb.subtotals.marcha ?? '—'} sub="/ 4" />
              <Metric label="Fuerza" value={evalSppb.subtotals.fuerza ?? '—'} sub="/ 4" />
              <Metric
                label="SPPB total"
                value={evalSppb.total ?? '—'}
                sub={evalSppb.missing.length ? `faltan ${evalSppb.missing.length}` : '/ 12'}
              />
            </div>

            {evalSppb.total != null && (
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-3 py-1.5 rounded-pill border text-[12.5px] font-medium ${SEMAFORO_STYLE[evalSppb.semaforo]}`}>
                  {evalSppb.banda.label[lang] ?? evalSppb.banda.label.es}
                </span>
                <Veredicto delta={evalSppb.delta} def={sppb} />
                <span className="text-[12px] text-brand-muted">· visita anterior {VISITA_ANTERIOR_SPPB}</span>
              </div>
            )}

            {evalSppb.total != null && evalSppb.delta.veredicto === 'ESTABLE' && evalSppb.delta.diff !== 0 && (
              <p className="mt-2 text-[12px] text-brand-muted">
                {lang === 'en'
                  ? `The change of ${Math.abs(evalSppb.delta.diff)} point(s) does not reach the published threshold of ${sppb.cambioRelevante}; the system reports «stable» and shows the trend.`
                  : `El cambio de ${Math.abs(evalSppb.delta.diff)} punto(s) no alcanza el umbral publicado de ${sppb.cambioRelevante}; el sistema reporta «estable» y muestra la tendencia.`}
              </p>
            )}
          </div>
        </section>

        {/* ── Bloque 4 · Condicional ─────────────────────────────────────── */}
        {abreTinetti && (
          <section className="glass-card p-5 mb-5 border-violeta/35">
            <div className="mb-4 rounded-2xl border border-violeta/35 bg-violeta/10 px-4 py-3 flex gap-3">
              <Zap className="w-4 h-4 text-violeta-txt shrink-0 mt-0.5" />
              <div className="text-[12.5px] text-ink">
                <b>SPPB ≤ 6 — se despliega Tinetti POMA</b>
                <div className="text-brand-muted text-[11.5px]">
                  Bloque 4 · una escala condicional no se puede saltar una vez desplegada
                </div>
              </div>
            </div>

            <h2 className="font-display font-semibold text-[16px] text-ink mb-1">4.1–4.2 · Tinetti POMA</h2>
            <p className="text-[12px] text-brand-muted mb-4">
              20 reactivos · equilibrio 16 + marcha 12 = 28 · renderizados desde la definición, no escritos en pantalla
            </p>

            <ScaleForm
              def={tinetti}
              responses={rTinetti}
              onChange={(id, v) => setRTinetti((r) => ({ ...r, [id]: v }))}
              showFieldId={showFieldId}
            />

            <div className="mt-3 pt-4 border-t border-white/60 flex flex-wrap items-center gap-2">
              <Metric
                label="Tinetti total"
                value={evalTinetti.total ?? '—'}
                sub={evalTinetti.missing.length ? `faltan ${evalTinetti.missing.length}` : '/ 28'}
              />
              {evalTinetti.total != null && (
                <span className={`px-3 py-1.5 rounded-pill border text-[12.5px] font-medium ${SEMAFORO_STYLE[evalTinetti.semaforo]}`}>
                  {evalTinetti.banda.label[lang] ?? evalTinetti.banda.label.es}
                </span>
              )}
            </div>
          </section>
        )}

        {/* ── Componentes sueltos ────────────────────────────────────────── */}
        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">Componente 4 · Número con validación</h2>
          <p className="text-[12px] text-brand-muted mb-4">
            Teclado numérico · rango permitido · avisa si el cambio contra la medición previa es implausible
          </p>
          <NumberValidated
            item={PANTORRILLA}
            value={pantorrilla}
            previo={PANTORRILLA_PREVIA}
            onChange={setPantorrilla}
            showFieldId={showFieldId}
          />
          <p className="text-[11.5px] text-brand-muted">
            {lang === 'en'
              ? 'Try 34 (an implausible jump from 31) and 1.85 (out of range).'
              : 'Pruebe 34 (salto implausible frente a 31) y 1.85 (fuera de rango).'}
          </p>
        </section>

        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">Componente 2 · Escala 0 a 10</h2>
          <p className="text-[12px] text-brand-muted mb-4">
            {lang === 'en'
              ? 'Eleven buttons in a row, a label at each end, never a keyboard'
              : 'Once botones en una fila, etiqueta en los extremos, nunca teclado'}
          </p>
          <Scale0to10 item={DOLOR} value={dolor} onChange={setDolor} showFieldId={showFieldId} />
        </section>

        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">
            Componente 6 · Texto con frases sugeridas
          </h2>
          <p className="text-[12px] text-brand-muted mb-4">
            De 3 a 5 frases tocables editables · el especialista edita, no redacta desde cero
          </p>
          <SuggestedText item={JUICIO} value={juicio} onChange={setJuicio} showFieldId={showFieldId} />
        </section>

        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">Componente 8 · Cita del residente</h2>
          <p className="text-[12px] text-brand-muted mb-4">
            {lang === 'en'
              ? 'Stored in quotation marks and reproduced verbatim in the family report'
              : 'Se guarda entre comillas y se reproduce literal en el informe a la familia'}
          </p>
          <ResidentQuote item={META_SIGNIFICATIVA} value={meta} onChange={setMeta} showFieldId={showFieldId} />
        </section>

        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">Componente 3 · Selección múltiple</h2>
          {/* El §4 publica para este componente una sola línea de
              comportamiento: «Chips que se marcan y desmarcan» (Manual p.6,
              y=543.80). No publica ninguna opción excluyente, y la que este
              rótulo anunciaba —«a nadie por ahora»— ya se había quitado del
              reactivo por inventada: quedó el letrero sin el objeto, vendiendo
              como comportamiento del componente algo que ni el componente ni
              FIS-ALERT-02 tienen. La exclusividad existe en otros reactivos,
              con su ✚ y con las opciones que sus cuadernillos sí imprimen. */}
          <p className="text-[12px] text-brand-muted mb-4">
            {lang === 'en' ? 'Chips that are ticked and unticked' : 'Chips que se marcan y desmarcan'}
          </p>
          <ChipMulti item={NOTIFICAR} value={notificar} onChange={setNotificar} showFieldId={showFieldId} />
        </section>

        {/* ── Instrumentos no disponibles ────────────────────────────────── */}
        <section className="glass-card p-5 mb-5">
          <h2 className="font-display font-semibold text-[16px] text-ink mb-1">{lang === 'en' ? 'Unavailable instruments' : 'Instrumentos no disponibles'}</h2>
          <p className="text-[12px] text-brand-muted mb-4">
            {lang === 'en'
              ? 'The catalog declares them with their reason, so their absence does not read as an oversight'
              : 'El catálogo los declara con su motivo para que su ausencia no se lea como un olvido'}
          </p>
          <div className="space-y-2">
            {Object.entries(NO_DISPONIBLES).map(([clave, e]) => (
              <div key={clave} className="flex gap-2.5 px-3 py-2 rounded-2xl bg-white/45 border border-white/60">
                <Ban className="w-3.5 h-3.5 text-brand-muted shrink-0 mt-1" />
                <div className="text-[12.5px]">
                  <b className="text-ink">{e.label[lang] ?? e.label.es}</b>
                  <span className="text-brand-muted"> · {e.formato}</span>
                  <div className="text-brand-muted text-[11.5px] leading-snug">{e.motivo[lang] ?? e.motivo.es}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <p className="text-[11.5px] text-brand-muted">
          Pendiente de esta etapa: «mapa corporal». El Manual §4 lo define como «Silueta tocable, marca el punto y
          el lado», pero ningún documento publica esa silueta; el cuadernillo de F-01 captura el mismo reactivo con
          seis opciones impresas y una línea libre «Lado y detalle:». La contradicción está solicitada a Dirección
          Clínica.
        </p>
      </div>
    </div>
  )
}
