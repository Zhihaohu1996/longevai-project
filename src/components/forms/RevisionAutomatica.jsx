import { Pill, Loader2, Utensils, Lock } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { useResidentMedications } from '../../data/medications'
import { useMealAdherence } from '../../data/meals'
import { promedioSemanal, diasRegistrados, bandaIngesta, UMBRAL_POLIFARMACIA } from './ingesta'

/**
 * The two things F-04 requires the system to work out on its own rather than
 * ask the physician for:
 *
 *  · MED-06 «Ingesta e hidratación» — "Semáforo tomado automáticamente del
 *    promedio semanal de charola registrado por enfermería."
 *  · MED-07b «Revisiones automáticas que el sistema muestra en esta pantalla» —
 *    the block the Manual says was born from the real VGI of Sr. Gustavo, where
 *    the geriatrician found double antithrombotic therapy, an anticoagulant dose
 *    to review, an atypical statin regimen and citalopram at the maximum dose
 *    for his age: "programado como regla, ese análisis se repite solo en cada
 *    residente y en cada ronda".
 *
 * Of MED-07b's five checks only the polypharmacy count is computable from what
 * the platform stores. The other four need a drug-classification source that
 * does not exist yet, and STOPP/START is a copyrighted criteria set — both are
 * in the Solicitud de Definiciones. They are listed as unavailable rather than
 * omitted, so the physician does not read a short list as a clean one.
 */

const t = (o, lang) => (o ? o[lang] ?? o.es : '')

const SEMAFORO = {
  GREEN: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800',
  AMBER: 'bg-amber-500/15 border-amber-500/40 text-amber-800',
  RED: 'bg-red-500/15 border-red-500/40 text-red-800',
}

/** MED-07b checks the platform cannot perform yet, and what each one needs. */
const NO_COMPUTABLES = [
  {
    check: { es: 'Fármacos que aumentan el riesgo de caída', en: 'Drugs that increase fall risk' },
    detalle: { es: 'sedantes, antihipertensivos, alfabloqueadores, antidepresivos', en: 'sedatives, antihypertensives, alpha-blockers, antidepressants' },
    falta: { es: 'Requiere una fuente de clasificación farmacológica', en: 'Requires a pharmacological classification source' },
  },
  {
    check: { es: 'Combinaciones de riesgo hemorrágico', en: 'Bleeding-risk combinations' },
    detalle: { es: 'p. ej. anticoagulante junto con antiagregante', en: 'e.g. an anticoagulant together with an antiplatelet' },
    falta: { es: 'Requiere una base de interacciones mantenida', en: 'Requires a maintained interaction database' },
  },
  {
    check: { es: 'Fármacos que prolongan el intervalo QT en pacientes con cardiopatía', en: 'QT-prolonging drugs in cardiac patients' },
    detalle: null,
    falta: { es: 'Requiere clasificación farmacológica y el diagnóstico cardiaco estructurado', en: 'Requires drug classification and a structured cardiac diagnosis' },
  },
  {
    check: { es: 'Prescripciones potencialmente inadecuadas según criterios STOPP/START', en: 'Potentially inappropriate prescriptions per STOPP/START' },
    detalle: null,
    falta: { es: 'Criterios con derechos de autor — autorización solicitada a Legal', en: 'Copyrighted criteria — authorisation requested from Legal' },
  },
]

