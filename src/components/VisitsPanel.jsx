import { useState } from 'react'
import { CalendarCheck, Loader2, Database, Clock, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidentVisits, useRequestVisit } from '../data/visits'

const STATUS = {
  PENDING: { Icon: Clock, cls: 'bg-amber-500/10 text-amber-700 border-amber-500/30', label: { es: 'Pendiente', en: 'Pending' } },
  CONFIRMED: { Icon: CheckCircle2, cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30', label: { es: 'Confirmada', en: 'Confirmed' } },
  DECLINED: { Icon: XCircle, cls: 'bg-red-500/10 text-red-700 border-red-500/30', label: { es: 'No disponible', en: 'Declined' } },
}

/**
 * Family Portal "Visit Scheduler" — the family requests a visit for their
 * relative and sees the care team's confirmation. Real per-resident data;
 * replaces the mock when live. A slot that clashes with therapy is flagged.
 */
export default function VisitsPanel({ residentId }) {
  const { t, lang } = useLanguage()
  const locale = lang === 'es' ? 'es-MX' : 'en-US'
  const { visits, isLoading, isError } = useResidentVisits(residentId)
  const request = useRequestVisit(residentId)
  const [when, setWhen] = useState('')
  const [note, setNote] = useState('')

  const stamp = (iso) => new Date(iso).toLocaleString(locale, { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

  const submit = (e) => {
    e.preventDefault()
    if (!when || request.isPending) return
    request.mutate(
      { requestedAt: new Date(when).toISOString(), familyNote: note.trim() || undefined },
      { onSuccess: () => { setWhen(''); setNote('') } },
    )
  }

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
          <CalendarCheck className="w-4 h-4 text-brand-accent" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Agendar una visita — datos reales', en: 'Schedule a visit — live data' })}</h3>
          <p className="text-[10px] text-brand-muted flex items-center gap-1">
            <Database className="w-3 h-3" />
            {t({ es: 'Solicita una visita; el equipo la confirma', en: 'Request a visit; the team confirms it' })}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="h-20 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-14 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudieron cargar las visitas. Intenta más tarde.', en: 'Could not load visits. Try again later.' })}
        </p>
      ) : (
        <div className="space-y-2 mb-4">
          {visits.length === 0 && (
            <p className="h-14 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Aún no hay visitas solicitadas.', en: 'No visits requested yet.' })}</p>
          )}
          {visits.map((v) => {
            const st = STATUS[v.status] ?? STATUS.PENDING
            const StIcon = st.Icon
            return (
              <div key={v.id} className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-brand-dark flex-1">{stamp(v.requestedAt)}</span>
                  <span className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${st.cls}`}>
                    <StIcon className="w-3 h-3" />{t(st.label)}
                  </span>
                </div>
                {v.conflict && (
                  <p className="text-[10px] text-amber-700 flex items-center gap-1 mt-1">
                    <AlertTriangle className="w-3 h-3" />{t({ es: 'Coincide con una sesión de terapia — el equipo puede sugerir otro horario', en: 'Overlaps a therapy session — the team may suggest another time' })}
                  </p>
                )}
                {(v.teamNote || v.familyNote) && (
                  <p className="text-[11px] text-brand-muted mt-1 leading-snug">{v.teamNote || v.familyNote}</p>
                )}
              </div>
            )
          })}
        </div>
      )}

      <form onSubmit={submit} className="space-y-2 border-t border-white/40 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="text-[11px] rounded-lg border border-white/60 bg-white/40 px-2 py-1.5 text-brand-dark outline-none"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            placeholder={t({ es: 'Nota (opcional)', en: 'Note (optional)' })}
            className="flex-1 min-w-[140px] text-[11px] rounded-lg border border-white/60 bg-white/40 px-2 py-1.5 text-brand-dark outline-none"
          />
          <button
            type="submit"
            disabled={!when || request.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-accent text-white text-[11px] font-semibold disabled:opacity-40"
          >
            {request.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarCheck className="w-3.5 h-3.5" />}
            {t({ es: 'Solicitar', en: 'Request' })}
          </button>
        </div>
        {request.isError && (
          <p className="text-[10px] text-red-600 font-semibold">{t({ es: 'No se pudo solicitar (¿fecha en el pasado?). Intenta otra fecha.', en: "Couldn't request (past date?). Try another time." })}</p>
        )}
      </form>
    </div>
  )
}
