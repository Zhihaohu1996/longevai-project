import { TrendingUp, TrendingDown, Minus, Users, Activity, AlertTriangle, ShieldCheck, Sparkles, ClipboardList, CalendarDays, Siren, Microscope, MessageSquare, Bot } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import OverviewPanel from '../components/OverviewPanel'
import AlertsPanel from '../components/AlertsPanel'
import { useOverview } from '../data/overview'

const KPI_DATA = [
  { label: { es: 'Ocupación', en: 'Occupancy' }, value: '87%', delta: '+3.2%', trend: 'up', icon: Users, color: 'from-[#8B3FD9] to-[#6E2CA5]' },
  { label: { es: 'Índice de Bienestar', en: 'Wellbeing Index' }, value: '76/100', delta: '+4 pts', trend: 'up', icon: Activity, color: 'from-[#2FD4C6] to-[#0E8C7E]' },
  { label: { es: 'Alertas Activas', en: 'Active Alerts' }, value: '7', delta: { es: '2 críticas', en: '2 critical' }, trend: 'down', icon: AlertTriangle, color: 'from-rose-500 to-rose-600' },
  { label: { es: 'Adherencia a Protocolos', en: 'Protocol Adherence' }, value: '91%', delta: '+2.1%', trend: 'up', icon: ShieldCheck, color: 'from-[#5B8DE5] to-[#3F72CC]' },
]

const WELLBEING_DATA = [
  { week: 'W1', value: 68 }, { week: 'W2', value: 70 }, { week: 'W3', value: 69 },
  { week: 'W4', value: 71 }, { week: 'W5', value: 72 }, { week: 'W6', value: 71 },
  { week: 'W7', value: 73 }, { week: 'W8', value: 72 }, { week: 'W9', value: 74 },
  { week: 'W10', value: 73 }, { week: 'W11', value: 75 }, { week: 'W12', value: 74 },
  { week: 'W13', value: 75 }, { week: 'W14', value: 74 }, { week: 'W15', value: 76 },
  { week: 'W16', value: 76 },
]

const RISK_DATA = [
  { name: { es: 'Estable', en: 'Stable' }, value: 14, color: '#22c55e' },
  { name: { es: 'Monitoreo', en: 'Monitor' }, value: 7, color: '#f59e0b' },
  { name: { es: 'Crítico', en: 'Critical' }, value: 3, color: '#ef4444' },
]

const COMPONENT_SCORES = [
  { name: { es: 'Barthel', en: 'Barthel' }, value: '72/100', delta: '+8pts', up: true, color: 'border-l-[#8B3FD9]' },
  { name: { es: 'Riesgo GDS', en: 'GDS Risk' }, value: '8/15', delta: '-3pts', up: false, color: 'border-l-[#5B8DE5]' },
  { name: { es: 'WHOQOL', en: 'WHOQOL' }, value: '61/100', delta: { es: 'estable', en: 'stable' }, up: null, color: 'border-l-slate-400' },
  { name: { es: 'Adh. Alim.', en: 'Meal Adh.' }, value: '82%', delta: '+4pts', up: true, color: 'border-l-[#2FD4C6]' },
  { name: { es: 'Actividad', en: 'Activity' }, value: '78%', delta: '+2pts', up: true, color: 'border-l-[#6E2CA5]' },
]

const SATISFACTION = [
  { label: { es: 'Satisfacción Familiar', en: 'Family Satisfaction' }, value: 4.4, max: 5, pct: 88, delta: { es: '↑ 0.2 pts', en: '↑ 0.2 pts' }, color: 'bg-[#8B3FD9]' },
  { label: { es: 'Bienestar del Residente', en: 'Resident Wellbeing' }, value: 3.9, max: 5, pct: 78, delta: { es: '↑ 0.1 pts', en: '↑ 0.1 pts' }, color: 'bg-[#2FD4C6]' },
  { label: { es: 'Clima Laboral', en: 'Staff Climate' }, value: 3.7, max: 5, pct: 74, delta: { es: '= sin cambio', en: '= unchanged' }, color: 'bg-slate-400' },
]

