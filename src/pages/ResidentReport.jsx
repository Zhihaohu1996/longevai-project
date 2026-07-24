import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Printer, Loader2, ShieldAlert, AlertTriangle, Info, Sparkles, Mail, Check, Send, Pill, Plus, X, MessageSquare, FileDown } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import { LogoMark } from '../components/Logo'
import LanguageSelector from '../components/LanguageSelector'
import { useResidentReport, useSendReport, useReportDeliveries } from '../data/report'
import { useResidentNarrative } from '../data/copilot'
import { useResidentMedications, usePrescribeMedication, useDiscontinueMedication } from '../data/medications'
import { useResidentNotes, useAddNote } from '../data/notes'

const NOTE_AREA = {
  CLINICAL: { es: 'Clínico', en: 'Clinical', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  PSYCH: { es: 'Psicología', en: 'Psychology', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  PHYSIO: { es: 'Fisioterapia', en: 'Physiotherapy', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  NUTRITION: { es: 'Nutrición', en: 'Nutrition', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  NURSING: { es: 'Enfermería', en: 'Nursing', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  COORDINATION: { es: 'Coordinación', en: 'Coordination', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  GENERAL: { es: 'General', en: 'General', cls: 'bg-slate-50 text-slate-600 border-slate-200' },
}

/** Render the AI narrative: paragraphs split on blank lines, **bold** inline,
 *  and the trailing _italic_ disclaimer as a small muted note. */
function renderNarrative(text) {
  return text.split('\n\n').map((para, i) => {
    const isNote = para.startsWith('_') && para.endsWith('_')
    const clean = isNote ? para.slice(1, -1) : para
    const parts = clean.split('**').map((seg, j) => (j % 2 === 1 ? <strong key={j}>{seg}</strong> : <span key={j}>{seg}</span>))
    return isNote ? (
      <p key={i} className="text-[11px] italic text-slate-400 mt-2">{parts}</p>
    ) : (
      <p key={i} className="text-sm leading-relaxed text-slate-700">{parts}</p>
    )
  })
}

const RISK = {
  GREEN: { es: 'Verde (estable)', en: 'Green (stable)', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  YELLOW: { es: 'Amarillo (atención)', en: 'Yellow (attention)', cls: 'text-amber-700 bg-amber-50 border-amber-200' },
  RED: { es: 'Rojo (crítico)', en: 'Red (critical)', cls: 'text-red-700 bg-red-50 border-red-200' },
}
const VITAL = {
  BP_SYSTOLIC: { es: 'PA sistólica', en: 'BP systolic' },
  BP_DIASTOLIC: { es: 'PA diastólica', en: 'BP diastolic' },
  GLUCOSE: { es: 'Glucosa', en: 'Glucose' },
  SPO2: { es: 'SpO₂', en: 'SpO₂' },
  TEMPERATURE: { es: 'Temperatura', en: 'Temperature' },
  HEART_RATE: { es: 'Frecuencia cardíaca', en: 'Heart rate' },
  WEIGHT: { es: 'Peso', en: 'Weight' },
}
const MEAL = {
  BREAKFAST: { es: 'Desayuno', en: 'Breakfast' },
  LUNCH: { es: 'Comida', en: 'Lunch' },
  DINNER: { es: 'Cena', en: 'Dinner' },
  SNACK: { es: 'Colación', en: 'Snack' },
}
const SEV = {
  CRITICAL: { Icon: ShieldAlert, cls: 'text-red-700 bg-red-50 border-red-200', label: { es: 'Crítica', en: 'Critical' } },
  WARNING: { Icon: AlertTriangle, cls: 'text-amber-700 bg-amber-50 border-amber-200', label: { es: 'Vigilar', en: 'Watch' } },
  INFO: { Icon: Info, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', label: { es: 'Información', en: 'Info' } },
}

function Section({ title, children }) {
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="text-[13px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1.5 mb-3">{title}</h2>
      {children}
    </section>
  )
}

export default function ResidentReport() {
  const { residentId } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useLanguage()
  const { report, isLoading, isError } = useResidentReport(residentId)
  const narrative = useResidentNarrative(residentId)
  const sendReport = useSendReport(residentId)
  const { deliveries } = useReportDeliveries(residentId)
  const { has } = useAuth()
  const canPrescribe = has('medication:write')
  const { medications } = useResidentMedications(residentId)
  const prescribe = usePrescribeMedication(residentId)
  const discontinue = useDiscontinueMedication(residentId)
  const [rx, setRx] = useState({ code: '', name: '', doseMg: '', frequencyPerDay: '1' })
  const [showRx, setShowRx] = useState(false)

  const canNote = has('note:write')
  const { notes } = useResidentNotes(residentId)
  const addNote = useAddNote(residentId)
  const [noteDraft, setNoteDraft] = useState({ area: 'CLINICAL', body: '' })

  const submitNote = (e) => {
    e.preventDefault()
    if (!noteDraft.body.trim()) return
    addNote.mutate(
      { area: noteDraft.area, body: noteDraft.body.trim() },
      { onSuccess: () => setNoteDraft({ area: noteDraft.area, body: '' }) },
    )
  }

  const submitRx = (e) => {
    e.preventDefault()
    const doseMg = Number(rx.doseMg)
    const frequencyPerDay = Number(rx.frequencyPerDay)
    if (!rx.code.trim() || !rx.name.trim() || !(doseMg > 0)) return
    prescribe.mutate(
      { code: rx.code.trim(), name: rx.name.trim(), doseMg, frequencyPerDay },
      { onSuccess: () => { setRx({ code: '', name: '', doseMg: '', frequencyPerDay: '1' }); setShowRx(false) } },
    )
  }

  const loc = lang === 'es' ? 'es-MX' : 'en-US'
  const fmtDate = (d) => new Date(d).toLocaleDateString(loc, { year: 'numeric', month: 'long', day: 'numeric' })
  const fmtDateTime = (d) => new Date(d).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short' })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" /> {t({ es: 'Generando reporte…', en: 'Generating report…' })}
      </div>
    )
  }
  if (isError || !report) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-600">{t({ es: 'No se pudo generar el reporte.', en: 'Could not generate the report.' })}</p>
        <button onClick={() => navigate(-1)} className="text-brand-accent underline">{t({ es: 'Volver', en: 'Back' })}</button>
      </div>
    )
  }

  const r = report.resident
  const risk = RISK[r.riskLevel] ?? RISK.GREEN

  return (
    <div className="report-root min-h-screen bg-slate-100 print:bg-white">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .report-root { background: #fff !important; }
          .report-sheet { box-shadow: none !important; margin: 0 !important; max-width: 100% !important; }
          @page { margin: 16mm; }
        }
      `}</style>

      {/* Toolbar (screen only) */}
      <div className="no-print sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-5 py-3 flex items-center justify-between gap-3">
          <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 flex-shrink-0">
            <ArrowLeft className="w-4 h-4" /> {t({ es: 'Volver', en: 'Back' })}
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSelector variant="light" />
            <button
              onClick={() => sendReport.mutate({})}
              disabled={sendReport.isPending}
              className="flex items-center gap-2 px-3.5 py-2 text-sm rounded-xl border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/[0.06] disabled:opacity-60 transition-colors"
            >
              {sendReport.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Mail className="w-4 h-4" />}
              <span className="hidden sm:inline">{t({ es: 'Enviar a familia', en: 'Send to family' })}</span>
            </button>
            <a
              href={`/api/v1/residents/${residentId}/report.pdf?lang=${lang}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-3.5 py-2 text-sm rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 transition-colors"
              title={t({ es: 'PDF generado en el servidor (con resumen IA)', en: 'Server-generated PDF (with AI summary)' })}
            >
              <FileDown className="w-4 h-4" /> <span className="hidden sm:inline">PDF</span>
            </a>
            <button onClick={() => window.print()} className="btn-primary flex items-center gap-2 px-4 py-2 text-sm rounded-xl">
              <Printer className="w-4 h-4" /> <span className="hidden sm:inline">{t({ es: 'Imprimir', en: 'Print' })}</span>
            </button>
          </div>
        </div>
        {/* Send result banner */}
        {(sendReport.isSuccess || sendReport.isError) && (
          <div className="max-w-3xl mx-auto px-5 pb-2.5 -mt-1">
            {sendReport.isSuccess ? (
              <div className="flex items-center gap-2 text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                <Check className="w-4 h-4 flex-shrink-0" />
                {t({ es: 'Resumen enviado a', en: 'Summary sent to' })}{' '}
                <span className="font-semibold">{(sendReport.data?.sent ?? []).map((s) => s.to).join(', ')}</span>
                <span className="text-emerald-600/70">· {t({ es: 'bandeja de salida', en: 'outbox' })}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                {sendReport.error?.code === 'BAD_REQUEST'
                  ? t({ es: 'No hay familiar vinculado a este residente.', en: 'No family member linked to this resident.' })
                  : t({ es: 'No se pudo enviar el resumen.', en: 'Could not send the summary.' })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* The printable sheet */}
      <div className="report-sheet max-w-3xl mx-auto my-6 bg-white shadow-lg rounded-2xl print:rounded-none px-8 sm:px-10 py-8 text-slate-800">
        {/* Letterhead */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <LogoMark size={40} radius="rounded-xl" />
            <div>
              <div className="text-lg font-bold text-brand-dark leading-tight">Longev<span className="text-brand-accent">Ai</span></div>
              <div className="text-xs text-slate-500">Amatista Life · {t({ es: 'Plataforma de Cuidado', en: 'Care Platform' })}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold text-brand-dark">{t({ es: 'Reporte del Residente', en: 'Resident Report' })}</div>
            <div className="text-xs text-slate-500">{fmtDateTime(report.generatedAt)}</div>
          </div>
        </div>

        {/* Resident identity */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-brand-dark">{r.firstName} {r.lastName}</h1>
            <div className="text-sm text-slate-500 mt-0.5">
              {t({ es: 'Habitación', en: 'Room' })} {r.room ?? '—'} · {r.age} {t({ es: 'años', en: 'years' })} · {t({ es: 'Ingreso', en: 'Admitted' })} {fmtDate(r.admittedAt)}
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full border text-xs font-semibold ${risk.cls}`}>
            {t({ es: 'Riesgo', en: 'Risk' })}: {t(risk)}
          </span>
        </div>

        {/* AI-drafted clinical summary (hidden if the copilot is unavailable) */}
        {(narrative.isLoading || narrative.data?.answer) && (
          <section className="mt-6 break-inside-avoid rounded-xl border border-brand-accent/20 bg-brand-accent/[0.04] px-4 py-3">
            <div className="flex items-center gap-2 mb-1.5">
              <Sparkles className="w-4 h-4 text-brand-accent" />
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-brand-accent">
                {t({ es: 'Resumen clínico', en: 'Clinical summary' })}
              </h2>
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-brand-accent/10 text-brand-accent border border-brand-accent/20">
                {narrative.data?.provider === 'claude' ? 'IA · Claude' : t({ es: 'IA', en: 'AI' })}
              </span>
            </div>
            {narrative.isLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" /> {t({ es: 'Redactando resumen…', en: 'Drafting summary…' })}
              </div>
            ) : (
              renderNarrative(narrative.data.answer)
            )}
          </section>
        )}

        {/* Active alerts */}
        <Section title={t({ es: 'Alertas activas', en: 'Active alerts' })}>
          {report.alerts.length === 0 ? (
            <p className="text-sm text-slate-500">{t({ es: 'Sin alertas activas.', en: 'No active alerts.' })}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {report.alerts.map((a) => {
                const sev = SEV[a.severity] ?? SEV.INFO
                return (
                  <li key={a.id} className={`rounded-lg border px-3 py-2 ${sev.cls}`}>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase">
                      <sev.Icon className="w-3.5 h-3.5" /> {t(sev.label)}
                    </div>
                    <div className="text-sm font-semibold text-slate-800 mt-0.5">{t(a.title)}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{t(a.detail)}</div>
                  </li>
                )
              })}
            </ul>
          )}
        </Section>

        {/* Vitals */}
        <Section title={t({ es: 'Últimos signos vitales', en: 'Latest vital signs' })}>
          {report.vitals.length === 0 ? (
            <p className="text-sm text-slate-500">{t({ es: 'Sin registros.', en: 'No records.' })}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {report.vitals.map((v) => (
                <div key={v.type} className="rounded-lg border border-slate-200 px-3 py-2">
                  <div className="text-[11px] text-slate-500">{t(VITAL[v.type] ?? { es: v.type, en: v.type })}</div>
                  <div className="text-lg font-bold text-brand-dark tabular-nums">{v.value} <span className="text-xs font-normal text-slate-500">{v.unit}</span></div>
                  <div className="text-[10px] text-slate-400">{fmtDate(v.measuredAt)}</div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Meal adherence */}
        <Section title={t({ es: 'Adherencia a comidas', en: 'Meal adherence' })}>
          {report.meals.averagePct == null ? (
            <p className="text-sm text-slate-500">{t({ es: 'Sin registros.', en: 'No records.' })}</p>
          ) : (
            <div>
              <p className="text-sm mb-2">
                {t({ es: 'Promedio reciente', en: 'Recent average' })}:{' '}
                <span className={`font-bold ${report.meals.averagePct < 70 ? 'text-amber-600' : 'text-emerald-700'}`}>{report.meals.averagePct}%</span>
                <span className="text-slate-400"> ({report.meals.recent.length} {t({ es: 'registros', en: 'records' })})</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {report.meals.recent.map((m, i) => (
                  <span key={i} className="text-[11px] rounded border border-slate-200 px-2 py-0.5 text-slate-600">
                    {m.date} · {t(MEAL[m.mealType] ?? { es: m.mealType, en: m.mealType })} · {m.percent}%
                  </span>
                ))}
              </div>
            </div>
          )}
        </Section>

        {/* Medications (interactive for prescribers; buttons are screen-only) */}
        <Section title={t({ es: 'Medicamentos activos', en: 'Active medications' })}>
          {medications.length === 0 ? (
            <p className="text-sm text-slate-500">{t({ es: 'Sin medicamentos activos.', en: 'No active medications.' })}</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {medications.map((m) => (
                <li key={m.id} className="text-sm flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <span className="font-medium text-slate-800">{m.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-slate-500 text-xs">{m.doseMg} mg · {m.frequencyPerDay}×/{t({ es: 'día', en: 'day' })}{m.route ? ` · ${m.route}` : ''}</span>
                    {canPrescribe && (
                      <button
                        onClick={() => discontinue.mutate(m.id)}
                        disabled={discontinue.isPending}
                        className="no-print p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                        title={t({ es: 'Suspender', en: 'Discontinue' })}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {canPrescribe && (
            <div className="no-print mt-3">
              {!showRx ? (
                <button onClick={() => setShowRx(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-brand-accent-dark">
                  <Plus className="w-3.5 h-3.5" /> {t({ es: 'Prescribir medicamento', en: 'Prescribe medication' })}
                </button>
              ) : (
                <form onSubmit={submitRx} className="flex flex-wrap items-end gap-2 rounded-lg border border-brand-accent/20 bg-brand-accent/[0.03] p-2.5">
                  <div className="flex flex-col">
                    <label className="text-[10px] text-slate-400 mb-0.5">{t({ es: 'Código', en: 'Code' })}</label>
                    <input value={rx.code} onChange={(e) => setRx({ ...rx, code: e.target.value })} placeholder="METFORMIN" className="w-28 text-sm border border-slate-300 rounded px-2 py-1" />
                  </div>
                  <div className="flex flex-col flex-1 min-w-[140px]">
                    <label className="text-[10px] text-slate-400 mb-0.5">{t({ es: 'Nombre', en: 'Name' })}</label>
                    <input value={rx.name} onChange={(e) => setRx({ ...rx, name: e.target.value })} placeholder="Metformina 850 mg" className="w-full text-sm border border-slate-300 rounded px-2 py-1" />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] text-slate-400 mb-0.5">{t({ es: 'Dosis (mg)', en: 'Dose (mg)' })}</label>
                    <input type="number" min="1" value={rx.doseMg} onChange={(e) => setRx({ ...rx, doseMg: e.target.value })} className="w-20 text-sm border border-slate-300 rounded px-2 py-1" />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] text-slate-400 mb-0.5">{t({ es: 'Veces/día', en: 'Per day' })}</label>
                    <input type="number" min="1" max="24" value={rx.frequencyPerDay} onChange={(e) => setRx({ ...rx, frequencyPerDay: e.target.value })} className="w-16 text-sm border border-slate-300 rounded px-2 py-1" />
                  </div>
                  <button type="submit" disabled={prescribe.isPending} className="btn-primary text-xs px-3 py-1.5 rounded-lg disabled:opacity-60">
                    {prescribe.isPending ? '…' : t({ es: 'Prescribir', en: 'Prescribe' })}
                  </button>
                  <button type="button" onClick={() => setShowRx(false)} className="p-1.5 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
                </form>
              )}
              <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1"><Pill className="w-3 h-3" /> {t({ es: 'Al prescribir se ejecuta la detección de conflictos automáticamente.', en: 'Prescribing runs conflict detection automatically.' })}</p>
            </div>
          )}
        </Section>

        {/* Team notes (cross-discipline; the add form is screen-only) */}
        {(notes.length > 0 || canNote) && (
          <Section title={t({ es: 'Notas del equipo', en: 'Team notes' })}>
            {notes.length === 0 ? (
              <p className="text-sm text-slate-500">{t({ es: 'Sin notas.', en: 'No notes.' })}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {notes.map((n) => {
                  const area = NOTE_AREA[n.area] ?? NOTE_AREA.GENERAL
                  return (
                    <li key={n.id} className="border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${area.cls}`}>{t(area)}</span>
                        <span className="text-[11px] text-slate-500">{n.authorName ?? t({ es: 'Sistema', en: 'System' })}</span>
                        <span className="text-[11px] text-slate-400 ml-auto">{fmtDate(n.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{n.body}</p>
                    </li>
                  )
                })}
              </ul>
            )}

            {canNote && (
              <form onSubmit={submitNote} className="no-print mt-3 rounded-lg border border-brand-accent/20 bg-brand-accent/[0.03] p-2.5">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-accent" />
                  <span className="text-xs font-semibold text-brand-dark">{t({ es: 'Agregar nota', en: 'Add note' })}</span>
                  <select value={noteDraft.area} onChange={(e) => setNoteDraft({ ...noteDraft, area: e.target.value })} className="ml-auto text-xs border border-slate-300 rounded px-2 py-1 bg-white">
                    {Object.keys(NOTE_AREA).map((k) => <option key={k} value={k}>{t(NOTE_AREA[k])}</option>)}
                  </select>
                </div>
                <textarea
                  value={noteDraft.body}
                  onChange={(e) => setNoteDraft({ ...noteDraft, body: e.target.value })}
                  rows={2}
                  placeholder={t({ es: 'Observación para el equipo…', en: 'Observation for the team…' })}
                  className="w-full text-sm border border-slate-300 rounded px-2 py-1.5 resize-y"
                />
                <div className="flex justify-end mt-2">
                  <button type="submit" disabled={addNote.isPending} className="btn-primary text-xs px-3 py-1.5 rounded-lg disabled:opacity-60">
                    {addNote.isPending ? '…' : t({ es: 'Guardar nota', en: 'Save note' })}
                  </button>
                </div>
              </form>
            )}
          </Section>
        )}

        {/* Family delivery history (screen only — not part of the printed report) */}
        {deliveries.length > 0 && (
          <section className="no-print mt-6">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1.5 mb-3 flex items-center gap-2">
              <Send className="w-3.5 h-3.5" /> {t({ es: 'Envíos a familia', en: 'Family deliveries' })}
            </h2>
            <ul className="flex flex-col gap-1.5">
              {deliveries.slice(0, 8).map((d) => (
                <li key={d.id} className="text-xs flex items-center justify-between gap-3 border border-slate-200 rounded-lg px-3 py-1.5">
                  <span className="flex items-center gap-1.5 text-slate-700 min-w-0">
                    <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{d.to}</span>
                  </span>
                  <span className="text-slate-400 flex-shrink-0">{fmtDateTime(d.sentAt ?? d.createdAt)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-slate-200 text-[11px] text-slate-400 flex items-center justify-between">
          <span>LongevAi · Amatista Life · {t({ es: 'Reporte generado', en: 'Report generated' })} {fmtDateTime(report.generatedAt)}</span>
          {r.isSynthetic && <span className="uppercase tracking-wide">{t({ es: 'Datos sintéticos', en: 'Synthetic data' })}</span>}
        </div>
      </div>
    </div>
  )
}
