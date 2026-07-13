import { BookOpen, CheckCircle2, Clock, Users, ArrowRight, Sparkles } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

export default function Programs() {
  const { t } = useLanguage()

  const PROGRAMS = [
    {
      id: 1, name: t({ es: 'Programa de Estimulación Cognitiva', en: 'Cognitive Stimulation Program' }),
      desc: t({ es: 'Ejercicios cognitivos estructurados, talleres de memoria y actividades de participación social para residentes con deterioro cognitivo leve.', en: 'Structured cognitive exercises, memory workshops, and social engagement activities for mild cognitive decline residents.' }),
      enrolled: 8, total: 12, phase: 3, totalPhases: 4,
      phases: [t({ es: 'Evaluación', en: 'Assessment' }), t({ es: 'Fundación', en: 'Foundation' }), t({ es: 'Intensivo', en: 'Intensive' }), t({ es: 'Mantenimiento', en: 'Maintenance' })],
      status: 'active', color: 'from-[#8B3FD9] to-[#6E2CA5]',
      nextMilestone: t({ es: 'Transición a fase 4 — 15 de abril', en: 'Phase 4 transition — April 15' }),
      specialist: 'Dr. R. Vargas',
    },
    {
      id: 2, name: t({ es: 'Protocolo de Prevención de Caídas', en: 'Fall Prevention Protocol' }),
      desc: t({ es: 'Entrenamiento de equilibrio, auditorías de seguridad ambiental y sesiones de fisioterapia dirigidas a residentes con alto riesgo de caídas.', en: 'Balance training, environmental safety audits, and physiotherapy sessions targeting high-risk fall residents.' }),
      enrolled: 14, total: 24, phase: 2, totalPhases: 3,
      phases: [t({ es: 'Evaluación de Riesgo', en: 'Risk Assessment' }), t({ es: 'Entrenamiento Activo', en: 'Active Training' }), t({ es: 'Monitoreo', en: 'Monitoring' })],
      status: 'active', color: 'from-[#2FD4C6] to-[#0E8C7E]',
      nextMilestone: t({ es: 'Evaluación mensual — 8 de abril', en: 'Monthly evaluation — April 8' }),
      specialist: 'Lic. P. Torres',
    },
    {
      id: 3, name: t({ es: 'Plan de Recuperación Nutricional', en: 'Nutritional Recovery Plan' }),
      desc: t({ es: 'Planes dietéticos personalizados enfocados en ingesta de proteínas, suplementación de micronutrientes y seguimiento de adherencia alimentaria.', en: 'Personalized dietary plans focusing on protein intake, micro-nutrient supplementation, and meal adherence tracking.' }),
      enrolled: 6, total: 6, phase: 1, totalPhases: 4,
      phases: [t({ es: 'Línea Base', en: 'Baseline' }), t({ es: 'Ajuste Dietético', en: 'Dietary Adjustment' }), t({ es: 'Suplementación', en: 'Supplementation' }), t({ es: 'Sostenimiento', en: 'Sustainment' })],
      status: 'active', color: 'from-[#5B8DE5] to-[#3F72CC]',
      nextMilestone: t({ es: 'Revisión de adherencia semana 2 — 5 de abril', en: 'Week 2 adherence review — April 5' }),
      specialist: 'Lic. L. Castillo',
    },
    {
      id: 4, name: t({ es: 'Intervención de Depresión (GDS)', en: 'Depression Intervention (GDS)' }),
      desc: t({ es: 'Psicoterapia individual y grupal, programación de actividades y manejo de medicamentos para residentes con GDS ≥ 8.', en: 'Individual and group psychotherapy, activity scheduling, and medication management for residents with GDS ≥ 8.' }),
      enrolled: 5, total: 5, phase: 2, totalPhases: 3,
      phases: [t({ es: 'Detección', en: 'Screening' }), t({ es: 'Intervención', en: 'Intervention' }), t({ es: 'Seguimiento', en: 'Follow-up' })],
      status: 'active', color: 'from-[#6E2CA5] to-[#8B3FD9]',
      nextMilestone: t({ es: 'Sesión grupal — 3 de abril', en: 'Group session — April 3' }),
      specialist: 'Dr. R. Vargas',
    },
    {
      id: 5, name: t({ es: 'Programa de Manejo de Diabetes', en: 'Diabetes Management Program' }),
      desc: t({ es: 'Monitoreo integral de glucosa, titulación de medicamentos y modificación de estilo de vida para residentes con DM2.', en: 'Comprehensive glucose monitoring, medication titration, and lifestyle modification for T2DM residents.' }),
      enrolled: 4, total: 4, phase: 4, totalPhases: 4,
      phases: [t({ es: 'Línea Base', en: 'Baseline' }), t({ es: 'Titulación', en: 'Titration' }), t({ es: 'Estabilización', en: 'Stabilization' }), t({ es: 'Mantenimiento', en: 'Maintenance' })],
      status: 'completed', color: 'from-[#5B8DE5] to-[#2FD4C6]',
      nextMilestone: t({ es: 'Programa completado — revisión pendiente', en: 'Program completed — review due' }),
      specialist: 'Dr. A. Fuentes',
    },
  ]
  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: t({ es: 'Programas Activos', en: 'Active Programs' }), value: '4', icon: BookOpen, color: 'from-[#8B3FD9] to-[#6E2CA5]' },
          { label: t({ es: 'Residentes Inscritos', en: 'Enrolled Residents' }), value: '33', icon: Users, color: 'from-[#2FD4C6] to-[#0E8C7E]' },
          { label: t({ es: 'En Curso', en: 'On Track' }), value: '87%', icon: CheckCircle2, color: 'from-[#5B8DE5] to-[#3F72CC]' },
          { label: t({ es: 'Próxima Revisión', en: 'Next Review' }), value: 'Apr 5', icon: Clock, color: 'from-[#6E2CA5] to-[#8B3FD9]' },
        ].map(stat => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="relative glass-card p-5 overflow-hidden">
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.color}`} />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl font-bold font-display text-slate-800 mt-1">{stat.value}</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-white/40 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-slate-400" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Programs List */}
      <div className="space-y-4">
        {PROGRAMS.map(program => {
          const progressPct = Math.round((program.phase / program.totalPhases) * 100)
          const isCompleted = program.status === 'completed'

          return (
            <div key={program.id} className="glass-card glass-hover p-6">
              <div className="flex items-start gap-5">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${program.color} flex items-center justify-center text-white shadow-lg flex-shrink-0`}>
                  <BookOpen className="w-6 h-6" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="text-[15px] font-bold text-slate-800">{program.name}</h3>
                    {isCompleted ? (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-green-500/10 text-green-700 border border-green-500/20">{t({ es: 'Completado', en: 'Completed' })}</span>
                    ) : (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-violeta/10 text-violeta-txt border border-violeta/20">{t({ es: 'Activo', en: 'Active' })}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-500 leading-relaxed mb-4">{program.desc}</p>

                  {/* Phase Progress */}
                  <div className="flex gap-0 rounded-xl overflow-hidden mb-3">
                    {program.phases.map((phase, i) => {
                      const isCurrent = i + 1 === program.phase
                      const isDone = i + 1 < program.phase
                      const isComplete = i + 1 <= program.phase && isCompleted

                      return (
                        <div
                          key={phase}
                          className={`flex-1 py-2.5 px-3 text-center text-[10px] font-semibold border-r border-white/50 last:border-r-0 transition-all
                            ${isDone || isComplete
                              ? 'bg-violeta/15 text-violeta-txt'
                              : isCurrent
                                ? 'bg-violeta text-white'
                                : 'bg-black/[0.06] text-slate-500'
                            }`}
                        >
                          {phase}
                        </div>
                      )
                    })}
                  </div>

                  {/* Stats row */}
                  <div className="flex items-center gap-6 text-[11px]">
                    <span className="text-slate-500">
                      <strong className="text-slate-700">{program.enrolled}</strong>/{program.total} {t({ es: 'inscritos', en: 'enrolled' })}
                    </span>
                    <span className="text-slate-500">
                      {t({ es: 'Especialista', en: 'Specialist' })}: <strong className="text-slate-700">{program.specialist}</strong>
                    </span>
                    <span className="text-slate-500">
                      {t({ es: 'Progreso', en: 'Progress' })}: <strong className="text-slate-700">{progressPct}%</strong>
                    </span>
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {program.nextMilestone}
                    </span>
                  </div>
                </div>

                <button className="glass-btn px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-violeta-txt transition-all flex items-center gap-1 flex-shrink-0">{t({ es: 'Ver Detalles', en: 'View Details' })}<ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* AI Suggestion */}
      <div className="glass-dark rounded-3xl p-6 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
        <div className="relative flex items-start gap-4">
          <Sparkles className="w-5 h-5 text-brand-accent-light flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-accent-light mb-1">{t({ es: 'Recomendación de IA', en: 'AI Recommendation' })}</p>
            <p className="text-[13px] text-white/85 leading-relaxed">
              {t({ es: 'Con base en los datos actuales, ', en: 'Based on current data, ' })}<strong className="text-white">{t({ es: '3 residentes adicionales', en: '3 additional residents' })}</strong>{t({ es: ' (Teresa F., Josefina R., Manuel H.) se beneficiarían de inscribirse en el Programa de Estimulación Cognitiva. Sus subpuntuaciones cognitivas de WHOQOL han disminuido 8-12% durante el último ciclo, coincidiendo con los criterios de inclusión del programa.', en: ' (Teresa F., Josefina R., Manuel H.) would benefit from enrollment in the Cognitive Stimulation Program. Their WHOQOL cognitive sub-scores have declined 8-12% over the last cycle, matching the program\'s inclusion criteria.' })}
            </p>
            <button className="mt-3 px-4 py-2 rounded-xl border border-white/20 bg-white/[0.07] text-[11px] font-semibold text-white/80 hover:bg-white/[0.15] transition-all">{t({ es: 'Revisar candidatos →', en: 'Review candidates →' })}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
