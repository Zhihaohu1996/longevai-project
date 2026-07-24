import { HeartPulse, Loader2, Database, Sparkles, Utensils, HandHeart } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidents } from '../data/nursing'
import { useResidentWellness } from '../data/wellness'
import CareCyclePanel from './CareCyclePanel'

// The gentle, non-clinical status a resident sees (never raw scores).
const STATUS_META = {
  GREEN: { es: 'Te encuentras muy bien', en: "You're doing very well", cls: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700' },
  YELLOW: { es: 'Te cuidamos de cerca', en: "We're keeping a close eye on you", cls: 'bg-amber-500/10 border-amber-500/30 text-amber-700' },
  RED: { es: 'Tu equipo está muy pendiente de ti', en: 'Your team is attending closely to you', cls: 'bg-red-500/10 border-red-500/30 text-red-700' },
}
// Which vitals are gentle enough to show, with warm labels.
const VITAL_LABEL = {
  BP_SYSTOLIC: { es: 'Presión', en: 'Blood pressure' },
  GLUCOSE: { es: 'Glucosa', en: 'Glucose' },
  SPO2: { es: 'Oxígeno', en: 'Oxygen' },
  HEART_RATE: { es: 'Pulso', en: 'Heart rate' },
}

/**
 * The resident's own self-service view — real, family-safe wellness (gentle
 * status, recent readings, meal intake, "we're attending to N things") plus
 * their real 16-week cycle. Uses the SAME self-scoping the Family Portal does:
 * for a RESIDENT token useResidents() returns only themselves.
 */
export default function PatientSelfPanel() {
  const { t } = useLanguage()
  const { residents, isLoading: residentsLoading } = useResidents()
  const me = residents[0] ?? null
  const myId = me?.id ?? null
  const { wellness, isLoading, isError } = useResidentWellness(myId)

  // The roster finished loading but no linked record came back (a valid resident
  // account whose ResidentAccess self-link is missing). Distinct from "still
  // loading" so the card degrades to a message instead of spinning forever.
  const noRecord = !residentsLoading && !myId
  const loading = residentsLoading || (!!myId && isLoading)
  const status = wellness?.status ? STATUS_META[wellness.status] ?? STATUS_META.GREEN : null
  const vitals = (wellness?.vitals ?? []).filter((v) => VITAL_LABEL[v.type])

  return (
    <div className="space-y-6">
      {/* Real wellbeing card */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Tu bienestar de hoy', en: 'Your wellbeing today' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Lo que tu equipo de cuidado registra sobre ti', en: 'What your care team records about you' })}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="h-24 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : noRecord ? (
          <p className="h-16 flex items-center justify-center text-xs text-brand-muted text-center px-4">
            {t({ es: 'Aún no hay un expediente vinculado a tu cuenta. Pídelo a tu equipo de cuidado.', en: 'No record is linked to your account yet. Ask your care team.' })}
          </p>
        ) : isError ? (
          <p className="h-16 flex items-center justify-center text-xs font-semibold text-red-600">
            {t({ es: 'No pudimos cargar tu bienestar ahora. Intenta más tarde.', en: "We couldn't load your wellbeing right now. Try again later." })}
          </p>
        ) : !wellness ? (
          <p className="h-16 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Aún no hay información disponible.', en: 'No information available yet.' })}</p>
        ) : (
          <div className="space-y-3">
            {status && (
              <div className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${status.cls}`}>
                {t(status)}
              </div>
            )}
            {vitals.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {vitals.map((v) => (
                  <div key={v.type} className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                    <p className="text-[10px] text-brand-muted flex items-center gap-1"><HeartPulse className="w-3 h-3" />{t(VITAL_LABEL[v.type])}</p>
                    <p className="text-sm font-bold text-brand-dark">{v.value}<span className="text-[10px] font-normal text-brand-muted"> {v.unit}</span></p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {wellness.mealAveragePct != null && (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-semibold bg-white/40 border-white/60 text-brand-dark">
                  <Utensils className="w-3 h-3 text-brand-accent" />
                  {t({ es: 'Alimentación', en: 'Meals' })}: {wellness.mealAveragePct}%
                </span>
              )}
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-semibold bg-white/40 border-white/60 text-brand-dark">
                <HandHeart className="w-3 h-3 text-brand-accent" />
                {wellness.careItems > 0
                  ? t({ es: `Tu equipo atiende ${wellness.careItems} cosa(s) por ti`, en: `Your team is attending to ${wellness.careItems} thing(s) for you` })
                  : t({ es: 'Todo en orden hoy', en: 'All in order today' })}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Real 16-week journey (reuses the CareCyclePanel, bound to me). */}
      {myId && <CareCyclePanel residentId={myId} />}
    </div>
  )
}
