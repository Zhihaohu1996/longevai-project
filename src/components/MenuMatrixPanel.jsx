import { UtensilsCrossed, Loader2, Database, ShieldAlert } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useMenu, MEAL_LABEL, RESTRICTION_TYPE_LABEL, RESTRICTION_CODE_LABEL } from '../data/menu'

const MEALS = ['BREAKFAST', 'LUNCH', 'DINNER']

const CELL_STYLE = {
  OK: 'bg-emerald-500/10 border-emerald-500/25',
  REVIEW: 'bg-amber-500/10 border-amber-500/30',
  CONFLICT: 'bg-red-500/10 border-red-500/40',
}
const DOT = { OK: 'bg-emerald-500', REVIEW: 'bg-amber-500', CONFLICT: 'bg-red-500' }

/**
 * The nutritionist's Active Menu Matrix (Module 7) — today's menu per resident
 * × meal, cross-validated LIVE against each resident's dietary restrictions:
 * green validated · amber review · red conflict (zero tolerance).
 */
export default function MenuMatrixPanel() {
  const { t } = useLanguage()
  const { entries, isLoading, isError } = useMenu()

  // resident rows in a stable order (as returned: grouped by meal → regroup)
  const residents = []
  const byResident = new Map()
  for (const e of entries) {
    if (!byResident.has(e.residentId)) {
      byResident.set(e.residentId, { name: e.residentName, room: e.room, restrictions: e.restrictions, meals: {} })
      residents.push(e.residentId)
    }
    byResident.get(e.residentId).meals[e.mealType] = e
  }
  // Count only the meals this matrix DISPLAYS (B/L/D) so a snack can never be
  // counted-but-invisible — the chef's service list is where snacks are shown.
  const counts = { OK: 0, REVIEW: 0, CONFLICT: 0 }
  for (const e of entries) if (MEALS.includes(e.mealType)) counts[e.validation.status] += 1

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <UtensilsCrossed className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Matriz de menú de hoy — datos reales', en: "Today's menu matrix — live data" })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Validación médico-nutricional en vivo contra las restricciones de cada residente', en: 'Live medical–nutrition validation against each resident’s restrictions' })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700">{counts.OK} {t({ es: 'validados', en: 'validated' })}</span>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700">{counts.REVIEW} {t({ es: 'a revisar', en: 'to review' })}</span>
          <span className="px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/40 text-red-700">{counts.CONFLICT} {t({ es: 'en conflicto', en: 'in conflict' })}</span>
        </div>
      </div>

      {isLoading ? (
        <div className="h-40 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar el menú real. Reintente más tarde.', en: 'Could not load the live menu. Retry later.' })}
        </p>
      ) : entries.length === 0 ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin menú asignado para hoy.', en: 'No menu assigned for today.' })}</p>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Header row */}
            <div className="grid grid-cols-4 gap-2 mb-2">
              <p className="text-[10px] font-bold uppercase text-brand-muted px-2">{t({ es: 'Residente', en: 'Resident' })}</p>
              {MEALS.map((m) => (
                <p key={m} className="text-[10px] font-bold uppercase text-brand-muted px-2">{t(MEAL_LABEL[m])}</p>
              ))}
            </div>
            {residents.map((rid) => {
              const row = byResident.get(rid)
              return (
                <div key={rid} className="grid grid-cols-4 gap-2 mb-2">
                  <div className="rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                    <p className="text-xs font-semibold text-brand-dark">{row.name}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {row.restrictions.map((r, i) => (
                        <span key={i} className={`text-[9px] px-1.5 py-0.5 rounded-full border font-semibold ${r.type === 'ALLERGY' ? 'bg-red-500/10 border-red-500/30 text-red-700' : 'bg-white/50 border-white/70 text-brand-muted'}`}>
                          {t(RESTRICTION_TYPE_LABEL[r.type] ?? { es: r.type, en: r.type })}: {t(RESTRICTION_CODE_LABEL[r.code] ?? { es: r.code, en: r.code })}
                        </span>
                      ))}
                      {row.restrictions.length === 0 && <span className="text-[9px] text-brand-muted">{t({ es: 'Sin restricciones', en: 'No restrictions' })}</span>}
                    </div>
                  </div>
                  {MEALS.map((m) => {
                    const e = row.meals[m]
                    if (!e) return <div key={m} className="rounded-xl bg-white/20 border border-white/40 px-3 py-2 text-[10px] text-brand-muted flex items-center">—</div>
                    const v = e.validation
                    return (
                      <div key={m} className={`rounded-xl border px-3 py-2 ${CELL_STYLE[v.status]}`}>
                        <p className="text-xs font-semibold text-brand-dark flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${DOT[v.status]}`} />
                          {t(e.dish.name)}
                        </p>
                        {v.issues.map((iss, i) => (
                          <p key={i} className={`text-[9px] mt-0.5 font-medium ${iss.severity === 'CONFLICT' ? 'text-red-700' : 'text-amber-700'}`}>
                            <ShieldAlert className="w-2.5 h-2.5 inline mr-0.5 -mt-0.5" />
                            {t(iss.message)}
                          </p>
                        ))}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
