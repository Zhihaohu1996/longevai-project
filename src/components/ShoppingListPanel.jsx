import { ShoppingCart, Loader2, Database, Package } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useShoppingList } from '../data/menu'

/**
 * The MRP shopping list (Module 7) — the optimized purchase list for the coming
 * week's planned menu: servings per dish → ingredients × servings × 15% waste.
 * Read by the nutritionist (generates it) and the chef (executes it).
 */
export default function ShoppingListPanel({ days = 7 }) {
  const { t } = useLanguage()
  const { list, isLoading, isError } = useShoppingList(true, days)

  const wastePct = Math.round((list.wasteFactor - 1) * 100)

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <ShoppingCart className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Lista de compras MRP — datos reales', en: 'MRP shopping list — live data' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: `Del menú planeado de ${days} días · margen de merma ${wastePct}%`, en: `From the ${days}-day planned menu · ${wastePct}% waste buffer` })}
            </p>
          </div>
        </div>
        {!isLoading && !isError && (
          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-brand-accent/10 border border-brand-accent/20 text-brand-accent">
            {list.totalServings} {t({ es: 'raciones', en: 'servings' })} · {list.items.length} {t({ es: 'insumos', en: 'items' })}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="h-40 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo generar la lista real. Reintente más tarde.', en: 'Could not generate the live list. Retry later.' })}
        </p>
      ) : list.items.length === 0 ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin menú planeado para el periodo.', en: 'No menu planned for the period.' })}</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Purchase list (2/3) */}
          <div className="lg:col-span-2">
            <p className="text-[11px] font-semibold text-brand-dark mb-1.5">{t({ es: 'Insumos a comprar', en: 'Items to purchase' })}</p>
            <div className="space-y-1">
              {list.items.map((i) => (
                <div key={i.code + i.unit} className="flex items-center gap-3 rounded-xl bg-white/40 border border-white/60 px-3 py-1.5">
                  <Package className="w-3.5 h-3.5 text-brand-muted flex-shrink-0" />
                  <span className="text-xs font-medium text-brand-dark flex-1">{t(i.name)}</span>
                  <span className="text-[10px] text-brand-muted">{t({ es: 'neto', en: 'net' })} {i.netQty}{i.unit}</span>
                  <span className="text-xs font-bold text-brand-accent min-w-[74px] text-right">{i.buyQty} {i.unit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Prep summary (1/3) */}
          <div>
            <p className="text-[11px] font-semibold text-brand-dark mb-1.5">{t({ es: 'Raciones por platillo', en: 'Servings per dish' })}</p>
            <div className="space-y-1">
              {list.dishes.map((d) => (
                <div key={d.code} className="flex items-center gap-2 rounded-xl bg-white/40 border border-white/60 px-3 py-1.5">
                  <span className="text-xs text-brand-dark flex-1 truncate">{t(d.name)}</span>
                  <span className="text-xs font-bold text-brand-dark">×{d.servings}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
