import { CalendarDays, Clock, Loader2, Database, Activity, Brain, Stethoscope, Utensils, Users, HeartHandshake, CheckCircle2, XCircle } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useTodayAgenda } from '../data/sessions'

// Module 6 session types → icon + accent (leadership: therapeutic/clinical/
// recreational agenda). Not clinical scores — just what's scheduled today.
const TYPE_META = {
  PHYSIO: { Icon: Activity, cls: 'bg-sky-500/10 text-sky-700', label: { es: 'Fisioterapia', en: 'Physiotherapy' } },
  PSYCH: { Icon: Brain, cls: 'bg-violet-500/10 text-violet-700', label: { es: 'Psicología', en: 'Psychology' } },
  MEDICAL: { Icon: Stethoscope, cls: 'bg-rose-500/10 text-rose-700', label: { es: 'Médico', en: 'Medical' } },
  NUTRITION: { Icon: Utensils, cls: 'bg-emerald-500/10 text-emerald-700', label: { es: 'Nutrición', en: 'Nutrition' } },
  ACTIVITY: { Icon: Users, cls: 'bg-amber-500/10 text-amber-700', label: { es: 'Actividad', en: 'Activity' } },
  FAMILY_VISIT: { Icon: HeartHandshake, cls: 'bg-brand-accent/10 text-brand-accent', label: { es: 'Visita familiar', en: 'Family visit' } },
}
const STATUS_META = {
  SCHEDULED: { cls: 'text-brand-muted', label: { es: 'Programada', en: 'Scheduled' } },
  COMPLETED: { Icon: CheckCircle2, cls: 'text-emerald-600', label: { es: 'Realizada', en: 'Completed' } },
  CANCELLED: { Icon: XCircle, cls: 'text-gray-400', label: { es: 'Cancelada', en: 'Cancelled' } },
  MISSED: { Icon: XCircle, cls: 'text-red-600', label: { es: 'No asistió', en: 'Missed' } },
}

/**
 * The coordinator's "Daily Agenda Snapshot" (Module 6) — every resident's
 * sessions scheduled for TODAY (facility business date), from the real API.
 * The real counterpart of the mock agenda cards.
 */
export default function AgendaPanel() {
  const { t, lang } = useLanguage()
  const { sessions, timezone, isLoading, isError } = useTodayAgenda()
  const locale = lang === 'es' ? 'es-MX' : 'en-US'
  // Render times in the FACILITY timezone (org-anchored), not the viewer's — so
  // a session at 10:00 local always reads 10:00 regardless of who is looking.
  const timeOf = (iso) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', ...(timezone ? { timeZone: timezone } : {}) })
  const done = sessions.filter((s) => s.status === 'COMPLETED').length

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <CalendarDays className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Agenda de hoy — datos reales', en: "Today's agenda — live data" })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Sesiones programadas de todos los residentes (Módulo 6)', en: 'Scheduled sessions across all residents (Module 6)' })}
            </p>
          </div>
        </div>
        {!isLoading && !isError && (
          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-brand-accent/10 border border-brand-accent/20 text-brand-accent">
            {done}/{sessions.length} {t({ es: 'realizadas', en: 'done' })}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="h-28 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-16 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar la agenda de hoy. Reintente más tarde.', en: "Could not load today's agenda. Retry later." })}
        </p>
      ) : sessions.length === 0 ? (
        <p className="h-16 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'No hay sesiones programadas para hoy.', en: 'No sessions scheduled for today.' })}</p>
      ) : (
        <div className="space-y-1.5">
          {sessions.map((s) => {
            const type = TYPE_META[s.type] ?? TYPE_META.ACTIVITY
            const st = STATUS_META[s.status] ?? STATUS_META.SCHEDULED
            const TypeIcon = type.Icon
            const StIcon = st.Icon
            return (
              <div key={s.id} className="flex items-center gap-3 rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-dark w-14 flex-shrink-0">
                  <Clock className="w-3 h-3 text-brand-muted" />{timeOf(s.scheduledAt)}
                </div>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${type.cls}`}>
                  <TypeIcon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-brand-dark truncate">{s.title}</p>
                  <p className="text-[10px] text-brand-muted truncate">
                    {s.residentName}{s.room ? ` · Hab. ${s.room}` : ''} · {t(type.label)} · {s.durationMin} min
                  </p>
                </div>
                <span className={`flex items-center gap-1 text-[10px] font-semibold flex-shrink-0 ${st.cls}`}>
                  {StIcon && <StIcon className="w-3 h-3" />}{t(st.label)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
