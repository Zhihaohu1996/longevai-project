import { useMemo, useState } from 'react'
import { ClipboardPen, AlertTriangle, ServerOff, Eye, EyeOff, Trash2, Loader2 } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { flags } from '../../lib/config'
import FormRunner from './FormRunner'
import CalendarioMaestro from './CalendarioMaestro'
import BandejaBorradores from './BandejaBorradores'
import { useFormDraft, instanciaActual } from '../../data/formDrafts'
import { TURNOS } from '../../data/turnos'
import { useResidentPicker } from '../../data/useResidentPicker'
import { useResidentMedications } from '../../data/medications'
import { useLatestAssessments } from '../../data/assessments'
import { useIncidents } from '../../data/incidents'
import { useResidentCareCycle } from '../../data/carecycle'
import { useTarjetas } from '../../data/tarjetas'
import { adherenciaDe, motivoMasFrecuente } from './planes'
import { caidasEnCiclo } from './contexto'
import { ahoraMs } from '../../data/tarjetas'

/**
 * «Registrar datos» — the unified data-entry point the 2026-07-31 meeting asked
 * every specialist dashboard to carry. Takes the form definition, so every
 * specialty mounts the same panel with its own of the five formats.
 *
 * The resident roster comes from the API rather than the dashboard's mock list,
 * because Bloque 1 preloads that resident's real falls, Barthel and medication.
 * Per the repo's flag convention a screen reads EITHER the API or shows real
 * loading/empty states — it never silently falls back to a mock constant.
 *
 * Stage 2 of the Manual's route: navigable, no backend writes. Answers are held
 * per resident in this browser's localStorage and posted nowhere.
 */
