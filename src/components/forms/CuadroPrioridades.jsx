import { Plus, Trash2, Quote, CircleAlert, Wand2, Lock } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import {
  MAXIMO_PROBLEMAS,
  PROBLEMA_VACIO,
  camposFaltantes,
  evidenciaDesdePuntaje,
  EXIGIDOS_POR_NOSOTROS,
} from './bateria'

/**
 * F-05 Bloque 6 — «la salida más importante de todo el sistema».
 *
 * Eight columns, at most five rows. Everything here is the cuadernillo's:
 * problema, evidencia, especialista responsable, corresponsables, meta del
 * ciclo, indicador de seguimiento, prioridad 1 a 5, semáforo.
 *
 * Three of those columns cannot be finished with what Dirección has published:
 *  · «Problema · Catálogo cerrado + texto» — the closed catalog does not exist
 *    yet, so the field is free text with the gap stated. It is NOT quietly
 *    turned into a plain text field.
 *  · «Semáforo · Automático» — no document gives the rule that turns a problem
 *    amber or red. The column shows what it will read from and stays empty.
 *  · «Indicador de seguimiento · Selector» — the options are the battery
 *    domains, which we do have, so this one works.
 *
 * «Evidencia · Autollenado con el puntaje» is the single field F-05 asks the
 * system to fill, and it fills it from the battery the geriatrician just
 * captured — context already entered, not a clinical value guessed on their
 * behalf.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

/** Manual §8 and GER-ALERT-02 name the same disciplines; this is that list. */
const ESPECIALIDADES = [
  { valor: 'GERIATRIA', label: { es: 'Geriatría', en: 'Geriatrics' } },
  { valor: 'MEDICO_FAMILIAR', label: { es: 'Médico familiar', en: 'Family physician' } },
  { valor: 'GERONTOLOGA', label: { es: 'Gerontóloga', en: 'Gerontologist' } },
  { valor: 'ENFERMERIA', label: { es: 'Enfermería', en: 'Nursing' } },
  { valor: 'NUTRICION', label: { es: 'Nutrición', en: 'Nutrition' } },
  { valor: 'PSICOLOGIA', label: { es: 'Psicología', en: 'Psychology' } },
  { valor: 'FISIOTERAPIA', label: { es: 'Fisioterapia', en: 'Physiotherapy' } },
]

/**
 * Follow-up indicators the cuadernillo names that are not instruments of the
 * battery. F-05's example row reads «Indicador de seguimiento · Selector ·
 * Tinetti, número de caídas», and F-01's reads «SPPB, n.º de caídas», so the
 * fall count is a published indicator with no battery domain behind it.
 */
const INDICADORES_NO_INSTRUMENTALES = [
  { valor: 'NUM_CAIDAS', label: { es: 'Número de caídas', en: 'Number of falls' } },
]

const ETIQUETA = {
  problema: { es: 'Problema', en: 'Problem' },
  responsable: { es: 'Especialista responsable', en: 'Lead specialist' },
  meta: { es: 'Meta del ciclo', en: 'Cycle goal' },
  indicador: { es: 'Indicador de seguimiento', en: 'Follow-up indicator' },
  prioridad: { es: 'Prioridad', en: 'Priority' },
  evidencia: { es: 'Evidencia', en: 'Evidence' },
  corresponsables: { es: 'Corresponsables', en: 'Co-responsible' },
}

/**
 * F-05 marks exactly ONE of these columns obligatory: «Meta del ciclo».
 * The other four are required because we decided a priority row without a
 * problem, an owner, an indicator or a rank cannot be acted on. That is a
 * defensible judgement and a bad thing to pass off as Dirección's rule, so the
 * ✚ says whose it is right where the requirement is enforced — bateria.js has
 * kept the two lists apart since the first audit, but nothing rendered the
 * difference, which made the distinction true in the code and invisible on the
 * screen the specialist actually reads.
 */
