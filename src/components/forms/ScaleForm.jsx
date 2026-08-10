import { ShieldAlert } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { CONTROLS } from './controls'
import { evaluate } from '../../scales/engine'
import { requiereAutorizacion } from '../../scales'

const t = (o, lang) => (typeof o === 'string' ? o : o ? o[lang] ?? o.es : '')

/**
 * Renders a whole scale from its versioned definition.
 *
 * This is the piece that makes the catalog worth having: no screen knows what
 * SPPB or Tinetti contain. Add an instrument to src/scales and it renders,
 * scores and triggers with no code change here — which is the operational form
 * of Manual §5, "cada escala se define en la base maestra... nunca escrito
 * dentro del código de la pantalla".
 *
 * One control per `tipo`, and only the eight the Manual §4 catalogue allows:
 * "No se inventan controles nuevos: si un dato no cabe en uno de estos, se
 * rediseña la pregunta." An unknown tipo is therefore surfaced as a visible
 * defect rather than silently skipped.
 */

export default function ScaleForm({ def, responses, onChange, previos = {}, showFieldId, disabled = false, previousTotal = null }) {
  const { lang } = useLanguage()
  const result = evaluate(def, responses, previousTotal)
  // Manual §10 lists a licence situation per instrument. Two are PENDIENTE, and
  // mna-sf.js promised in writing that «la pantalla convierte [el estado] en un
  // aviso visible y en la prohibición de usarla con residentes reales» — a
  // promise nothing rendered. Legal exposure hidden behind a green form.
  const licencia = requiereAutorizacion(def)

  return (
    <div>
      {licencia &&
        (() => {
          // Two different facts, and collapsing them would put a red legal
          // blocker on FES-I, which no document restricts:
          //  · a known restriction (MNA®-SF is Nestlé's trademark, §10 says
          //    «Solicitar autorización por escrito para uso en software») → a
          //    prohibition;
          //  · a status §10 does not publish at all (FES-I, the loneliness
          //    scale) or leaves to confirm (EAT-10) → a caution, not a block.
          const prohibe = licencia.tipo === 'MARCA_REGISTRADA'
          const cls = prohibe
            ? 'border-red-500/45 bg-red-500/10 text-red-900'
            : 'border-amber-500/45 bg-amber-500/12 text-amber-900'
          return (
            <div className={`mb-4 rounded-2xl border px-4 py-3 flex gap-3 ${cls}`}>
              <ShieldAlert className={`w-4 h-4 shrink-0 mt-0.5 ${prohibe ? 'text-red-700' : 'text-amber-700'}`} />
              <div className="text-[12.5px] leading-relaxed">
                <b>
                  {prohibe
                    ? lang === 'en'
                      ? `${def.clave}: licence not yet obtained. Do not apply to a real resident.`
                      : `${def.clave}: licencia aún no obtenida. No aplicar a un residente real.`
                    : lang === 'en'
                      ? `${def.clave}: licence status to confirm before the pilot.`
                      : `${def.clave}: situación de licencia por confirmar antes del piloto.`}
                </b>
                <div className="mt-0.5 opacity-90">{t(licencia.nota, lang)}</div>
              </div>
            </div>
          )
        })()}

      {/* Dos documentos de Dirección publican la licencia de esta escala y no
          coinciden. No corresponde a ingeniería elegir cuál rige, así que se
          aplica la más restrictiva y el desacuerdo se dice aquí. Mismo criterio
          que `conflictoPuntosCorte` del Barthel. */}
      {def.conflictoLicencia && (
        <div className="mb-4 rounded-2xl border border-brand-muted/35 bg-white/45 px-4 py-2.5 flex gap-3">
          <ShieldAlert className="w-3.5 h-3.5 text-brand-muted shrink-0 mt-0.5" />
          <p className="text-[11.5px] leading-relaxed text-brand-muted">
            {lang === 'en'
              ? `Licence: ${def.conflictoLicencia.usada} is applied. ${def.conflictoLicencia.alternativa.fuente} publishes a different one (${t(def.conflictoLicencia.alternativa.texto, lang)}). ${t(def.conflictoLicencia.nota, lang)} Requested from ${t(def.conflictoLicencia.decide, lang)}.`
              : `Licencia: se aplica la del ${def.conflictoLicencia.usada}. ${def.conflictoLicencia.alternativa.fuente} publica otra (${t(def.conflictoLicencia.alternativa.texto, lang)}). ${t(def.conflictoLicencia.nota, lang)} Solicitado a ${t(def.conflictoLicencia.decide, lang)}.`}
          </p>
        </div>
      )}

      {/* `puntuado`: a scale's reactivos are scored by definition — the
          cuadernillo prints the number beside every option (SPPB, Tinetti,
          Anexos A/B). Standalone form reactivos declare it themselves. */}
      {def.reactivos.map((item, i) => {
        const Control = CONTROLS[item.tipo]

        // El encabezado de sección que el cuadernillo imprime encima del primer
        // reactivo de cada grupo, y el subtotal publicado al cerrarlo. Sólo lo
        // declaran las escalas que se publican en secciones; el resto no cambia.
        const grupo = def.gruposPublicados?.find((g) => g.clave === item.grupo)
        const abre = grupo && def.reactivos[i - 1]?.grupo !== item.grupo
        const cierra = grupo && def.reactivos[i + 1]?.grupo !== item.grupo

        const encabezado = abre ? (
          <h4 key={`${item.id}-cab`} className="font-display font-semibold text-[15px] text-ink mt-1 mb-3">
            {t(grupo.titulo, lang)}
          </h4>
        ) : null
        const pie = cierra ? (
          <p key={`${item.id}-pie`} className="mb-5 text-[13px] text-ink">
            {t(grupo.subtotal, lang)}:{' '}
            <b className="tabular-nums">{result.subtotals?.[grupo.clave] ?? '—'}</b> / {grupo.sobre}
          </p>
        ) : null

        if (!Control) {
          return (
            <div key={item.id} className="mb-5 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-[12.5px] text-red-800">
              <b>{item.id}</b> — {lang === 'en' ? 'no capture control for tipo' : 'sin control de captura para el tipo'}{' '}
              <code className="font-mono">{item.tipo}</code>.{' '}
              {lang === 'en'
                ? 'The Manual allows only the eight catalogued components; redesign the question.'
                : 'El Manual sólo admite los ocho componentes del catálogo; rediseñe la pregunta.'}
            </div>
          )
        }

        return (
          <div key={item.id}>
            {encabezado}
            <Control
              item={item}
              value={responses[item.id]}
              previo={previos[item.id]}
              puntuado
              showFieldId={showFieldId}
              disabled={disabled}
              onChange={(valor, meta) => onChange(item.id, valor, meta)}
            />
            {pie}
          </div>
        )
      })}

      {def.formula.kind === 'SUM_OF_SUBTOTALS' && (
        <div className="mt-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries(result.subtotals).map(([nombre, v]) => (
            <div key={nombre} className="px-3 py-2 rounded-2xl bg-white/45 border border-white/60">
              <div className="text-[10.5px] uppercase tracking-wide text-brand-muted">{nombre}</div>
              <div className="font-display font-semibold text-[19px] text-ink tabular-nums leading-tight">{v ?? '—'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
