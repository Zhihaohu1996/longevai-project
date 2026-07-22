import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, ShieldAlert, Loader2, Lock } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { LogoMark } from '../components/Logo'
import LanguageSelector from '../components/LanguageSelector'
import { useAuditLog, useAuditIntegrity } from '../data/audit'

const ACTIONS = ['', 'LOGIN', 'LOGIN_FAILED', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'READ', 'EXPORT']

const ACTION_COLOR = {
  LOGIN: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  LOGIN_FAILED: 'text-red-700 bg-red-50 border-red-200',
  LOGOUT: 'text-slate-600 bg-slate-50 border-slate-200',
  CREATE: 'text-violet-700 bg-violet-50 border-violet-200',
  UPDATE: 'text-amber-700 bg-amber-50 border-amber-200',
  DELETE: 'text-red-700 bg-red-50 border-red-200',
  READ: 'text-sky-700 bg-sky-50 border-sky-200',
  EXPORT: 'text-teal-700 bg-teal-50 border-teal-200',
}

export default function AuditLog() {
  const navigate = useNavigate()
  const { t, lang } = useLanguage()
  const [action, setAction] = useState('')
  const { entries, total, isLoading, isError, error } = useAuditLog({ action: action || undefined })
  const { integrity } = useAuditIntegrity()
  const isForbidden = error?.status === 403

  const loc = lang === 'es' ? 'es-MX' : 'en-US'
  const fmt = (d) => new Date(d).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'medium' })

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center justify-between gap-3">
          <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4" /> {t({ es: 'Volver', en: 'Back' })}
          </button>
          <div className="flex items-center gap-3">
            <LanguageSelector variant="light" />
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-5 py-6">
        <div className="flex items-center gap-3 mb-5">
          <LogoMark size={36} radius="rounded-xl" />
          <div>
            <h1 className="text-lg font-bold text-brand-dark">{t({ es: 'Bitácora de auditoría', en: 'Audit log' })}</h1>
            <p className="text-xs text-slate-500">{t({ es: 'Registro inalterable de accesos y cambios (LFPDPPP / NOM-024)', en: 'Tamper-evident record of access and changes (LFPDPPP / NOM-024)' })}</p>
          </div>
        </div>

        {isError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
            <Lock className="w-10 h-10 text-slate-400" />
            <p className="text-slate-600">
              {isForbidden
                ? t({ es: 'No tiene permiso para ver la bitácora de auditoría.', en: 'You do not have permission to view the audit log.' })
                : t({ es: 'No se pudo cargar la bitácora. Verifique la conexión e intente de nuevo.', en: 'Could not load the audit log. Check the connection and try again.' })}
            </p>
          </div>
        ) : (
          <>
            {/* Integrity + filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              {integrity && (
                integrity.ok ? (
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                    <ShieldCheck className="w-4 h-4" /> {t({ es: 'Cadena íntegra — sin alteraciones', en: 'Chain intact — no tampering' })}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                    <ShieldAlert className="w-4 h-4" /> {t({ es: 'Cadena rota — posible alteración', en: 'Chain broken — possible tampering' })}
                  </span>
                )
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{total} {t({ es: 'registros', en: 'records' })}</span>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  className="text-sm border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-700"
                >
                  {ACTIONS.map((a) => (
                    <option key={a} value={a}>{a === '' ? t({ es: 'Todas las acciones', en: 'All actions' }) : a}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-200">
                      <th className="px-4 py-2.5 font-semibold">{t({ es: 'Fecha/hora', en: 'Timestamp' })}</th>
                      <th className="px-4 py-2.5 font-semibold">{t({ es: 'Actor', en: 'Actor' })}</th>
                      <th className="px-4 py-2.5 font-semibold">{t({ es: 'Acción', en: 'Action' })}</th>
                      <th className="px-4 py-2.5 font-semibold">{t({ es: 'Entidad', en: 'Entity' })}</th>
                      <th className="px-4 py-2.5 font-semibold">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
                    ) : entries.length === 0 ? (
                      <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">{t({ es: 'Sin registros', en: 'No records' })}</td></tr>
                    ) : (
                      entries.map((e) => (
                        <tr key={e.id} className="border-b border-slate-100 hover:bg-slate-50/60">
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap tabular-nums">{fmt(e.at)}</td>
                          <td className="px-4 py-2.5">
                            <span className="text-slate-800">{e.actorName ?? t({ es: 'sistema', en: 'system' })}</span>
                            {e.actorRole && <span className="text-[10px] text-slate-400 ml-1.5">{e.actorRole}</span>}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ACTION_COLOR[e.action] ?? 'text-slate-600 bg-slate-50 border-slate-200'}`}>{e.action}</span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {e.entityType}
                            {e.metadata && Object.keys(e.metadata).length > 0 && (
                              <span className="text-[10px] text-slate-400 ml-1.5">{Object.entries(e.metadata).map(([k, v]) => `${k}=${v}`).join(' · ')}</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-slate-400 text-xs tabular-nums">{e.ip ?? '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