export default function RevisionAutomatica({ residentId }) {
  const { lang } = useLanguage()
  const { medications, isLoading: loadingMed } = useResidentMedications(residentId)
  const { entries, isLoading: loadingMeal } = useMealAdherence(residentId, !!residentId)

  if (!residentId) return null

  const promedio = promedioSemanal(entries)
  const banda = bandaIngesta(promedio)
  const activos = medications.length
  const polifarmacia = activos >= UMBRAL_POLIFARMACIA

  return (
    <div className="space-y-3">
      {/* ── MED-06 ─────────────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3">
        <div className="flex items-center gap-2 mb-2">
          <Utensils className="w-4 h-4 text-turquesa-txt" />
          <span className="font-display font-semibold text-[13.5px] text-ink">
            MED-06 · {lang === 'en' ? 'Intake and hydration' : 'Ingesta e hidratación'}
          </span>
          <span className="text-[11px] text-brand-muted">
            {lang === 'en' ? 'derived, not captured' : 'derivado, no se captura'}
          </span>
        </div>

        {loadingMeal ? (
          <p className="flex items-center gap-2 text-[12.5px] text-brand-muted">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {lang === 'en' ? 'Reading the nursing tray log…' : 'Leyendo la bitácora de charola de enfermería…'}
          </p>
        ) : promedio == null ? (
          <p className="text-[12.5px] text-brand-muted">
            {lang === 'en' ? 'No tray record for this resident.' : 'Sin registro de charola para este residente.'}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-3 py-1.5 rounded-pill border text-[12.5px] font-medium ${SEMAFORO[banda.semaforo]}`}>
              {t(banda.label, lang)}
            </span>
            <span className="font-display font-semibold text-[16px] text-ink tabular-nums">{promedio.toFixed(0)} %</span>
            <span className="text-[11.5px] text-brand-muted">
              {lang === 'en' ? 'weekly tray average' : 'promedio semanal de charola'} ·{' '}
              {diasRegistrados(entries)} {lang === 'en' ? 'days on file' : 'días registrados'}
            </span>
          </div>
        )}

        {banda && !banda.publicado && (
          <p className="mt-2 text-[11.5px] text-amber-700">
            {lang === 'en'
              ? 'Only the 75 % cut-off is published (F-02). The split between "reduced" and "greatly reduced" is inferred from the ENF-DIA-01 capture bands and awaits confirmation from the Clinical Director.'
              : 'Sólo el corte de 75 % está publicado (F-02). El límite entre «disminuida» y «muy disminuida» se infiere de las bandas de captura ENF-DIA-01 y está pendiente de confirmación de Dirección Clínica.'}
          </p>
        )}
      </div>

      {/* ── MED-07b ────────────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white/45 border border-white/60 px-4 py-3">
        <div className="flex items-center gap-2 mb-2">
          <Pill className="w-4 h-4 text-turquesa-txt" />
          <span className="font-display font-semibold text-[13.5px] text-ink">
            MED-07b · {lang === 'en' ? 'Automatic medication review' : 'Revisiones automáticas de medicación'}
          </span>
        </div>

        {loadingMed ? (
          <p className="flex items-center gap-2 text-[12.5px] text-brand-muted">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {lang === 'en' ? 'Reading active medication…' : 'Leyendo la medicación activa…'}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`px-3 py-1.5 rounded-pill border text-[12.5px] font-medium ${
                  polifarmacia ? SEMAFORO.AMBER : SEMAFORO.GREEN
                }`}
              >
                {activos} {lang === 'en' ? 'active drugs' : 'fármacos activos'}
              </span>
              {polifarmacia && (
                <span className="text-[12.5px] text-amber-800">
                  {lang === 'en'
                    ? 'polypharmacy — schedule a structured review in the expanded visit'
                    : 'polifarmacia — agendar revisión estructurada en la visita ampliada'}
                </span>
              )}
            </div>

            {medications.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {medications.map((m) => (
                  <span key={m.id} className="px-2.5 py-0.5 rounded-pill bg-white/60 border border-white/70 text-[12px] text-ink">
                    {m.name}
                  </span>
                ))}
              </div>
            )}

            <p className="text-[11.5px] font-semibold text-brand-muted mb-1.5">
              {lang === 'en' ? 'Checks the system cannot run yet:' : 'Revisiones que el sistema aún no puede ejecutar:'}
            </p>
            <ul className="space-y-1.5">
              {NO_COMPUTABLES.map((c, i) => (
                <li key={i} className="flex gap-2 text-[11.5px] leading-snug">
                  <Lock className="w-3 h-3 text-brand-muted shrink-0 mt-0.5" />
                  <span>
                    <span className="text-ink">{t(c.check, lang)}</span>
                    {c.detalle && <span className="text-brand-muted"> ({t(c.detalle, lang)})</span>}
                    <span className="text-amber-700"> — {t(c.falta, lang)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