function Campo({ label, children, falta, exigidoPorNosotros = false }) {
  const { lang } = useLanguage()
  return (
    <label className="block">
      <span className="flex items-center gap-1 text-[10.5px] uppercase tracking-wide text-brand-muted mb-1">
        {label}
        {exigidoPorNosotros && (
          <span
            title={
              lang === 'en'
                ? 'Required by us, not by F-05 — the booklet marks only «Cycle goal» obligatory. It is in the Solicitud de Definiciones.'
                : 'Obligatorio nuestro, no de F-05 — el cuadernillo sólo marca «Meta del ciclo». Está en la Solicitud de Definiciones.'
            }
            className="text-brand-muted normal-case shrink-0"
          >
            {/* Visible text, not just a tooltip: this is captured on a tablet,
                where nothing hovers. Same convention as CaptureItem. */}
            ✚ {lang === 'en' ? 'ours' : 'nuestro'}
          </span>
        )}
        {falta && <CircleAlert className="w-3 h-3 text-amber-600" />}
      </span>
      {children}
    </label>
  )
}

function Problema({ i, p, dominios, respuestas, onChange, onRemove }) {
  const { lang } = useLanguage()
  const faltan = new Set(camposFaltantes(p))
  const nuestro = new Set(EXIGIDOS_POR_NOSOTROS)
  const set = (patch) => onChange({ ...p, ...patch })

  const dominioIndicador = dominios.find((d) => d.id === p.indicador)
  const evidenciaSugerida = evidenciaDesdePuntaje(dominioIndicador, respuestas[p.indicador], lang)

  const input = (clave, extra = {}) => (
    <span className="glass-input flex items-center px-3 min-h-[44px]">
      <input
        {...extra}
        value={p[clave] ?? ''}
        onChange={(e) => set({ [clave]: e.target.value })}
        aria-label={`${t(ETIQUETA[clave] ?? { es: clave }, lang)} ${i + 1}`}
        className="w-full bg-transparent outline-none text-[13.5px] text-ink"
      />
    </span>
  )

  return (
    <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-2.5">
      <div className="flex items-center justify-between mb-2">
        <span className="font-display font-semibold text-[13.5px] text-ink">
          {lang === 'en' ? 'Problem' : 'Problema'} {i + 1}
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${lang === 'en' ? 'Remove problem' : 'Quitar problema'} ${i + 1}`}
          className="glass-pill min-h-[44px] px-3 inline-flex items-center gap-1.5 text-[12.5px] text-brand-muted"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {/* Las ocho columnas en el orden que publica el cuadernillo (p.3):
            Problema (y=560.30) · Evidencia (y=535.50) · Especialista
            responsable (y=511.50) · Corresponsables (y=487.50) · Meta del ciclo
            (y=462.80) · Indicador de seguimiento (y=438.80) · Prioridad
            (y=414.80) · Semáforo (y=390.00).

            Estaban en otro orden —problema, indicador, prioridad, evidencia,
            responsable, corresponsables, meta, semáforo—, que agrupaba primero
            lo que se elige de una lista y después lo que se escribe. Es un
            orden cómodo y no es el publicado, y este cuadro es el documento que
            el geriatra firma y que después se le reparte a seis especialistas:
            si la pantalla y el papel no enumeran igual, la comparación deja de
            ser posible.

            El autollenado de Evidencia se alimenta del Indicador, que ahora
            queda debajo. No se movió por eso: el cuadernillo dice «Evidencia ·
            Autollenado con el puntaje», y el botón sólo aparece cuando hay un
            indicador elegido, así que aparece más abajo en lugar de antes. */}
        <div className="sm:col-span-2">
          <Campo label={t(ETIQUETA.problema, lang)} falta={faltan.has('problema')} exigidoPorNosotros={nuestro.has('problema')}>
            {input('problema', { placeholder: lang === 'en' ? 'e.g. High fall risk' : 'p. ej. Riesgo elevado de caídas' })}
          </Campo>
          <p className="mt-1 text-[11px] text-amber-700">
            {lang === 'en' ? 'Free text — the closed catalog is pending (see above).' : 'Texto libre — falta el catálogo cerrado (ver arriba).'}
          </p>
        </div>

        <div className="sm:col-span-2">
          <Campo label={t(ETIQUETA.evidencia, lang)}>
            {input('evidencia', {
              placeholder: lang === 'en' ? 'Auto-filled from the score' : 'Autollenado con el puntaje',
            })}
          </Campo>
          {evidenciaSugerida && evidenciaSugerida !== p.evidencia && (
            <button
              type="button"
              onClick={() => set({ evidencia: evidenciaSugerida })}
              className="mt-1.5 glass-pill min-h-[44px] px-3.5 inline-flex items-center gap-1.5 text-[12.5px] text-ink"
            >
              <Wand2 className="w-3.5 h-3.5 text-turquesa-txt" />
              {lang === 'en' ? 'Fill from the battery:' : 'Autollenar con la batería:'} {evidenciaSugerida}
            </button>
          )}
        </div>

        <Campo label={t(ETIQUETA.responsable, lang)} falta={faltan.has('responsable')} exigidoPorNosotros={nuestro.has('responsable')}>
          <span className="glass-input flex items-center px-3 min-h-[44px]">
            <select
              value={p.responsable ?? ''}
              onChange={(e) => set({ responsable: e.target.value })}
              aria-label={`${t(ETIQUETA.responsable, lang)} ${i + 1}`}
              className="w-full bg-transparent outline-none text-[13.5px] text-ink"
            >
              <option value="">{lang === 'en' ? 'Choose…' : 'Elegir…'}</option>
              {ESPECIALIDADES.map((e) => (
                <option key={e.valor} value={e.valor}>
                  {t(e.label, lang)}
                </option>
              ))}
            </select>
          </span>
        </Campo>

        <Campo label={t(ETIQUETA.corresponsables, lang)}>
          <div className="flex flex-wrap gap-1.5">
            {ESPECIALIDADES.filter((e) => e.valor !== p.responsable).map((e) => {
              const on = (p.corresponsables ?? []).includes(e.valor)
              return (
                <button
                  key={e.valor}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    set({
                      corresponsables: on
                        ? p.corresponsables.filter((x) => x !== e.valor)
                        : [...(p.corresponsables ?? []), e.valor],
                    })
                  }
                  className={`min-h-[44px] px-3 rounded-pill border text-[12.5px] ${
                    on ? 'bg-turquesa/25 border-turquesa/60 text-ink' : 'bg-white/45 border-white/60 text-brand-muted'
                  }`}
                >
                  {t(e.label, lang)}
                </button>
              )
            })}
          </div>
        </Campo>

        <div className="sm:col-span-2">
          <Campo label={t(ETIQUETA.meta, lang)} falta={faltan.has('meta')}>
            {input('meta', {
              placeholder: lang === 'en' ? 'e.g. Functional assisted gait by week 12' : 'p. ej. Marcha asistida funcional en la semana 12',
            })}
          </Campo>
          {/* El cuadernillo publica el tipo de captura de esta columna, y no es
              «texto»: es «Texto guiado obligatorio» (p.3, y=462.80). El repo
              tiene el componente —SuggestedText, el componente 6 del §4, «de 3 a
              5 frases tocables editables»— y lo usa en otros reactivos. Lo que
              no existe son las frases: ningún documento publica una sola para
              esta columna, y escribirlas nosotros sería redactar el objetivo
              clínico del ciclo de un residente, que es exactamente lo que esta
              columna guarda. Así que el campo es de texto libre y lo dice, en
              vez de parecer que el «guiado» ya está resuelto. */}
          <p className="mt-1 text-[11px] leading-snug text-amber-700">
            {lang === 'en'
              ? '✚ Free text. The booklet publishes this column as «guided text», and the guiding phrases are published nowhere — writing them ourselves would be drafting the resident’s clinical goal. Requested from Clinical Direction.'
              : '✚ Texto libre. El cuadernillo publica esta columna como «texto guiado», y las frases guía no están publicadas en ninguna parte — redactarlas nosotros sería redactar el objetivo clínico del residente. Solicitadas a Dirección Clínica.'}
          </p>
        </div>

        <Campo label={t(ETIQUETA.indicador, lang)} falta={faltan.has('indicador')} exigidoPorNosotros={nuestro.has('indicador')}>
          <span className="glass-input flex items-center px-3 min-h-[44px]">
            <select
              value={p.indicador ?? ''}
              onChange={(e) => set({ indicador: e.target.value })}
              aria-label={`${t(ETIQUETA.indicador, lang)} ${i + 1}`}
              className="w-full bg-transparent outline-none text-[13.5px] text-ink"
            >
              <option value="">{lang === 'en' ? 'Choose…' : 'Elegir…'}</option>
              {dominios.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(d.instrumento, lang)}
                </option>
              ))}
              {/* F-05's own worked example is «Tinetti, número de caídas», and
                  the fall count is not one of the twelve battery instruments —
                  so the selector could not express the document's own row. */}
              {INDICADORES_NO_INSTRUMENTALES.map((i) => (
                <option key={i.valor} value={i.valor}>
                  {t(i.label, lang)}
                </option>
              ))}
            </select>
          </span>
        </Campo>

        <Campo label={t(ETIQUETA.prioridad, lang)} falta={faltan.has('prioridad')} exigidoPorNosotros={nuestro.has('prioridad')}>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => set({ prioridad: n })}
                aria-label={`${t(ETIQUETA.prioridad, lang)} ${n}`}
                aria-pressed={p.prioridad === n}
                className={`min-w-[44px] min-h-[44px] rounded-2xl border text-[14px] tabular-nums ${
                  p.prioridad === n
                    ? 'bg-turquesa/25 border-turquesa/60 text-ink font-semibold'
                    : 'bg-white/45 border-white/60 text-brand-muted'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </Campo>

        <Campo label={lang === 'en' ? 'Traffic light' : 'Semáforo'}>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-white/50 border border-brand-muted/30 text-[12px] text-brand-muted">
            <Lock className="w-3 h-3" />
            {lang === 'en' ? 'Automatic — rule pending (see above)' : 'Automático — falta la regla (ver arriba)'}
          </span>
        </Campo>
      </div>
    </div>
  )
}

export default function CuadroPrioridades({ bloque, dominios = [], respuestas = {}, value, onChange, showFieldId }) {
  const { lang } = useLanguage()
  const problemas = value?.problemas ?? []
  const voz = value?.voz ?? ''
  const max = bloque.maximoProblemas ?? MAXIMO_PROBLEMAS

  const setProblemas = (next) => onChange({ ...(value ?? {}), problemas: next })

  return (
    <div>
      <div className="rounded-2xl border border-turquesa/45 bg-turquesa/12 px-4 py-3 mb-3">
        <p className="text-[12.5px] leading-relaxed text-ink">{t(bloque.nota, lang)}</p>
      </div>

      {/* Two of the eight columns cannot be finished with what Dirección has
          published. Said once here rather than repeated in all five rows: five
          copies of the same paragraph stop being read after the first. */}
      <div className="rounded-2xl border border-brand-muted/30 bg-white/40 px-4 py-3 mb-3">
        <p className="font-display font-semibold text-[12.5px] text-ink mb-1.5">
          {lang === 'en' ? 'Two columns are waiting on a definition' : 'Dos columnas esperan una definición'}
        </p>
        <ul className="space-y-1.5">
          <li className="flex gap-2 text-[11.5px] leading-snug text-brand-muted">
            <Lock className="w-3 h-3 shrink-0 mt-0.5" />
            <span>
              <span className="text-ink">{lang === 'en' ? 'Problem' : 'Problema'}</span> —{' '}
              {lang === 'en'
                ? 'the booklet specifies "closed catalog + text". The closed catalog of problem codes is requested from Direction and Geriatrics; until it exists this is free text and the problems are not comparable between residents.'
                : 'el cuadernillo especifica «catálogo cerrado + texto». El catálogo cerrado de códigos de problema está solicitado a Dirección y Geriatría; mientras no exista, esto es texto libre y los problemas no son comparables entre residentes.'}
            </span>
          </li>
          <li className="flex gap-2 text-[11.5px] leading-snug text-brand-muted">
            <Lock className="w-3 h-3 shrink-0 mt-0.5" />
            <span>
              <span className="text-ink">{lang === 'en' ? 'Traffic light' : 'Semáforo'}</span> —{' '}
              {lang === 'en'
                ? 'the booklet marks it "automatic", but no document publishes the rule that decides whether a problem is amber or red. It is requested from Clinical Direction and left empty rather than guessed — a colour invented here would travel to the family report.'
                : 'el cuadernillo lo marca como «automático», pero ningún documento publica la regla que decide si un problema es amarillo o rojo. Está solicitada a Dirección Clínica y se deja vacía en vez de adivinarla — un color inventado aquí llegaría al informe a la familia.'}
            </span>
          </li>
        </ul>
      </div>

      {problemas.map((p, i) => (
        <Problema
          key={i}
          i={i}
          p={p}
          dominios={dominios}
          respuestas={respuestas}
          onChange={(next) => setProblemas(problemas.map((x, j) => (j === i ? next : x)))}
          onRemove={() => setProblemas(problemas.filter((_, j) => j !== i))}
        />
      ))}

      <button
        type="button"
        disabled={problemas.length >= max}
        onClick={() => setProblemas([...problemas, { ...PROBLEMA_VACIO }])}
        className="glass-pill min-h-[44px] px-4 inline-flex items-center gap-2 text-[13.5px] text-ink disabled:opacity-45"
      >
        <Plus className="w-4 h-4 text-turquesa-txt" />
        {lang === 'en' ? 'Add problem' : 'Agregar problema'} ({problemas.length}/{max})
      </button>
      {problemas.length >= max && (
        <span className="ml-2 text-[12px] text-brand-muted">
          {lang === 'en' ? 'Maximum 5 problems.' : 'Máximo 5 problemas.'}
        </span>
      )}

      {/* GER-VOZ-01, DESPUÉS del cuadro.

          El cuadernillo publica dentro del Bloque 6 primero la tabla completa
          —de «Problema» (p.3, y=560.30) a «Semáforo | Automático» (y=390.00)—
          y sólo entonces «GER-VOZ-01 · Voz del residente: su objetivo, en sus
          palabras» (y=351.80) con su «Cita textual:» (y=328.50).

          Estaba arriba con la razón «el informe a la familia abre con ella».
          Eso es cierto y está publicado —«Se imprime en el informe a la familia
          y encabeza el plan de todos los especialistas»—, pero habla de dónde
          sale IMPRESA, no de dónde se CAPTURA, y el cuadernillo la captura al
          final. Adelantarla también invertía la conversación que el documento
          diseña: el geriatra prioriza los problemas y después le pregunta al
          residente qué quiere él. */}
      <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3 mb-3">
        <div className="flex items-baseline gap-2 mb-1.5">
          {showFieldId && (
            <span className="font-mono text-[10px] text-brand-muted/80 glass-chip px-2 py-0.5">{bloque.voz.id}</span>
          )}
          <span className="font-display font-semibold text-[14px] text-ink">{t(bloque.voz.texto, lang)}</span>
        </div>
        <div className="flex items-start gap-2">
          <Quote className="w-4 h-4 text-turquesa-txt shrink-0 mt-3" />
          <span className="glass-input flex items-center px-3 min-h-[44px] flex-1">
            <input
              value={voz}
              onChange={(e) => onChange({ ...(value ?? {}), voz: e.target.value })}
              aria-label={t(bloque.voz.texto, lang)}
              placeholder={lang === 'en' ? 'Their own words' : 'Sus propias palabras'}
              className="w-full bg-transparent outline-none text-[14px] italic text-ink"
            />
          </span>
        </div>
        {voz.trim() && <p className="mt-2 text-[15px] italic text-ink">«{voz.trim()}»</p>}
        <p className="mt-2 text-[11.5px] text-brand-muted">{t(bloque.voz.ayuda, lang)}</p>
      </div>

    </div>
  )
}
