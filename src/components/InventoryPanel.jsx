import { useState } from 'react'
import { Boxes, Loader2, Database, AlertTriangle, Check } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import { useInventory, useUpdateStock } from '../data/menu'

const STATUS_STYLE = {
  OK: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700',
  LOW: 'bg-amber-500/10 border-amber-500/30 text-amber-700',
  CRITICAL: 'bg-red-500/10 border-red-500/40 text-red-700',
}
const STATUS_LABEL = {
  OK: { es: 'Adecuado', en: 'Adequate' },
  LOW: { es: 'Bajo — reordenar', en: 'Low — reorder' },
  CRITICAL: { es: 'Crítico — sustituir', en: 'Critical — substitute' },
}
const DOT = { OK: 'bg-emerald-500', LOW: 'bg-amber-500', CRITICAL: 'bg-red-500' }

/** One row with its own draft state for the chef's stock count. */
function StockRow({ item, canWrite, onSave, saving }) {
  const { t } = useLanguage()
  const [draft, setDraft] = useState(null) // null = not editing
  const dirty = draft !== null && Number(draft) !== item.stockQty
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2 ${STATUS_STYLE[item.status]}`}>
      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${DOT[item.status]}`} />
      <span className="text-xs font-semibold text-brand-dark min-w-[110px]">{t(item.name)}</span>
      <span className="text-[10px] opacity-80 min-w-[120px]">
        {t({ es: 'mín', en: 'min' })} {item.minQty}{item.unit} · {t({ es: 'semana', en: 'week' })} {item.weeklyNeed}{item.unit}
      </span>
      <span className="text-[10px] font-bold uppercase flex-1">{t(STATUS_LABEL[item.status])}</span>
      {canWrite ? (
        <span className="flex items-center gap-1.5">
          <input
            type="number"
            min="0"
            value={draft ?? item.stockQty}
            onChange={(e) => setDraft(e.target.value)}
            className="glass-input w-24 text-xs text-brand-dark px-2 py-1 rounded-lg text-right"
            aria-label={t({ es: 'Existencia', en: 'Stock' })}
          />
          <span className="text-[10px] text-brand-muted">{item.unit}</span>
          <button
            onClick={() => { onSave(item.id, Number(draft)); setDraft(null) }}
            disabled={!dirty || saving}
            className={`p-1.5 rounded-lg border transition-all ${dirty ? 'bg-brand-accent/15 border-brand-accent/30 text-brand-accent hover:bg-brand-accent/25' : 'bg-white/30 border-white/50 text-brand-muted/50 cursor-not-allowed'}`}
            aria-label={t({ es: 'Guardar existencia', en: 'Save stock' })}
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </span>
      ) : (
        <span className="text-xs font-bold text-brand-dark">{item.stockQty} {item.unit}</span>
      )}
    </div>
  )
}

/**
 * Real-time kitchen inventory (Module 7) — stock per ingredient with the
 * traffic-light status vs the minimum AND the coming week's need from the
 * same MRP aggregator as the shopping list. The chef records the daily
 * count inline (their one write surface).
 */
export default function InventoryPanel() {
  const { t } = useLanguage()
  const { has } = useAuth()
  const { items, isLoading, isError } = useInventory()
  const updateStock = useUpdateStock()
  const canWrite = has('inventory:write')

  const low = items.filter((i) => i.status !== 'OK')

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
            <Boxes className="w-4 h-4 text-brand-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Inventario en tiempo real — datos reales', en: 'Real-time inventory — live data' })}</h3>
            <p className="text-[10px] text-brand-muted flex items-center gap-1">
              <Database className="w-3 h-3" />
              {t({ es: 'Existencias vs. mínimo y la necesidad semanal del MRP', en: 'Stock vs. minimum and the MRP weekly need' })}
            </p>
          </div>
        </div>
        {!isLoading && !isError && (
          low.length > 0 ? (
            <span className="flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700">
              <AlertTriangle className="w-3 h-3" />
              {low.length} {t({ es: 'insumo(s) bajo mínimo', en: 'item(s) below minimum' })}
            </span>
          ) : (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700">
              {t({ es: 'Todo el stock adecuado', en: 'All stock adequate' })}
            </span>
          )
        )}
      </div>

      {isLoading ? (
        <div className="h-40 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-20 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudo cargar el inventario real. Reintente más tarde.', en: 'Could not load the live inventory. Retry later.' })}
        </p>
      ) : items.length === 0 ? (
        <p className="h-20 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Sin insumos registrados.', en: 'No inventory items recorded.' })}</p>
      ) : (
        <div className="space-y-1.5">
          {/* Below-minimum first, then alphabetical (server already sorts by name). */}
          {[...low, ...items.filter((i) => i.status === 'OK')].map((i) => (
            <StockRow
              key={i.id}
              item={i}
              canWrite={canWrite}
              saving={updateStock.isPending}
              onSave={(id, stockQty) => updateStock.mutate({ id, stockQty })}
            />
          ))}
        </div>
      )}
    </div>
  )
}
