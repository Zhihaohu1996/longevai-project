import { FileText, Download, Calendar, Filter, BarChart3, PieChart as PieChartIcon, TrendingUp, Users, Printer } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useLanguage } from '../i18n/LanguageContext'

const TYPE_COLORS = {
  Quarterly: 'bg-violeta/10 text-violeta-txt border border-violeta/20',
  Weekly: 'bg-turquesa/10 text-turquesa-txt border border-turquesa/20',
  Individual: 'bg-azul/10 text-azul-txt border border-azul/20',
  Audit: 'bg-magenta/10 text-magenta border border-magenta/20',
  Family: 'bg-violeta/10 text-violeta-txt border border-violeta/20',
}

const TYPE_LABELS = {
  Quarterly: { es: 'Trimestral', en: 'Quarterly' },
  Weekly: { es: 'Semanal', en: 'Weekly' },
  Individual: { es: 'Individual', en: 'Individual' },
  Audit: { es: 'Auditoría', en: 'Audit' },
  Family: { es: 'Familiar', en: 'Family' },
}

export default function Reports() {
  const { t } = useLanguage()

  const MONTHLY_DATA = [
    { month: t({ es: 'Oct', en: 'Oct' }), admissions: 2, discharges: 1, incidents: 3 },
    { month: t({ es: 'Nov', en: 'Nov' }), admissions: 3, discharges: 0, incidents: 2 },
    { month: t({ es: 'Dic', en: 'Dec' }), admissions: 1, discharges: 2, incidents: 4 },
    { month: t({ es: 'Ene', en: 'Jan' }), admissions: 2, discharges: 1, incidents: 2 },
    { month: t({ es: 'Feb', en: 'Feb' }), admissions: 1, discharges: 0, incidents: 1 },
    { month: t({ es: 'Mar', en: 'Mar' }), admissions: 2, discharges: 1, incidents: 2 },
  ]

  const REPORTS = [
    {
      id: 1, title: t({ es: 'Resumen Ejecutivo T1 2025', en: 'Q1 2025 Executive Summary' }),
      desc: t({ es: 'Reporte trimestral integral: ocupación, métricas de bienestar, desempeño financiero y recomendaciones estratégicas.', en: 'Comprehensive quarterly report: occupancy, wellbeing metrics, financial performance, and strategic recommendations.' }),
      date: 'March 31, 2025', type: 'Quarterly', pages: 24, status: 'ready',
      sections: [t({ es: 'Resumen Ejecutivo', en: 'Executive Summary' }), t({ es: 'Análisis de KPIs', en: 'KPI Analysis' }), t({ es: 'Resultados de Residentes', en: 'Resident Outcomes' }), t({ es: 'Resumen Financiero', en: 'Financial Summary' }), t({ es: 'Recomendaciones IA', en: 'AI Recommendations' })],
    },
    {
      id: 2, title: t({ es: 'Reporte Clínico Semanal — Semana 16', en: 'Weekly Clinical Report — Week 16' }),
      desc: t({ es: 'Estado clínico de los 24 residentes, resumen de alertas, evaluaciones completadas y cumplimiento de protocolos.', en: 'Clinical status of all 24 residents, alert summary, assessment completions, and protocol compliance.' }),
      date: 'April 1, 2025', type: 'Weekly', pages: 12, status: 'ready',
      sections: [t({ es: 'Resumen de Alertas', en: 'Alert Summary' }), t({ es: 'Estado de Evaluaciones', en: 'Assessment Status' }), t({ es: 'Cambios de Riesgo', en: 'Risk Changes' }), t({ es: 'Desempeño de Personal', en: 'Staff Performance' })],
    },
    {
      id: 3, title: t({ es: 'Reporte de Resultados de Residente — Elena Morales', en: 'Resident Outcome Report — Elena Morales' }),
      desc: t({ es: 'Análisis de trayectoria individual del residente: puntuaciones clínicas, intervenciones, seguimiento de respuesta y evaluación del plan de cuidado.', en: 'Individual resident trajectory analysis: clinical scores, interventions, response tracking, and care plan evaluation.' }),
      date: 'April 1, 2025', type: 'Individual', pages: 8, status: 'ready',
      sections: [t({ es: 'Línea de Tiempo Clínica', en: 'Clinical Timeline' }), t({ es: 'Evolución de Puntuación', en: 'Score Evolution' }), t({ es: 'Registro de Intervenciones', en: 'Intervention Log' }), t({ es: 'Perspectiva Predictiva', en: 'Predictive Outlook' })],
    },
    {
      id: 4, title: t({ es: 'Auditoría de Cumplimiento de Protocolos', en: 'Protocol Compliance Audit' }),
      desc: t({ es: 'Auditoría detallada de todos los protocolos clínicos: tasas de adherencia, brechas, desempeño de especialistas y acciones de mejora.', en: 'Detailed audit of all clinical protocols: adherence rates, gaps, specialist performance, and improvement actions.' }),
      date: 'March 28, 2025', type: 'Audit', pages: 16, status: 'ready',
      sections: [t({ es: 'Resumen de Cumplimiento', en: 'Compliance Summary' }), t({ es: 'Análisis de Brechas', en: 'Gap Analysis' }), t({ es: 'Métricas de Especialistas', en: 'Specialist Metrics' }), t({ es: 'Acciones Pendientes', en: 'Pending Actions' })],
    },
    {
      id: 5, title: t({ es: 'Reporte de Comunicación Familiar', en: 'Family Communication Report' }),
      desc: t({ es: 'Resumen diseñado para familiares: actualizaciones de estado de salud, avances destacados y próximos eventos de cuidado.', en: 'Summary designed for family members: health status updates, progress highlights, and upcoming care events.' }),
      date: 'March 30, 2025', type: 'Family', pages: 6, status: 'draft',
      sections: [t({ es: 'Resumen de Salud', en: 'Health Summary' }), t({ es: 'Progreso', en: 'Progress' }), t({ es: 'Próximos Eventos', en: 'Upcoming Events' }), t({ es: 'Fotos y Actividades', en: 'Photos & Activities' })],
    },
  ]

  const REPORT_SECTIONS = [
    { title: t({ es: 'Ocupación y Censo', en: 'Occupancy & Census' }), icon: Users, value: '87%', detail: t({ es: 'Ocupación promedio T1 · 21/24 camas', en: 'Avg occupancy Q1 · 21/24 beds' }), borderColor: 'border-l-[#8B3FD9]' },
    { title: t({ es: 'Resultados Clínicos', en: 'Clinical Outcomes' }), icon: TrendingUp, value: '+4pts', detail: t({ es: 'Mejora del índice de bienestar', en: 'Wellbeing index improvement' }), borderColor: 'border-l-[#2FD4C6]' },
    { title: t({ es: 'Adherencia a Protocolos', en: 'Protocol Adherence' }), icon: BarChart3, value: '91%', detail: t({ es: 'Tasa de cumplimiento general', en: 'Overall compliance rate' }), borderColor: 'border-l-[#5B8DE5]' },
    { title: t({ es: 'Tasa de Incidentes', en: 'Incident Rate' }), icon: PieChartIcon, value: '2.3/mo', detail: t({ es: 'Promedio este trimestre', en: 'Average this quarter' }), borderColor: 'border-l-[#6E2CA5]' },
  ]
  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {REPORT_SECTIONS.map(section => {
          const Icon = section.icon
          return (
            <div key={section.title} className={`glass-card p-5 border-l-4 ${section.borderColor}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{section.title}</p>
                  <p className="text-xl font-bold font-display text-slate-800 mt-1">{section.value}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{section.detail}</p>
                </div>
                <Icon className="w-5 h-5 text-slate-300" />
              </div>
            </div>
          )
        })}
      </div>

      {/* Monthly Chart */}
      <div className="glass-card p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-800">{t({ es: 'Resumen Mensual de Operaciones', en: 'Monthly Operations Overview' })}</h3>
            <p className="text-[11px] text-slate-500">{t({ es: 'Admisiones, altas e incidentes · 6 meses', en: 'Admissions, discharges, and incidents · 6 months' })}</p>
          </div>
          <div className="flex gap-2">
            <button className="glass-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-slate-500 transition-colors">
              <Filter className="w-3 h-3" />{t({ es: 'Filtrar', en: 'Filter' })}</button>
            <button className="glass-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-slate-500 transition-colors">
              <Download className="w-3 h-3" />{t({ es: 'Exportar', en: 'Export' })}</button>
          </div>
        </div>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MONTHLY_DATA} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, fontSize: 12, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
              <Bar dataKey="admissions" fill="#8B3FD9" radius={[4, 4, 0, 0]} name={t({ es: 'Admisiones', en: 'Admissions' })} />
              <Bar dataKey="discharges" fill="#2FD4C6" radius={[4, 4, 0, 0]} name={t({ es: 'Altas', en: 'Discharges' })} />
              <Bar dataKey="incidents" fill="#5B8DE5" radius={[4, 4, 0, 0]} name={t({ es: 'Incidentes', en: 'Incidents' })} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Reports List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[16px] font-bold text-slate-800">{t({ es: 'Reportes Disponibles', en: 'Available Reports' })}</h2>
          <button className="btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold">
            <FileText className="w-4 h-4" />{t({ es: 'Generar Nuevo Reporte', en: 'Generate New Report' })}</button>
        </div>

        <div className="space-y-3">
          {REPORTS.map(report => (
            <div key={report.id} className="glass-card glass-hover p-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-white/40 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5.5 h-5.5 text-slate-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-[14px] font-semibold text-slate-800 truncate">{report.title}</h3>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${TYPE_COLORS[report.type]}`}>
                      {t(TYPE_LABELS[report.type])}
                    </span>
                    {report.status === 'draft' && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-600 border border-slate-500/20">{t({ es: 'Borrador', en: 'Draft' })}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-500 mb-3">{report.desc}</p>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {report.sections.map(section => (
                      <span key={section} className="text-[10px] font-medium px-2 py-0.5 glass-chip text-slate-500">
                        {section}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {report.date}</span>
                    <span>{report.pages} {t({ es: 'páginas', en: 'pages' })}</span>
                  </div>
                </div>

                <div className="flex gap-2 flex-shrink-0">
                  <button className="glass-btn p-2.5 rounded-xl text-slate-400 hover:text-slate-600 transition-colors" title={t({ es: 'Imprimir', en: 'Print' })}>
                    <Printer className="w-4 h-4" />
                  </button>
                  <button className="btn-primary p-2.5" title={t({ es: 'Descargar', en: 'Download' })}>
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
