import { useState } from 'react'
import { SlidersHorizontal, Lock, Save, Loader2, Database, CheckCircle2 } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import { useFinanceSummary, useSetBudget, useCloseMonth } from '../data/finance'

const DEPARTMENTS = [
  { key: 'CLINICAL', label: { es: 'Personal clínico', en: 'Clinical staff' } },
  { key: 'NUTRITION', label: { es: 'Nutrición y cocina', en: 'Nutrition & kitchen' } },
  { key: 'THERAPY', label: { es: 'Terapias', en: 'Therapies' } },
  { key: 'ADMIN', label: { es: 'Administración', en: 'Administration' } },
  { key: 'FACILITIES', label: { es: 'Instalaciones', en: 'Facilities' } },
]

/**
 * Finance write surface (FINANCE/OWNER only) — set a department's budget for the
 * current month and run the month-end close (which LOCKS the ledger). Real API,
 * gated by finance:write.
 */
export default function FinanceWritePanel() {
  const { t } = useLanguage()
  const { has } = useAuth()
  const { summary } = useFinanceSummary()
  const setBudget = useSetBudget()
  const closeMonth = useCloseMonth()
  const [department, setDepartment] = useState('CLINICAL')
  const [amount, setAmount] = useState('')

  if (!has('finance:write')) return null

  const month = summary.latestMonth // "YYYY-MM"
  const isClosed = !!month && (summary.closedMonths ?? []).includes(month)
  const periodMonth = month ? `${month}-01` : null
  // A positive amount with at most 2 decimals — mirrors the server's AmountPesos,
  // so an invalid amount is blocked here instead of coming back as a confusing 422.
  const amountValid = /^\d+(\.\d{1,2})?$/.test(amount.trim()) && Number(amount.trim()) > 0

  const saveBudget = (e) => {
    e.preventDefault()
    if (!periodMonth || !amountValid || isClosed || setBudget.isPending) return
    setBudget.mutate({ periodMonth, department, amountPesos: amount.trim() }, { onSuccess: () => setAmount('') })
  }

  return (
    <div className="glass-card p-5 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
          <SlidersHorizontal className="w-4 h-4 text-brand-accent" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Gestión financiera — datos reales', en: 'Financial management — live data' })}</h3>
          <p className="text-[10px] text-brand-muted flex items-center gap-1">
            <Database className="w-3 h-3" />
            {t({ es: 'Presupuestos y cierre de mes', en: 'Budgets and month-end close' })} {month ? `· ${month}` : ''}
          </p>
        </div>
      </div>

      {/* Budget setter */}
      <form onSubmit={saveBudget} className="flex flex-wrap items-end gap-2 mb-3">
        <div className="flex flex-col">
          <label className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Departamento', en: 'Department' })}</label>
          <select value={department} onChange={(e) => setDepartment(e.target.value)} disabled={isClosed} className="text-xs rounded-lg border border-white/60 bg-white/40 px-2 py-1.5 text-brand-dark outline-none disabled:opacity-50">
            {DEPARTMENTS.map((d) => <option key={d.key} value={d.key}>{t(d.label)}</option>)}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Presupuesto (MXN)', en: 'Budget (MXN)' })}</label>
          <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isClosed} placeholder="67000" className="w-32 text-xs rounded-lg border border-white/60 bg-white/40 px-2 py-1.5 text-brand-dark outline-none disabled:opacity-50" />
        </div>
        <button type="submit" disabled={!amountValid || isClosed || setBudget.isPending} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-accent text-white text-xs font-semibold disabled:opacity-40">
          {setBudget.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {t({ es: 'Guardar presupuesto', en: 'Save budget' })}
        </button>
        {amount.trim() && !amountValid && (
          <span className="text-[11px] text-amber-600 font-semibold">{t({ es: 'Monto inválido (>0, máx. 2 decimales)', en: 'Invalid amount (>0, max 2 decimals)' })}</span>
        )}
        {setBudget.isSuccess && !setBudget.isPending && (
          <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold"><CheckCircle2 className="w-3.5 h-3.5" />{t({ es: 'Guardado', en: 'Saved' })}</span>
        )}
      </form>

      {/* Month-end close */}
      <div className="flex items-center gap-3 border-t border-white/40 pt-3">
        {isClosed ? (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted"><Lock className="w-4 h-4" />{t({ es: `Mes ${month} cerrado — libro bloqueado`, en: `Month ${month} closed — ledger locked` })}</span>
        ) : (
          <>
            <button onClick={() => periodMonth && closeMonth.mutate({ periodMonth })} disabled={!periodMonth || closeMonth.isPending} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brand-primary/30 text-brand-primary text-xs font-semibold disabled:opacity-40">
              {closeMonth.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
              {t({ es: `Cerrar mes ${month ?? ''}`, en: `Close month ${month ?? ''}` })}
            </button>
            <span className="text-[10px] text-brand-muted">{t({ es: 'Bloquea el libro: sin más registros ni ediciones de presupuesto', en: 'Locks the ledger: no more entries or budget edits' })}</span>
          </>
        )}
      </div>
      {(setBudget.isError || closeMonth.isError) && (
        <p className="text-[10px] text-red-600 font-semibold mt-2">{t({ es: 'No se pudo guardar. El mes puede estar cerrado o hubo un error de red.', en: 'Could not save. The month may be closed, or a network error occurred.' })}</p>
      )}
    </div>
  )
}
