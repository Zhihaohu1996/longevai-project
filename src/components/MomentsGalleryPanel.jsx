import { Images, Loader2, Database } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidentMedia } from '../data/media'

/**
 * Each moment category gets a tint + emoji so the wall reads at a glance.
 * Synthetic-only: we show category + caption + date, never a real photo —
 * no image bytes, no PHI. The care team curates; the family reads.
 */
const CATEGORY = {
  MUSIC: { emoji: '🎵', cls: 'from-violet-500/20 to-violet-500/5 text-violet-700', label: { es: 'Música', en: 'Music' } },
  GARDEN: { emoji: '🌿', cls: 'from-emerald-500/20 to-emerald-500/5 text-emerald-700', label: { es: 'Jardín', en: 'Garden' } },
  MEAL: { emoji: '🍽️', cls: 'from-amber-500/20 to-amber-500/5 text-amber-700', label: { es: 'Comida', en: 'Meal' } },
  ACTIVITY: { emoji: '📖', cls: 'from-sky-500/20 to-sky-500/5 text-sky-700', label: { es: 'Actividad', en: 'Activity' } },
  THERAPY: { emoji: '🤸', cls: 'from-teal-500/20 to-teal-500/5 text-teal-700', label: { es: 'Terapia', en: 'Therapy' } },
  CELEBRATION: { emoji: '🎉', cls: 'from-rose-500/20 to-rose-500/5 text-rose-700', label: { es: 'Celebración', en: 'Celebration' } },
}

/**
 * Family Portal "Moments Gallery" — a warm, at-a-glance wall of the care
 * team's curated moments for their relative. Real per-resident data; replaces
 * the mock when live.
 */
export default function MomentsGalleryPanel({ residentId }) {
  const { t, lang } = useLanguage()
  const locale = lang === 'es' ? 'es-MX' : 'en-US'
  const { moments, isLoading, isError } = useResidentMedia(residentId)

  const stamp = (iso) => new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
          <Images className="w-4 h-4 text-brand-accent" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Galería de momentos — datos reales', en: 'Moments gallery — live data' })}</h3>
          <p className="text-[10px] text-brand-muted flex items-center gap-1">
            <Database className="w-3 h-3" />
            {t({ es: 'El equipo comparte momentos del día a día', en: 'The team shares day-to-day moments' })}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="h-24 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-16 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar la galería. Intenta más tarde.', en: 'Could not load the gallery. Try again later.' })}
        </p>
      ) : moments.length === 0 ? (
        <p className="h-16 flex items-center justify-center text-xs text-brand-muted">
          {t({ es: 'Aún no hay momentos compartidos.', en: 'No moments shared yet.' })}
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {moments.map((m) => {
            const c = CATEGORY[m.category] ?? CATEGORY.ACTIVITY
            return (
              <figure key={m.id} className="rounded-xl overflow-hidden border border-white/60 bg-white/40">
                <div className={`h-20 bg-gradient-to-br ${c.cls} flex items-center justify-center`}>
                  <span className="text-3xl" aria-hidden="true">{c.emoji}</span>
                </div>
                <figcaption className="px-2.5 py-2">
                  <span className={`text-[9px] font-bold uppercase tracking-wide ${c.cls.split(' ').pop()}`}>{t(c.label)}</span>
                  <p className="text-[11px] text-brand-dark leading-snug mt-0.5">{m.caption}</p>
                  <p className="text-[10px] text-brand-muted mt-1">{stamp(m.takenAt)}</p>
                </figcaption>
              </figure>
            )
          })}
        </div>
      )}
    </div>
  )
}
