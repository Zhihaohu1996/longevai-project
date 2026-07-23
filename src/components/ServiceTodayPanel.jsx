import { ChefHat, Loader2, Database, AlertOctagon, ShieldCheck } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useMenu, MEAL_LABEL, TEXTURE_LABEL, RESTRICTION_TYPE_LABEL, RESTRICTION_CODE_LABEL } from '../data/menu'

const MEALS = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']
const DOT = { OK: 'bg-emerald-500', REVIEW: 'bg-amber-500', CONFLICT: 'bg-red-500' }

/**
 * The chef's Today's Service List (Module 7) — per resident per meal, with the
 * dish's texture + allergens and the resident's restriction flags. The red
 * conflict banner is the doc's "Allergen Alert Panel": large, high-contrast,
 * impossible to miss — a conflicting dish must never be served.
 */
export default function ServiceTodayPanel() {
  const { t } = useLanguage()
  const { entries, isLoading, isError } = useMenu()

  const conflicts = entries.filter((e) => e.validation.status === 'CONFLICT')
  const label = (map, k) => t(map[k] ?? { es: k, en: k })

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <ChefHat className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Servicio de hoy — datos reales', en: "Today's service — live data" })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Mismo veredicto que la matriz de Nutrición — validado antes de servir', en: 'Same verdict as the Nutrition matrix — validated before service' })}
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-40 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar el servicio real. Reintente más tarde.', en: 'Could not load the live service list. Retry later.' })}
        </p>
      ) : entries.length === 0 ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin menú asignado para hoy.', en: 'No menu assigned for today.' })}</p>
      ) : (
        <div className="space-y-4">
          {/* Zero-tolerance banner — the Allergen Alert Panel */}
          {conflicts.length > 0 ? (
            <div className="rounded-xl bg-red-500/15 border-2 border-red-500/50 px-4 py-3">
              <p className="text-sm font-bold text-red-700 flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" />
                {conflicts.length} {t({ es: 'PLATILLO(S) EN CONFLICTO — NO SERVIR SIN CAMBIO', en: 'DISH(ES) IN CONFLICT — DO NOT SERVE WITHOUT A CHANGE' })}
              </p>
              {conflicts.map((e) => (
                <p key={e.id} className="text-xs text-red-700 mt-1 font-medium">
                  {e.residentName} · {t(MEAL_LABEL[e.mealType])} · {t(e.dish.name)} — {e.validation.issues.filter((i) => i.severity === 'CONFLICT').map((i) => t(i.message)).join('; ')}
                </p>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              {t({ es: 'Sin conflictos de alérgenos ni dieta en el servicio de hoy.', en: 'No allergen or diet conflicts in today’s service.' })}
            </div>
          )}

          {/* Per-meal service rows */}
          {MEALS.filter((m) => entries.some((e) => e.mealType === m)).map((meal) => (
            <div key={meal}>
              <p className="text-[11px] font-bold uppercase text-brand-muted mb-1.5">{t(MEAL_LABEL[meal])}</p>
              <div className="space-y-1.5">
                {entries.filter((e) => e.mealType === meal).map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/40 border border-white/60 px-3 py-2">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${DOT[e.validation.status]}`} />
                    <span className="text-xs font-semibold text-brand-dark min-w-[110px]">{e.residentName}{e.room ? ` · ${t({ es: 'Hab.', en: 'Rm' })} ${e.room}` : ''}</span>
                    <span className="text-xs text-brand-dark flex-1 min-w-[140px]">{t(e.dish.name)}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-brand-accent/10 border border-brand-accent/20 text-brand-accent font-semibold">
                      {label(TEXTURE_LABEL, e.dish.texture)}
                    </span>
                    {e.dish.allergens.map((a) => (
                      <span key={a} className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/50 border border-white/70 text-brand-muted font-semibold">
                        {label(RESTRICTION_CODE_LABEL, a)}
                      </span>
                    ))}
                    {e.restrictions.filter((r) => r.type === 'ALLERGY' || r.type === 'INTOLERANCE' || r.type === 'TEXTURE').map((r, i) => (
                      <span key={i} className={`text-[9px] px-1.5 py-0.5 rounded-full border font-bold ${r.type === 'ALLERGY' ? 'bg-red-500/10 border-red-500/40 text-red-700' : 'bg-amber-500/10 border-amber-500/30 text-amber-700'}`}>
                        ⚠ {label(RESTRICTION_TYPE_LABEL, r.type)}: {label(RESTRICTION_CODE_LABEL, r.code)}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