const STAFF = [
  { initials: 'DG', name: 'Dr. M. García', role: { es: 'Gerontólogo · 6 residentes', en: 'Gerontologist · 6 residents' }, status: { es: 'Disponible', en: 'Available' }, statusColor: 'bg-green-500/10 text-green-700 border border-green-500/20', tasks: '5/6', gradient: 'from-[#2FD4C6] to-[#0E8C7E]' },
  { initials: 'RV', name: 'Dr. R. Vargas', role: { es: 'Psicólogo · 5 residentes', en: 'Psychologist · 5 residents' }, status: { es: 'En sesión', en: 'In session' }, statusColor: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', tasks: '3/5', gradient: 'from-[#5B8DE5] to-[#3F72CC]' },
  { initials: 'LC', name: 'Lic. L. Castillo', role: { es: 'Nutriólogo · 8 residentes', en: 'Nutritionist · 8 residents' }, status: { es: 'Disponible', en: 'Available' }, statusColor: 'bg-green-500/10 text-green-700 border border-green-500/20', tasks: '4/7', gradient: 'from-[#8B3FD9] to-[#6E2CA5]' },
  { initials: 'PT', name: 'Lic. P. Torres', role: { es: 'Fisioterapeuta · 8 residentes', en: 'Physiotherapist · 8 residents' }, status: { es: 'En visita', en: 'On visit' }, statusColor: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', tasks: '2/6', gradient: 'from-[#6E2CA5] to-[#8B3FD9]' },
  { initials: 'AM', name: 'Enf. A. Méndez', role: { es: 'Jefa de Enfermería · 24 residentes', en: 'Head Nurse · 24 residents' }, status: { es: 'Disponible', en: 'Available' }, statusColor: 'bg-green-500/10 text-green-700 border border-green-500/20', tasks: '8/10', gradient: 'from-[#2FD4C6] to-[#5B8DE5]' },
  { initials: 'JR', name: 'Chef J. Ríos', role: { es: 'Chef Principal · Cocina', en: 'Head Chef · Kitchen' }, status: { es: 'Cocinando', en: 'Cooking' }, statusColor: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', tasks: '3/5', gradient: 'from-[#5B8DE5] to-[#8B3FD9]' },
]

const TIMELINE = [
  { time: '8:45 AM', title: { es: 'Alerta de glucosa — Elena Morales', en: 'Glucose alert — Elena Morales' }, desc: { es: 'Glucosa en ayunas 142 mg/dL — por encima del umbral', en: 'Fasting glucose 142 mg/dL — above threshold' }, type: 'critical' },
  { time: '9:10 AM', title: { es: 'Evaluación TUG vencida', en: 'TUG assessment overdue' }, desc: { es: 'Jorge Hernández — 9 días pendiente', en: 'Jorge Hernández — 9 days pending' }, type: 'warning' },
  { time: '9:30 AM', title: { es: 'Plan de comidas aprobado', en: 'Meal plan approved' }, desc: { es: 'Lic. Castillo validó 3 dietas especiales', en: 'Lic. Castillo validated 3 special diets' }, type: 'success' },
  { time: '10:00 AM', title: { es: 'Briefing interdisciplinario', en: 'Interdisciplinary briefing' }, desc: { es: 'Todos los especialistas alineados para semana 16', en: 'All specialists aligned for week 16' }, type: 'info' },
  { time: '10:30 AM', title: { es: 'Evaluación WHOQOL completa', en: 'WHOQOL assessment complete' }, desc: { es: 'Rosa Jiménez — dominio social señalizado', en: 'Rosa Jiménez — social domain flagged' }, type: 'warning' },
]

const TIMELINE_COLORS = {
  critical: 'bg-rose-500 border-rose-500',
  warning: 'bg-amber-500 border-amber-500',
  success: 'bg-green-500 border-green-500',
  info: 'bg-emerald-500 border-emerald-500',
}

export default function ExecutiveDashboard({ onOpenCopilot }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { overview } = useOverview()
  const useLive = flags.api.alerts && !flags.demoMode

  // Keep the hard headline numbers consistent with the live overview below.
  const kpis = KPI_DATA.map((k) =>
    useLive && k.label.en === 'Active Alerts'
      ? {
          ...k,
          value: String(overview.alerts.active),
          delta: { es: `${overview.alerts.bySeverity.CRITICAL} críticas`, en: `${overview.alerts.bySeverity.CRITICAL} critical` },
          trend: overview.alerts.active > 0 ? 'down' : 'up',
        }
      : k,
  )
  const riskData = useLive
    ? [
        { name: { es: 'Estable', en: 'Stable' }, value: overview.residents.byRisk.GREEN, color: '#22c55e' },
        { name: { es: 'Monitoreo', en: 'Monitor' }, value: overview.residents.byRisk.YELLOW, color: '#f59e0b' },
        { name: { es: 'Crítico', en: 'Critical' }, value: overview.residents.byRisk.RED, color: '#ef4444' },
      ]
    : RISK_DATA
  const residentTotal = useLive ? overview.residents.total : 24

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon
          return (
            <div key={i} className="relative glass-card p-5 overflow-hidden group">
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${kpi.color}`} />
              <div className="absolute top-4 right-4 opacity-[0.07] group-hover:opacity-[0.12] transition-opacity">
                <Icon className="w-12 h-12" />
              </div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{t(kpi.label)}</p>
              <p className="font-display text-3xl font-bold text-slate-800 mt-1">{kpi.value}</p>
              <div className={`inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full text-[11px] font-semibold ${kpi.trend === 'up' ? 'bg-turquesa/15 text-turquesa-txt border border-turquesa/25' : kpi.trend === 'down' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                }`}>
                {kpi.trend === 'up' ? <TrendingUp className="w-3 h-3" /> : kpi.trend === 'down' ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {t(kpi.delta)}
              </div>
            </div>
          )
        })}
      </div>

      {/* Live facility overview + alerts (real data, A-10) — the CEO sees the
          same "who needs attention" picture as the care team, not a separate copy. */}
      {flags.api.alerts && !flags.demoMode && <OverviewPanel />}
      {flags.api.alerts && !flags.demoMode && <AlertsPanel />}
      {useLive && (
        <div className="flex justify-end">
          <button
            onClick={() => navigate('/audit')}
            className="inline-flex items-center gap-2 text-[12px] font-medium text-brand-accent hover:text-brand-accent-dark transition-colors"
          >
            <ShieldCheck className="w-4 h-4" /> {t({ es: 'Bitácora de auditoría', en: 'Audit log' })}
          </button>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Wellbeing Chart */}
        <div className="lg:col-span-3 glass-card p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-[14px] font-semibold text-slate-800">{t({ es: 'Índice de Bienestar — 16 Semanas', en: 'Wellbeing Index — 16 Weeks' })}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">{t({ es: 'Barthel · GDS · WHOQOL · Adherencia · Actividad', en: 'Barthel · GDS · WHOQOL · Adherence · Activity' })}</p>
            </div>
            <div className="flex bg-black/[0.06] rounded-xl p-0.5">
              <button className="px-3 py-1.5 text-[11px] font-medium bg-white/80 rounded-lg shadow-sm text-slate-700">{t({ es: 'Ciclo', en: 'Cycle' })}</button>
              <button className="px-3 py-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-700">{t({ es: 'Mensual', en: 'Monthly' })}</button>
            </div>
          </div>

          {/* Component Scores */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mb-4">
            {COMPONENT_SCORES.map((score, i) => (
              <div key={i} className={`bg-white/40 rounded-xl p-3 border-l-[3px] ${score.color}`}>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{t(score.name)}</p>
                <p className="font-display text-[16px] font-bold text-slate-800 mt-1">{score.value}</p>
                <span className={`inline-block text-[9px] font-semibold mt-1 px-1.5 py-0.5 rounded-full ${score.up === true ? 'bg-turquesa/15 text-turquesa-txt border border-turquesa/25' : score.up === false ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                  }`}>
                  {t(score.delta)}
                </span>
              </div>
            ))}
          </div>

          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WELLBEING_DATA}>
                <defs>
                  <linearGradient id="wellbeingGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B3FD9" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#8B3FD9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 85]} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, fontSize: 12, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }}
                  formatter={(v) => [v, t({ es: 'Índice', en: 'Index' })]}
                />
                <Area type="monotone" dataKey="value" stroke="#8B3FD9" strokeWidth={2.5} fill="url(#wellbeingGradient)" dot={false} activeDot={{ r: 5, fill: '#8B3FD9' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-[14px] font-semibold text-slate-800">{t({ es: 'Distribución de Riesgo', en: 'Risk Distribution' })}</h3>
          <p className="text-[11px] text-slate-500">{residentTotal} {t({ es: 'residentes activos', en: 'active residents' })}</p>

          <div className="flex items-center gap-6 mt-4">
            <div className="w-[140px] h-[140px] flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskData} innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                    {riskData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {riskData.map((r, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: r.color }} />
                  <span className="text-[12px] text-slate-500 flex-1">{t(r.name)}</span>
                  <span className="font-display text-[14px] font-bold text-slate-800">{r.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t hairline">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-3">{t({ es: 'Semana a Semana', en: 'Week-over-Week' })}</p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20 text-[11px] font-semibold">{t({ es: '↑ 2 empeoraron', en: '↑ 2 worsened' })}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-500/10 text-green-600 border border-green-500/20 text-[11px] font-semibold">{t({ es: '↓ 1 mejoró', en: '↓ 1 improved' })}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-500/10 text-slate-500 border border-slate-500/20 text-[11px] font-semibold">{t({ es: '= 21 estables', en: '= 21 stable' })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Insights + Satisfaction */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* AI Insights */}
        <div className="lg:col-span-3 glass-dark rounded-3xl p-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
          <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-[#8B3FD9]/25 to-transparent rounded-full -translate-y-1/2 translate-x-1/4" />

          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-brand-accent-light" />
              <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-accent-light">{t({ es: 'Análisis IA — Síntesis Matutina', en: 'AI Insights — Morning Synthesis' })}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-white/85">
              <strong className="text-white">{t({ es: '3 residentes requieren atención prioritaria esta semana.', en: '3 residents require priority attention this week.' })}</strong>{' '}
              {t({ es: 'Elena Morales (Rm. 12) muestra baja adherencia alimentaria correlacionada con deterioro del GDS. Jorge Hernández (Rm. 5) tiene una evaluación funcional pendiente desde hace 9 días. Rosa Jiménez (Rm. 8) presenta una caída en el dominio social del WHOQOL.', en: 'Elena Morales (Rm. 12) shows low dietary adherence correlated with GDS deterioration. Jorge Hernández (Rm. 5) has a pending functional assessment for 9 days. Rosa Jiménez (Rm. 8) shows a drop in WHOQOL social domain.' })}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              {[
                { es: 'Ver residentes en riesgo', en: 'View at-risk residents' },
                { es: 'Plan de intervención', en: 'Intervention plan' },
                { es: 'Resumen general', en: 'General summary' },
              ].map((label, i) => (
                <button
                  key={i}
                  onClick={onOpenCopilot}
                  className="px-3.5 py-1.5 rounded-full border border-white/20 bg-white/[0.07] text-[11px] text-white/70
                    hover:bg-white/[0.15] hover:text-white hover:border-white/30 transition-all"
                >
                  {t(label)}
                </button>
              ))}
            </div>

            <div className="border-t hairline-w mt-5 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-accent-light mb-2">{t({ es: 'Oportunidades Detectadas', en: 'Detected Opportunities' })}</p>
              <div className="space-y-1.5 text-[12px] text-white/70">
                <p>{t({ es: '• Ocupación: 3 camas disponibles — potencial +$45,000 MXN/mes', en: '• Occupancy: 3 beds available — potential +$45,000 MXN/month' })}</p>
                <p>{t({ es: '• Adherencia nutricional: 6 residentes por debajo del 70% — se recomienda ajuste de menú', en: '• Nutritional adherence: 6 residents below 70% — menu adjustment recommended' })}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Satisfaction */}
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-[14px] font-semibold text-slate-800">{t({ es: 'Puntuaciones de Satisfacción', en: 'Satisfaction Scores' })}</h3>
          <p className="text-[11px] text-slate-500 mb-5">{t({ es: 'Encuesta por ciclo · T1 2025', en: 'Per cycle survey · Q1 2025' })}</p>

          <div className="space-y-5">
            {SATISFACTION.map((s, i) => (
              <div key={i}>
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[12px] font-semibold text-slate-700">{t(s.label)}</span>
                  <span className="font-display text-xl font-bold text-slate-800">{s.value}<span className="text-sm text-slate-500">/{s.max}</span></span>
                </div>
                <div className="w-full h-2 bg-black/[0.06] rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${s.color} transition-all duration-1000`} style={{ width: `${s.pct}%` }} />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">{t(s.delta)}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 bg-violeta/10 border border-violeta/20 rounded-xl p-3 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-700">{t({ es: 'General: 4.0 / 5.0 · Meta ≥ 4.2', en: 'Overall: 4.0 / 5.0 · Target ≥ 4.2' })}</span>
            <span className="text-[11px] font-semibold text-amber-600 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full">= 4.0</span>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Staff */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-800">{t({ es: 'Personal en Turno', en: 'Staff on Duty' })}</h3>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold bg-green-500/10 text-green-700 border border-green-500/20 px-2.5 py-0.5 rounded-full">{t({ es: '8 activos', en: '8 active' })}</span>
            </div>
          </div>
          <div className="space-y-1 max-h-[360px] overflow-y-auto">
            {STAFF.map(s => (
              <div key={s.initials} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/60 transition-colors cursor-pointer group">
                <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${s.gradient} flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0`}>
                  {s.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-slate-700 truncate">{s.name}</p>
                  <p className="text-[10px] text-slate-500 truncate">{t(s.role)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.statusColor}`}>{t(s.status)}</span>
                  <p className="text-[9px] text-slate-500 mt-0.5">{s.tasks} {t({ es: 'tareas', en: 'tasks' })}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="glass-card p-6">
          <h3 className="text-[14px] font-semibold text-slate-800 mb-4">{t({ es: 'Línea de Actividad', en: 'Activity Timeline' })}</h3>
          <div className="space-y-0 max-h-[360px] overflow-y-auto">
            {TIMELINE.map((item, i) => (
              <div key={i} className="flex gap-3 group">
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className={`w-2.5 h-2.5 rounded-full mt-1.5 ${TIMELINE_COLORS[item.type].split(' ')[0]}`} />
                  {i < TIMELINE.length - 1 && <div className="w-px flex-1 bg-black/[0.08] my-1" />}
                </div>
                <div className="pb-5 flex-1">
                  <p className="text-[10px] text-slate-500">{item.time}</p>
                  <p className="text-[12px] font-medium text-slate-700 mt-0.5">{t(item.title)}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{t(item.desc)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6">
          <h3 className="text-[14px] font-semibold text-slate-800 mb-4">{t({ es: 'Acciones Rápidas', en: 'Quick Actions' })}</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: t({ es: 'Nueva Evaluación', en: 'New Assessment' }), Icon: ClipboardList, color: 'bg-violeta/10 hover:bg-violeta/20 border-violeta/20 text-violeta-txt' },
              { label: t({ es: 'Agendar Visita', en: 'Schedule Visit' }), Icon: CalendarDays, color: 'bg-turquesa/10 hover:bg-turquesa/20 border-turquesa/20 text-turquesa-txt' },
              { label: t({ es: 'Reportar Alerta', en: 'Report Alert' }), Icon: Siren, color: 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20 text-rose-600' },
              { label: t({ es: 'Solicitar Laboratorio', en: 'Request Lab' }), Icon: Microscope, color: 'bg-azul/10 hover:bg-azul/20 border-azul/20 text-azul-txt' },
              { label: t({ es: 'Mensaje al Equipo', en: 'Team Message' }), Icon: MessageSquare, color: 'bg-magenta/10 hover:bg-magenta/20 border-magenta/20 text-magenta' },
              { label: t({ es: 'Análisis IA', en: 'AI Analysis' }), Icon: Bot, color: 'bg-violeta/10 hover:bg-violeta/20 border-violeta/20 text-violeta-txt' },
            ].map(action => (
              <button key={action.label} className={`flex flex-col items-center gap-2 p-4 rounded-xl border ${action.color} transition-all cursor-pointer`}>
                <action.Icon className="w-6 h-6" />
                <span className="text-[11px] font-medium text-slate-600">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
