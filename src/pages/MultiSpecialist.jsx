import { Sparkles, Brain, Stethoscope, Pill, Apple, Dumbbell } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

export default function MultiSpecialist() {
  const { t } = useLanguage()

  const SPECIALISTS = [
    { name: 'Dr. M. García', role: t({ es: 'Gerontólogo', en: 'Gerontologist' }), initials: 'DG', gradient: 'from-[#8B3FD9] to-[#6E2CA5]', patients: 6, compliance: 94, nextAction: t({ es: 'Revisión de ciclo — Elena M. (prep. S16)', en: 'Cycle review — Elena M. (S16 prep)' }), icon: Stethoscope },
    { name: 'Dr. R. Vargas', role: t({ es: 'Psicólogo', en: 'Psychologist' }), initials: 'RV', gradient: 'from-[#5B8DE5] to-[#3F72CC]', patients: 5, compliance: 88, nextAction: t({ es: 'Seguimiento GDS — Rosa J.', en: 'GDS follow-up — Rosa J.' }), icon: Brain },
    { name: 'Lic. L. Castillo', role: t({ es: 'Nutriólogo', en: 'Nutritionist' }), initials: 'LC', gradient: 'from-[#2FD4C6] to-[#0E8C7E]', patients: 8, compliance: 82, nextAction: t({ es: 'Rediseño de menú — Elena M.', en: 'Menu redesign — Elena M.' }), icon: Apple },
    { name: 'Lic. P. Torres', role: t({ es: 'Fisioterapeuta', en: 'Physiotherapist' }), initials: 'PT', gradient: 'from-[#6E2CA5] to-[#8B3FD9]', patients: 8, compliance: 76, nextAction: t({ es: 'Sesión TUG — Elena M. (¡vencida!)', en: 'TUG session — Elena M. (overdue!)' }), icon: Dumbbell },
    { name: 'Dr. A. Fuentes', role: t({ es: 'Medicina Familiar', en: 'Family Medicine' }), initials: 'AF', gradient: 'from-[#5B8DE5] to-[#8B3FD9]', patients: 12, compliance: 91, nextAction: t({ es: 'Revisión de Metformina — Elena M.', en: 'Metformin review — Elena M.' }), icon: Pill },
  ]

  const AI_RECOMMENDATIONS = [
    {
      title: t({ es: 'Intervención multi-especialista necesaria', en: 'Cross-specialist intervention needed' }),
      desc: t({ es: 'Elena Morales muestra un declive correlacionado en GDS + adherencia dietética + movilidad funcional. Se recomienda una sesión conjunta: Psicología + Nutrición + Fisioterapia en un plazo de 48 horas.', en: 'Elena Morales shows correlated decline in GDS + dietary adherence + functional mobility. Recommend joint session: Psychology + Nutrition + Physiotherapy within 48 hours.' }),
      priority: 'high',
      specialists: ['RV', 'LC', 'PT'],
    },
    {
      title: t({ es: 'Oportunidad de terapia grupal detectada', en: 'Group therapy opportunity detected' }),
      desc: t({ es: 'Rosa Jiménez, Teresa Flores y Josefina Ruiz comparten un declive similar en el dominio social de WHOQOL. Una intervención grupal podría optimizar la capacidad del Dr. Vargas.', en: 'Rosa Jiménez, Teresa Flores, and Josefina Ruiz share similar WHOQOL social domain decline. Group intervention could optimize Dr. Vargas capacity.' }),
      priority: 'medium',
      specialists: ['RV'],
    },
    {
      title: t({ es: 'Brecha de adherencia a protocolo — Fisioterapia', en: 'Protocol adherence gap — Physiotherapy' }),
      desc: t({ es: 'Tasa actual de finalización de evaluaciones TUG: 76%. 3 evaluaciones vencidas (>7 días). Se sugiere redistribuir 2 pacientes a la agenda de visitas del Dr. Reyes.', en: 'Current TUG assessment completion rate: 76%. 3 assessments overdue (>7 days). Suggest redistributing 2 patients to Dr. Reyes visit schedule.' }),
      priority: 'medium',
      specialists: ['PT'],
    },
    {
      title: t({ es: 'Alerta de interacción medicamentosa', en: 'Medication interaction alert' }),
      desc: t({ es: 'Elena Morales: se detectó una posible interacción entre Metformina y un nuevo suplemento. El Dr. Fuentes debe revisar antes del próximo ajuste de dosis.', en: 'Elena Morales: Metformin + new supplement interaction potential detected. Dr. Fuentes should review before next dose adjustment.' }),
      priority: 'high',
      specialists: ['AF'],
    },
  ]

  const PRIORITY_CONFIG = {
    high: { label: t({ es: 'Alta Prioridad', en: 'High Priority' }), bg: 'bg-rose-500/10', text: 'text-rose-600', border: 'border-rose-500/20', dot: 'bg-rose-500' },
    medium: { label: t({ es: 'Media', en: 'Medium' }), bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-500/20', dot: 'bg-amber-500' },
    low: { label: t({ es: 'Baja', en: 'Low' }), bg: 'bg-green-500/10', text: 'text-green-600', border: 'border-green-500/20', dot: 'bg-green-500' },
  }
  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Specialist Grid */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-1">{t({ es: 'Especialistas Activos', en: 'Active Specialists' })}</h2>
        <p className="text-[12px] text-slate-500 mb-4">{t({ es: 'Desempeño y coordinación del equipo interdisciplinario', en: 'Interdisciplinary team performance and coordination' })}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SPECIALISTS.map(spec => {
            const Icon = spec.icon
            return (
              <div key={spec.name} className="glass-card glass-hover p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${spec.gradient} flex items-center justify-center text-[14px] font-bold text-white shadow-md`}>
                    {spec.initials}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-[13px] font-semibold text-slate-800">{spec.name}</h3>
                    <p className="text-[11px] text-slate-500">{spec.role}</p>
                  </div>
                  <Icon className="w-5 h-5 text-slate-300" />
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="glass-panel p-3 text-center">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{t({ es: 'Pacientes', en: 'Patients' })}</p>
                    <p className="text-xl font-display font-bold text-slate-800 mt-0.5">{spec.patients}</p>
                  </div>
                  <div className="glass-panel p-3 text-center">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{t({ es: 'Cumplimiento', en: 'Compliance' })}</p>
                    <p className={`text-xl font-display font-bold mt-0.5 ${spec.compliance >= 90 ? 'text-green-600' : spec.compliance >= 80 ? 'text-amber-600' : 'text-rose-600'}`}>
                      {spec.compliance}%
                    </p>
                  </div>
                </div>

                <div className="border-t hairline pt-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">{t({ es: 'Siguiente Acción', en: 'Next Action' })}</p>
                  <p className="text-[12px] text-slate-600">{spec.nextAction}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* AI Recommendations */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-violeta" />
          <h2 className="text-lg font-bold text-slate-800">{t({ es: 'Recomendaciones de Coordinación IA', en: 'AI Coordination Recommendations' })}</h2>
        </div>

        <div className="space-y-3">
          {AI_RECOMMENDATIONS.map((rec, i) => {
            const priority = PRIORITY_CONFIG[rec.priority]
            return (
              <div key={i} className={`glass-card glass-hover p-5 ${priority.border}`}>
                <div className="flex items-start gap-4">
                  <div className={`w-2 h-2 rounded-full mt-1.5 ${priority.dot} flex-shrink-0`} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-[13px] font-semibold text-slate-800">{rec.title}</h3>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${priority.bg} ${priority.text} ${priority.border}`}>
                        {priority.label}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-500 leading-relaxed">{rec.desc}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-[10px] text-slate-500 mr-1">{t({ es: 'Involucra:', en: 'Involves:' })}</span>
                      {rec.specialists.map(s => {
                        const spec = SPECIALISTS.find(sp => sp.initials === s)
                        return spec ? (
                          <div key={s} className={`w-7 h-7 rounded-full bg-gradient-to-br ${spec.gradient} flex items-center justify-center text-[9px] font-bold text-white`}>
                            {s}
                          </div>
                        ) : null
                      })}
                      <button className="ml-auto text-[11px] font-semibold text-violeta-txt hover:text-magenta px-3 py-1 rounded-xl hover:bg-violeta/10 transition-colors">{t({ es: 'Tomar Acción →', en: 'Take Action →' })}</button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