export default function CapturePanel({ form }) {
  const { t, lang } = useLanguage()
  const [showFieldId, setShowFieldId] = useState(false)
  const live = flags.api.residents && !flags.demoMode
  const { residents, residentsLoading, residentId, setSelected } = useResidentPicker()

  // Stamped once when the panel opens, through the store's opaque clock helper,
  // so the component body never calls Date.now() during render. A nurse who
  // begins at 13:55 and finishes at 14:05 stays in the shift they started.
  const [abiertoEn] = useState(ahoraMs)
  // undefined = the live shift; null = a legacy pre-instancing draft; an object
  // = a specific shift reopened from the bandeja. Memoised so the autosave
  // effect sees a stable reference instead of a fresh object per render.
  const [instanciaForzada, setInstanciaForzada] = useState(undefined)
  const instanciaViva = useMemo(() => instanciaActual(form, abiertoEn), [form, abiertoEn])
  const instancia = instanciaForzada !== undefined ? instanciaForzada : instanciaViva
  const { responses, set, save, reset, savedAt, conflicto, recargar } = useFormDraft(form.clave, residentId, instancia)
  // Manual §8 rule 11 counts active drugs. The medication list is one of the
  // few inputs the platform really holds, so the rule can be evaluated for a
  // real resident instead of being listed as uncomputable.
  const { medications, isLoading: cargaMed, isError: errMed } = useResidentMedications(residentId)
  // Manual §8 rule 10 reads the plan's adherence; it comes from the nursing
  // cards the same way the drug count comes from the medication list.
  const tarjetas = useTarjetas(residentId)
  // F-01 Bloque 4: «SPPB ≤ 6 o hubo al menos una caída en el ciclo». Resolved
  // here, where the resident lives, so FormRunner stays free of fetching.
  // status:'ALL' on purpose: a resolved fall still happened. The default feed
  // only carries OPEN+REVIEWING, which silently dropped resolved falls from the
  // count and from the Tinetti trigger.
  const { incidents, isLoading: cargaInc, isError: errorInc } = useIncidents({ residentId, status: 'ALL', enabled: !!residentId })
  const { cycle, isLoading: cargaCiclo, isError: errCiclo } = useResidentCareCycle(residentId)
  // «El puntaje se muestra en vivo junto al de la visita anterior, con flecha y
  // diferencia» (Manual §4). Sólo BARTHEL y GDS se persisten hoy, así que sólo
  // esas dos escalas tienen contra qué comparar; FormRunner dice de las otras
  // ocho que todavía no hay visita anterior, en vez de dibujar una flecha.
  const { latest: escalasUltimas, isLoading: cargaEsc, isError: errEsc } = useLatestAssessments(residentId)
  const caidas = caidasEnCiclo({
    incidents: cargaInc || errorInc || !residentId ? null : incidents,
    cycle: cargaCiclo ? null : cycle,
    ahora: abiertoEn,
  })
  const adherencia = adherenciaDe(tarjetas)
  const motivoFrecuente = motivoMasFrecuente(tarjetas)
  const hora = savedAt ? new Date(savedAt).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'es-MX') : null
  const leeDatosReales = form.bloques.some((b) => b.filas?.some((f) => f.vivo))

  return (
    <div className="space-y-4">
      <div className="glass-card p-5">
        <div className="flex items-start gap-3 mb-4">
          <ClipboardPen className="w-5 h-5 text-turquesa-txt shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-display font-semibold text-[16px] text-brand-dark">
              {form.clave} · {form.titulo[lang] ?? form.titulo.es}
            </h3>
            <p className="text-[12.5px] text-brand-muted">
              {form.subtitulo[lang] ?? form.subtitulo.es} ·{' '}
              {/* The booklet's own phrasing wins — "todas las semanas", "cada 3
                  semanas", "semanas 1 y 16 · corte intermedio en la 8" say more
                  than a list of numbers. The list is the fallback. Duration
                  belongs to the form, not to this panel. */}
              {form.cadencia.nota
                ? form.cadencia.nota[lang] ?? form.cadencia.nota.es
                : `${t({ es: 'semanas', en: 'weeks' })} ${form.cadencia.semanas.join(', ')}`}{' '}
              · {form.duracion[lang] ?? form.duracion.es}
            </p>
          </div>
        </div>

        {residentsLoading ? (
          <p className="flex items-center gap-2 text-[12.5px] text-brand-muted mb-4">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {t({ es: 'Cargando residentes…', en: 'Loading residents…' })}
          </p>
        ) : residents.length === 0 ? (
          <p className="text-[12.5px] text-brand-muted mb-4">
            {t({ es: 'No hay residentes registrados.', en: 'No residents on file.' })}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 mb-4">
            {residents.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelected(r.id)
                  setInstanciaForzada(undefined) // picking by hand returns to the live shift
                }}
                className={[
                  'min-h-[44px] rounded-pill px-4 py-2 text-[13.5px] border transition-colors',
                  r.id === residentId
                    ? 'bg-turquesa/22 border-turquesa/55 text-brand-dark font-medium'
                    : 'bg-white/50 border-white/70 text-brand-dark hover:bg-white/70',
                ].join(' ')}
              >
                {r.fullName ?? r.name}
                {r.room && <span className="ml-2 text-[11.5px] text-brand-muted">{r.room}</span>}
              </button>
            ))}
          </div>
        )}

        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex gap-3 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[12.5px] leading-relaxed text-amber-900">
            {lang === 'en' ? (
              <>
                <b>Provisional.</b> The item wording is the booklet&apos;s working text, not the Spanish validated
                version; replacing it invalidates the published cut-off points.
              </>
            ) : (
              <>
                <b>Provisional.</b> La redacción de los reactivos es la operativa del cuadernillo, no la versión
                validada en español; sustituirla invalida los puntos de corte publicados.
              </>
            )}
          </p>
        </div>

        {/* «Un toque avanza», la tercera frase que el §4 publica para el
            componente 1 —«Botones de al menos 44px. Muestra el puntaje en gris
            a la derecha. Un toque avanza.» (Manual p.6, y=620.30 y y=606.00)—.
            Las dos primeras están: los botones miden 44px y el puntaje sale en
            gris. La tercera no ocurre en ninguna pantalla.
            No es un olvido y tampoco se resuelve aquí: el documento publica la
            frase y no publica hasta dónde avanza —al siguiente reactivo, al
            siguiente bloque, o sólo dentro de una escala—, y eso cambia por
            dónde se mueve la mano del especialista durante toda la captura.
            Se declara y se pide, en vez de elegir por Dirección. */}
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex gap-3 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[12.5px] leading-relaxed text-amber-900">
            {lang === 'en'
              ? 'Of the three behaviours §4 publishes for the large single-option control, two are built: 44px buttons and the grey score on the right. «One tap advances» is NOT: a tap records the answer and moves nothing. How far it should advance — next item, next block, or only within a scale — is published nowhere; requested from Clinical Direction.'
              : 'De los tres comportamientos que el §4 publica para la opción única grande, dos están: botones de 44px y el puntaje en gris a la derecha. «Un toque avanza» NO: el toque registra la respuesta y no mueve nada. Hasta dónde debe avanzar —al siguiente reactivo, al siguiente bloque, o sólo dentro de una escala— no lo publica ningún documento; solicitado a Dirección Clínica.'}
          </p>
        </div>

        <div className="rounded-2xl border border-brand-muted/30 bg-white/40 px-4 py-3 flex gap-3">
          <ServerOff className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
          <p className="text-[12.5px] leading-relaxed text-brand-muted">
            <b className="text-brand-dark">
              {lang === 'en' ? 'Prototype without a backend.' : 'Prototipo sin backend.'}
            </b>{' '}
            {/* Which forms read live data is no longer a flag someone remembers
                to set: it is whether the form's own rows declare a source. The
                flag this used to read was removed when Bloque 1 was generalised,
                so the notice had started telling F-01, F-02 and F-04 that they
                read nothing while their rows were on screen doing it. F-06 has
                no preloaded-context block at all. */}
            {leeDatosReales
              ? lang === 'en'
                ? 'Block 1 reads the resident’s real data, but the assessment answers are stored only in this browser and are not sent to any server.'
                : 'El Bloque 1 lee datos reales del residente, pero las respuestas de la valoración se guardan sólo en este navegador y no se envían a ningún servidor.'
              : form.bloques.some((b) => b.filas)
                ? lang === 'en'
                  ? 'Block 1 does not yet read real data in this format: it shows what each row will carry and where it will come from. The answers are stored only in this browser and are not sent to any server.'
                  : 'El Bloque 1 todavía no lee datos reales en este formato: muestra qué llevará cada fila y de dónde saldrá. Las respuestas se guardan sólo en este navegador y no se envían a ningún servidor.'
                : lang === 'en'
                  ? 'The answers are stored only in this browser and are not sent to any server.'
                  : 'Las respuestas se guardan sólo en este navegador y no se envían a ningún servidor.'}
          </p>
        </div>

        {/* «…queda en estado "borrador" y aparece en su bandeja como pendiente,
            no se pierde» — the second half of that promise. */}
        <div className="mt-3">
          <BandejaBorradores
            form={form}
            residentes={residents}
            residentIdActivo={residentId}
            instanciaActual={instancia}
            onAbrir={(rid, inst) => {
              setSelected(rid)
              // Reopening a specific draft means editing THAT capture — an
              // earlier shift, or a legacy draft from before shift-instancing.
              // «no se pierde» has to include being able to open it again.
              setInstanciaForzada(inst === undefined ? undefined : inst)
            }}
          />

          {/* Los horarios de turno son NUESTROS y turnos.js lo dice desde que
              se escribió — pero sólo en el código. En pantalla decidían, en
              silencio, dos cosas que la enfermera sí ve: en qué turno cae lo
              que está capturando, y bajo qué FECHA se archiva, porque el turno
              nocturno cruza la medianoche y se guarda con el día en que empezó.
              El cuadernillo publica «Cada turno, todos los días del ciclo» y
              nombra el turno como unidad de trabajo, pero no publica en ningún
              sitio a qué hora empieza ni a qué hora acaba ninguno. */}
          {form.instancia === 'TURNO' && (
            <p className="mt-2 text-[11px] leading-snug text-brand-muted">
              {lang === 'en'
                ? `✚ Ours: the shift hours (${TURNOS.map((x) => `${x.label.en} ${x.desde}–${x.hasta}`).join(' · ')}). No document publishes where a shift begins or ends; they come from the nursing board this platform already runs. A night shift files under the day it started. Pending confirmation from the Nursing Director.`
                : `✚ Nuestro: los horarios de turno (${TURNOS.map((x) => `${x.label.es} ${x.desde}–${x.hasta}`).join(' · ')}). Ningún documento publica dónde empieza ni dónde acaba un turno; salen del tablero de enfermería que esta plataforma ya opera. El turno nocturno se archiva bajo el día en que empezó. Pendiente de confirmación de Dirección de Enfermería.`}
            </p>
          )}

          {conflicto && (
          <div className="mt-2 rounded-2xl border border-amber-500/45 bg-amber-500/12 px-4 py-2.5 flex flex-wrap items-center gap-3">
            <p className="text-[12.5px] text-amber-900 flex-1 min-w-[220px]">
              {t({
                es: 'Otra pestaña o ventana guardó este mismo borrador. Lo que ve aquí NO incluye esos cambios; nada se ha sobrescrito.',
                en: 'Another tab or window saved this same draft. What you see here does NOT include those changes; nothing has been overwritten.',
              })}
            </p>
            <button
              type="button"
              onClick={recargar}
              className="min-h-[44px] px-3 rounded-pill glass-btn text-[12.5px]"
            >
              {t({ es: 'Cargar la versión guardada', en: 'Load the stored version' })}
            </button>
          </div>
        )}

        {instanciaForzada !== undefined && (
            <div className="mt-2 rounded-2xl border border-violeta/35 bg-violeta/10 px-4 py-2.5 text-[12.5px] text-ink">
              {instanciaForzada === null
                ? t({
                    es: 'Está editando un borrador anterior a la captura por turno. Al guardarlo conserva su clave original.',
                    en: 'You are editing a draft from before shift-instancing. Saving keeps its original key.',
                  })
                : t({
                    es: `Está retomando el registro del turno ${instanciaForzada.turno.toLowerCase()} del ${instanciaForzada.fecha} — no el turno en curso.`,
                    en: `You are resuming the ${instanciaForzada.turno.toLowerCase()} shift record of ${instanciaForzada.fecha} — not the current shift.`,
                  })}
            </div>
          )}
        </div>

        <div className="mt-3">
          <CalendarioMaestro formato={form.clave} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowFieldId((v) => !v)}
            className="glass-btn min-h-[44px] px-3 text-[12.5px] inline-flex items-center gap-2"
          >
            {showFieldId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showFieldId
              ? t({ es: 'Ocultar identificadores', en: 'Hide identifiers' })
              : t({ es: 'Mostrar identificadores', en: 'Show identifiers' })}
            <span className="text-brand-muted">· {t({ es: 'solo desarrollo', en: 'development only' })}</span>
          </button>
          <button
            type="button"
            onClick={reset}
            className="glass-btn min-h-[44px] px-3 text-[12.5px] inline-flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t({ es: 'Descartar borrador', en: 'Discard draft' })}
          </button>
        </div>
      </div>

      <div className="glass-card p-5">
        <FormRunner
          key={residentId}
          form={form}
          responses={responses}
          onChange={set}
          showFieldId={showFieldId}
          onSaveDraft={save}
          savedAt={hora}
          residentId={live ? residentId : null}
          residente={residents.find((r) => r.id === residentId) ?? null}
          farmacosActivos={residentId && !cargaMed && !errMed ? medications.length : null}
          adherencia={adherencia.pct != null ? { ...adherencia, motivoFrecuente } : null}
          caidas={caidas}
          // «El puntaje se muestra en vivo junto al de la visita anterior»
          // (Manual §4). En error de red no se pasa nada: sin comparación la
          // pantalla lo dice, y una comparación contra datos a medias sería
          // peor que ninguna.
          escalasUltimas={errEsc ? null : escalasUltimas}
          escalasCargando={cargaEsc}
          cycle={cargaCiclo || errCiclo ? null : cycle}
          cicloCargando={cargaCiclo}
          cicloError={errCiclo}
          ahora={abiertoEn}
        />
      </div>
    </div>
  )
}
