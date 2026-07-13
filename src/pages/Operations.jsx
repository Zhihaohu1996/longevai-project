import { useState } from 'react'
import { Plus, Clock, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft, MoreHorizontal } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

const PRIORITY_STYLES = {
  critical: 'border-l-rose-500 bg-rose-500/10',
  watch: 'border-l-amber-500 bg-amber-500/10',
  scheduled: 'border-l-indigo-500 bg-indigo-500/5',
  logistics: 'border-l-sky-500 bg-sky-500/5',
  done: 'border-l-green-500 bg-green-500/10',
}

export default function Operations() {
  const { t } = useLanguage()

  const INITIAL_TASKS = {
    pending: [
      { id: 1, title: t({ es: 'Evaluación TUG — Jorge H.', en: 'TUG Assessment — Jorge H.' }), meta: t({ es: '9 días de retraso · Fisioterapia', en: '9 days overdue · Physiotherapy' }), assignee: 'PT', priority: 'critical', gradient: 'from-[#6E2CA5] to-[#8B3FD9]' },
      { id: 2, title: t({ es: 'Rediseño de menú — Elena M.', en: 'Menu redesign — Elena M.' }), meta: t({ es: 'Protocolo de proteína vegetal · Nutrición', en: 'Plant protein protocol · Nutrition' }), assignee: 'LC', priority: 'watch', gradient: 'from-[#2FD4C6] to-[#0E8C7E]' },
      { id: 3, title: t({ es: 'Seguimiento GDS — Rosa J.', en: 'GDS Follow-up — Rosa J.' }), meta: t({ es: 'Evaluación semanal · Psicología', en: 'Weekly assessment · Psychology' }), assignee: 'RV', priority: 'scheduled', gradient: 'from-[#5B8DE5] to-[#3F72CC]' },
      { id: 4, title: t({ es: 'Respuesta a alerta de glucosa', en: 'Glucose alert response' }), meta: t({ es: 'Elena M. 142mg/dL · Medicina', en: 'Elena M. 142mg/dL · Medicine' }), assignee: 'AF', priority: 'critical', gradient: 'from-[#5B8DE5] to-[#8B3FD9]' },
    ],
    inprogress: [
      { id: 5, title: t({ es: 'Sesión psicológica individual', en: 'Individual psych session' }), meta: t({ es: 'Elena M. · Hab. 12 · 45min', en: 'Elena M. · Room 12 · 45min' }), assignee: 'RV', priority: 'scheduled', gradient: 'from-[#5B8DE5] to-[#3F72CC]' },
      { id: 6, title: t({ es: 'Preparación de ronda de medicamentos', en: 'Medication round prep' }), meta: t({ es: 'Ronda de 1 PM · 24 residentes', en: '1 PM round · 24 residents' }), assignee: 'AM', priority: 'scheduled', gradient: 'from-[#8B3FD9] to-[#6E2CA5]' },
      { id: 7, title: t({ es: 'Pedido de suministros de cocina', en: 'Kitchen supply order' }), meta: t({ es: 'Reabastecimiento semanal · Artículos urgentes', en: 'Weekly restock · Urgent items' }), assignee: 'JR', priority: 'logistics', gradient: 'from-[#2FD4C6] to-[#5B8DE5]' },
    ],
    completed: [
      { id: 8, title: t({ es: 'Signos vitales matutinos', en: 'Morning vital signs' }), meta: t({ es: 'Los 24 residentes revisados', en: 'All 24 residents checked' }), assignee: 'AM', priority: 'done', gradient: 'from-[#8B3FD9] to-[#6E2CA5]' },
      { id: 9, title: t({ es: 'Validación del plan de comidas', en: 'Meal plan validation' }), meta: t({ es: '3 dietas especiales aprobadas', en: '3 special diets approved' }), assignee: 'LC', priority: 'done', gradient: 'from-[#2FD4C6] to-[#0E8C7E]' },
      { id: 10, title: t({ es: 'Briefing interdisciplinario', en: 'Interdisciplinary briefing' }), meta: t({ es: 'Alineación de semana 16 completa', en: 'Week 16 alignment complete' }), assignee: 'DG', priority: 'done', gradient: 'from-[#8B3FD9] to-[#6E2CA5]' },
    ],
  }

  const COLUMN_CONFIG = {
    pending: { label: t({ es: 'Pendiente', en: 'Pending' }), icon: Clock, color: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', headerBg: 'bg-amber-500/10 border-b-amber-400' },
    inprogress: { label: t({ es: 'En Progreso', en: 'In Progress' }), icon: AlertCircle, color: 'bg-indigo-500/10 text-indigo-700 border border-indigo-500/20', headerBg: 'bg-indigo-500/10 border-b-indigo-400' },
    completed: { label: t({ es: 'Completado', en: 'Completed' }), icon: CheckCircle2, color: 'bg-green-500/10 text-green-700 border border-green-500/20', headerBg: 'bg-green-500/10 border-b-green-400' },
  }
  const [tasks, setTasks] = useState(INITIAL_TASKS)
  const [showModal, setShowModal] = useState(false)

  const moveTask = (taskId, from, to) => {
    setTasks(prev => {
      const task = prev[from].find(t => t.id === taskId)
      if (!task) return prev
      return {
        ...prev,
        [from]: prev[from].filter(t => t.id !== taskId),
        [to]: [...prev[to], { ...task, priority: to === 'completed' ? 'done' : task.priority }],
      }
    })
  }

  const totalTasks = Object.values(tasks).flat().length
  const completedCount = tasks.completed.length
  const completionPct = Math.round((completedCount / totalTasks) * 100)

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Summary Bar */}
      <div className="glass-dark rounded-3xl p-5 flex flex-wrap items-center gap-x-8 gap-y-4 text-white">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-display font-bold">{totalTasks}</span>
          <span className="text-[12px] text-white/60">{t({ es: 'Tareas Totales', en: 'Total Tasks' })}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-display font-bold text-amber-400">{tasks.pending.length}</span>
          <span className="text-[12px] text-white/60">{t({ es: 'Pendiente', en: 'Pending' })}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-display font-bold text-brand-accent-light">{tasks.inprogress.length}</span>
          <span className="text-[12px] text-white/60">{t({ es: 'En Progreso', en: 'In Progress' })}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-display font-bold text-green-400">{completedCount}</span>
          <span className="text-[12px] text-white/60">{t({ es: 'Completado', en: 'Completed' })}</span>
        </div>
        <div className="flex-1 min-w-[180px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-white/50">{t({ es: 'Completado', en: 'Completion' })}</span>
            <span className="text-[11px] font-display font-bold text-white/80">{completionPct}%</span>
          </div>
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-lv-gradient rounded-full transition-all duration-500" style={{ width: `${completionPct}%` }} />
          </div>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center gap-2 px-4 py-2.5 text-[12px]"
        >
          <Plus className="w-4 h-4" />{t({ es: 'Agregar Tarea', en: 'Add Task' })}</button>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {(['pending', 'inprogress', 'completed']).map(colKey => {
          const col = COLUMN_CONFIG[colKey]
          const Icon = col.icon
          const colTasks = tasks[colKey]

          return (
            <div key={colKey} className="glass-card overflow-hidden min-h-[400px] flex flex-col">
              {/* Column Header */}
              <div className={`flex items-center justify-between px-4 py-3 border-b-2 ${col.headerBg}`}>
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-slate-600" />
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-slate-700">{col.label}</h3>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${col.color}`}>
                  {colTasks.length}
                </span>
              </div>

              {/* Tasks */}
              <div className="p-3 space-y-2.5 flex-1 overflow-y-auto">
                {colTasks.map(task => (
                  <div
                    key={task.id}
                    className={`glass-panel p-4 border-l-4 transition-all group ${PRIORITY_STYLES[task.priority]}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[12px] font-semibold text-slate-700 leading-snug">{task.title}</h4>
                      <button className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5">
                        <MoreHorizontal className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{task.meta}</p>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${task.gradient} flex items-center justify-center text-[8px] font-bold text-white`}>
                          {task.assignee}
                        </div>
                        <span className="text-[10px] text-slate-500">{task.assignee}</span>
                      </div>

                      {/* Move buttons */}
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {colKey !== 'pending' && (
                          <button
                            onClick={() => moveTask(task.id, colKey, colKey === 'completed' ? 'inprogress' : 'pending')}
                            className="p-1.5 glass-btn rounded-full text-slate-400 hover:text-amber-600 transition-colors"
                            title={t({ es: 'Mover atrás', en: 'Move back' })}
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        )}
                        {colKey !== 'completed' && (
                          <button
                            onClick={() => moveTask(task.id, colKey, colKey === 'pending' ? 'inprogress' : 'completed')}
                            className="p-1.5 glass-btn rounded-full text-slate-400 hover:text-green-600 transition-colors"
                            title={t({ es: 'Mover adelante', en: 'Move forward' })}
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {colTasks.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-brand-muted">
                    <CheckCircle2 className="w-10 h-10 mb-2" />
                    <p className="text-[12px]">{t({ es: 'Sin tareas aquí', en: 'No tasks here' })}</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-brand-dark/30 backdrop-blur-sm z-[300] flex items-center justify-center" onClick={() => setShowModal(false)}>
          <div className="glass-modal p-6 w-[440px] max-w-[90vw]" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }} onClick={e => e.stopPropagation()}>
            <h3 className="text-[16px] font-bold text-slate-800 mb-5">{t({ es: 'Nueva Tarea', en: 'New Task' })}</h3>

            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-1">{t({ es: 'Título', en: 'Title' })}</label>
            <input className="w-full glass-input px-3 py-2.5 text-[13px] text-slate-700 outline-none mb-3" placeholder={t({ es: 'Título de tarea...', en: 'Task title...' })} />

            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-1 mt-3">{t({ es: 'Descripción', en: 'Description' })}</label>
            <textarea className="w-full glass-input px-3 py-2.5 text-[13px] text-slate-700 outline-none resize-vertical min-h-[60px] mb-3" placeholder={t({ es: 'Detalles...', en: 'Details...' })} />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-1">{t({ es: 'Prioridad', en: 'Priority' })}</label>
                <select className="w-full glass-input px-3 py-2.5 text-[13px] text-slate-700 outline-none">
                  <option>{t({ es: 'Crítico', en: 'Critical' })}</option>
                  <option>{t({ es: 'Vigilancia', en: 'Watch' })}</option>
                  <option>{t({ es: 'Programado', en: 'Scheduled' })}</option>
                  <option>{t({ es: 'Logística', en: 'Logistics' })}</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-1">{t({ es: 'Asignado a', en: 'Assignee' })}</label>
                <select className="w-full glass-input px-3 py-2.5 text-[13px] text-slate-700 outline-none">
                  <option>Dr. M. García</option>
                  <option>Dr. R. Vargas</option>
                  <option>Lic. L. Castillo</option>
                  <option>Lic. P. Torres</option>
                  <option>Enf. A. Méndez</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowModal(false)} className="glass-btn px-4 py-2.5 text-[12px] font-semibold text-slate-500">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
              <button onClick={() => setShowModal(false)} className="btn-primary px-5 py-2.5 text-[12px]">{t({ es: 'Crear Tarea', en: 'Create Task' })}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
