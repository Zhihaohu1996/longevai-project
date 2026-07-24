import { useState } from 'react'
import { AlertTriangle, Clock, ChevronDown, ChevronUp, Shield, Pill, Activity } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

export default function Alerts() {
  const { t } = useLanguage()

  const ALERTS_DATA = [
    {
      id: 1, type: 'critical', title: t({ es: 'Nivel de glucosa crítico — Elena Morales', en: 'Glucose level critical — Elena Morales' }),
      desc: t({ es: 'Glucosa en ayunas 142 mg/dL, por encima del umbral de 130. Tercera lectura elevada en 5 días. Tendencia: ascendente.', en: 'Fasting glucose 142 mg/dL, above 130 threshold. Third elevated reading in 5 days. Trend: upward.' }),
      time: t({ es: '8:45 AM · Hoy', en: '8:45 AM · Today' }), resident: 'Elena Morales', room: 12,
      assignee: 'Dr. A. Fuentes', icon: Activity,
      actions: [t({ es: 'Ajustar medicación', en: 'Adjust medication' }), t({ es: 'Programar análisis', en: 'Schedule lab work' }), t({ es: 'Notificar a familia', en: 'Notify family' })],
    },
    {
      id: 2, type: 'critical', title: t({ es: 'Riesgo de caída detectado — Enrique Salazar', en: 'Fall risk detected — Enrique Salazar' }),
      desc: t({ es: 'La puntuación de movilidad cayó 15 pts en 72 hrs. Prueba TUG: 18s (era 12s). Se requiere evaluación de equilibrio de inmediato.', en: 'Mobility score dropped 15 pts in 72 hrs. TUG test: 18s (was 12s). Balance assessment needed immediately.' }),
      time: t({ es: '9:00 AM · Hoy', en: '9:00 AM · Today' }), resident: 'Enrique Salazar', room: 20,
      assignee: 'Lic. P. Torres', icon: AlertTriangle,
      actions: [t({ es: 'Evaluación de emergencia', en: 'Emergency assessment' }), t({ es: 'Activar protocolo de caídas', en: 'Activate fall protocol' }), t({ es: 'Verificación de seguridad', en: 'Room safety check' })],
    },
    {
      id: 3, type: 'warning', title: t({ es: 'Evaluación vencida — Jorge Hernández', en: 'Assessment overdue — Jorge Hernández' }),
      desc: t({ es: 'Evaluación funcional TUG pendiente por 9 días. El protocolo requiere evaluación semanal para residentes en riesgo de monitoreo.', en: 'TUG functional assessment pending for 9 days. Protocol requires weekly assessment for monitor-risk residents.' }),
      time: t({ es: '9:10 AM · Hoy', en: '9:10 AM · Today' }), resident: 'Jorge Hernández', room: 5,
      assignee: 'Lic. P. Torres', icon: Clock,
      actions: [t({ es: 'Programar ahora', en: 'Schedule now' }), t({ es: 'Reasignar especialista', en: 'Reassign specialist' })],
    },
    {
      id: 4, type: 'warning', title: t({ es: 'Declive en dominio social WHOQOL — Rosa Jiménez', en: 'WHOQOL social domain decline — Rosa Jiménez' }),
      desc: t({ es: 'La puntuación del dominio social cayó de 68 a 52 (-16 pts). Se correlaciona con una reducción en la participación en actividades grupales.', en: 'Social domain score dropped from 68 to 52 (-16 pts). Correlates with reduced participation in group activities.' }),
      time: t({ es: '9:30 AM · Hoy', en: '9:30 AM · Today' }), resident: 'Rosa Jiménez', room: 8,
      assignee: 'Dr. R. Vargas', icon: Activity,
      actions: [t({ es: 'Intervención grupal', en: 'Group intervention' }), t({ es: 'Sesión individual', en: 'Individual session' }), t({ es: 'Reunión familiar', en: 'Family meeting' })],
    },
    {
      id: 5, type: 'warning', title: t({ es: 'Adherencia dietética por debajo del umbral', en: 'Dietary adherence below threshold' }),
      desc: t({ es: '6 residentes por debajo del 80% de adherencia esta semana: Elena M., Dolores A., Enrique S., Isabel P., Teresa F., Raúl C.', en: '6 residents below 80% adherence this week: Elena M., Dolores A., Enrique S., Isabel P., Teresa F., Raúl C.' }),
      time: t({ es: '10:00 AM · Hoy', en: '10:00 AM · Today' }), resident: t({ es: 'Múltiple', en: 'Multiple' }), room: null,
      assignee: 'Lic. L. Castillo', icon: Pill,
      actions: [t({ es: 'Revisar planes de menú', en: 'Review menu plans' }), t({ es: 'Consultas individuales', en: 'Individual consultations' })],
    },
    {
      id: 6, type: 'info', title: t({ es: 'Potencial interacción medicamentosa', en: 'Medication interaction potential' }),
      desc: t({ es: 'Elena Morales: Nuevo suplemento puede interactuar con Metformina. Se recomienda revisión antes de la próxima dosis.', en: 'Elena Morales: New supplement may interact with Metformin. Review recommended before next dose.' }),
      time: t({ es: '10:15 AM · Hoy', en: '10:15 AM · Today' }), resident: 'Elena Morales', room: 12,
      assignee: 'Dr. A. Fuentes', icon: Shield,
      actions: [t({ es: 'Revisar receta', en: 'Review prescription' }), t({ es: 'Consultar farmacéutico', en: 'Consult pharmacist' })],
    },
    {
      id: 7, type: 'info', title: t({ es: 'Revisión de protocolo pendiente — Semana 16', en: 'Protocol review due — Week 16' }),
      desc: t({ es: 'Revisión trimestral de cumplimiento de protocolos programada. Adherencia actual: 91%. Meta: 95%.', en: 'Quarterly protocol compliance review scheduled. Current adherence: 91%. Target: 95%.' }),
      time: t({ es: '11:00 AM · Hoy', en: '11:00 AM · Today' }), resident: null, room: null,
      assignee: 'Dra. García', icon: Shield,
      actions: [t({ es: 'Generar reporte', en: 'Generate report' }), t({ es: 'Programar reunión', en: 'Schedule meeting' })],
    },
  ]

  const TYPE_CONFIG = {
    critical: {
      label: t({ es: 'Crítico', en: 'Critical' }), bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-600',
      badgeBg: 'bg-rose-500/10 text-rose-700 border border-rose-500/20', iconBg: 'bg-rose-500/15', iconColor: 'text-rose-600',
      ringColor: 'ring-rose-500/20'
    },
    warning: {
      label: t({ es: 'Vigilar', en: 'Watch' }), bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-600',
      badgeBg: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', iconBg: 'bg-amber-500/15', iconColor: 'text-amber-600',
      ringColor: 'ring-amber-500/20'
    },
    info: {
      label: t({ es: 'Información', en: 'Info' }), bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-600',
      badgeBg: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20', iconBg: 'bg-emerald-500/15', iconColor: 'text-emerald-600',
      ringColor: 'ring-emerald-500/20'
    },
  }
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)

  const filtered = ALERTS_DATA.filter(a => filter === 'all' || a.type === filter)

  const counts = {
    all: ALERTS_DATA.length,
    critical: ALERTS_DATA.filter(a => a.type === 'critical').length,
    warning: ALERTS_DATA.filter(a => a.type === 'warning').length,
    info: ALERTS_DATA.filter(a => a.type === 'info').length,
  }

  return (
    <div className="space-y-5 max-w-[1000px] mx-auto">
      {/* Header Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { key: 'all', label: t({ es: 'Todas las Alertas', en: 'All Alerts' }), color: 'from-slate-500 to-slate-600', count: counts.all },
          { key: 'critical', label: t({ es: 'Crítico', en: 'Critical' }), color: 'from-rose-500 to-rose-600', count: counts.critical },
          { key: 'warning', label: t({ es: 'Vigilar', en: 'Watch' }), color: 'from-amber-500 to-amber-600', count: counts.warning },
          { key: 'info', label: t({ es: 'Información', en: 'Info' }), color: 'from-emerald-500 to-emerald-600', count: counts.info },
        ].map(item => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key)}
            className={`relative glass-card glass-hover cursor-pointer p-4 text-left
              ${filter === item.key ? 'border-violeta/40 ring-2 ring-violeta/40' : ''}`}
          >
            <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-3xl ${item.key === 'all' ? 'bg-lv-gradient' : `bg-gradient-to-r ${item.color}`}`} />
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-1">{item.label}</p>
            <p className="text-2xl font-display font-bold text-slate-800 mt-0.5">{item.count}</p>
          </button>
        ))}
      </div>

      {/* Alert List */}
      <div className="space-y-3">
        {filtered.map(alert => {
          const config = TYPE_CONFIG[alert.type]
          const Icon = alert.icon
          const isExpanded = expandedId === alert.id

          return (
            <div
              key={alert.id}
              className={`glass-card glass-hover overflow-hidden ${config.border}`}
            >
              <div
                className="flex items-center gap-4 p-4 cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : alert.id)}
              >
                <div className={`w-10 h-10 rounded-xl ${config.iconBg} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-5 h-5 ${config.iconColor}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[13px] font-semibold text-slate-800 truncate">{alert.title}</h3>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${config.badgeBg}`}>
                      {config.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{alert.time} · {alert.assignee}</p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button className="btn-primary px-3 py-1.5 text-[11px]">{t({ es: 'Resolver', en: 'Resolve' })}</button>
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </div>
              </div>

              {isExpanded && (
                <div className={`px-4 pb-4 pt-0 border-t ${config.border}`}>
                  <div className="pt-3">
                    <p className="text-[12px] text-slate-600 leading-relaxed">{alert.desc}</p>

                    {alert.resident && (
                      <div className="flex items-center gap-4 mt-3 text-[11px] text-slate-500">
                        {alert.resident && <span>{t({ es: 'Residente:', en: 'Resident:' })} <strong className="text-slate-700">{alert.resident}</strong></span>}
                        {alert.room && <span>{t({ es: 'Habitación:', en: 'Room:' })} <strong className="text-slate-700">{alert.room}</strong></span>}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 mt-3">
                      {alert.actions.map(action => (
                        <button
                          key={action}
                          className={`px-3 py-1.5 rounded-xl border text-[11px] font-medium transition-all
                            ${config.bg} ${config.border} ${config.text} hover:shadow-sm`}
                        >
                          {action}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
