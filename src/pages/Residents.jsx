import { useState } from 'react'
import { Search, ChevronRight, MapPin, Calendar, Heart, AlertTriangle } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

const RESIDENTS = [
  { id: 1, name: 'Elena Morales', room: 12, age: 78, risk: 'critical', barthel: 65, gds: 10, whoqol: 58, adherence: 62, photo: 'EM', gradient: 'from-[#8B3FD9] to-[#6E2CA5]', conditions: [{ es: 'Diabetes T2', en: 'Type 2 Diabetes' }, { es: 'Depresión', en: 'Depression' }, { es: 'Hipertensión', en: 'Hypertension' }], lastVisit: { es: 'hace 2 horas', en: '2 hours ago' } },
  { id: 2, name: 'Jorge Hernández', room: 5, age: 82, risk: 'monitor', barthel: 70, gds: 7, whoqol: 65, adherence: 75, photo: 'JH', gradient: 'from-[#2FD4C6] to-[#0E8C7E]', conditions: [{ es: 'Artritis', en: 'Arthritis' }, { es: 'EPOC', en: 'EPOC' }], lastVisit: { es: 'hace 1 día', en: '1 day ago' } },
  { id: 3, name: 'Rosa Jiménez', room: 8, age: 75, risk: 'monitor', barthel: 80, gds: 9, whoqol: 52, adherence: 85, photo: 'RJ', gradient: 'from-[#6E2CA5] to-[#8B3FD9]', conditions: [{ es: 'Deterioro cognitivo leve', en: 'Mild cognitive impairment' }, { es: 'Ansiedad', en: 'Anxiety' }], lastVisit: { es: 'hace 3 horas', en: '3 hours ago' } },
  { id: 4, name: 'Carlos Medina', room: 3, age: 81, risk: 'stable', barthel: 85, gds: 4, whoqol: 72, adherence: 90, photo: 'CM', gradient: 'from-[#5B8DE5] to-[#3F72CC]', conditions: [{ es: 'Hipertensión controlada', en: 'Controlled hypertension' }], lastVisit: { es: 'hace 5 horas', en: '5 hours ago' } },
  { id: 5, name: 'Martha López', room: 15, age: 77, risk: 'stable', barthel: 88, gds: 3, whoqol: 78, adherence: 92, photo: 'ML', gradient: 'from-[#2FD4C6] to-[#5B8DE5]', conditions: [{ es: 'Osteoporosis', en: 'Osteoporosis' }], lastVisit: { es: 'hace 1 día', en: '1 day ago' } },
  { id: 6, name: 'Dolores Aguilar', room: 10, age: 84, risk: 'critical', barthel: 55, gds: 12, whoqol: 45, adherence: 58, photo: 'DA', gradient: 'from-[#8B3FD9] to-[#5B8DE5]', conditions: [{ es: 'Parkinson', en: 'Parkinson' }, { es: 'Depresión severa', en: 'Severe depression' }], lastVisit: { es: 'hace 4 horas', en: '4 hours ago' } },
  { id: 7, name: 'Héctor Navarro', room: 7, age: 79, risk: 'stable', barthel: 90, gds: 3, whoqol: 74, adherence: 88, photo: 'HN', gradient: 'from-[#0E8C7E] to-[#2FD4C6]', conditions: [{ es: 'Diabetes T2 controlada', en: 'Controlled Type 2 Diabetes' }], lastVisit: { es: 'hace 6 horas', en: '6 hours ago' } },
  { id: 8, name: 'Enrique Salazar', room: 20, age: 85, risk: 'critical', barthel: 50, gds: 11, whoqol: 48, adherence: 55, photo: 'ES', gradient: 'from-[#5B8DE5] to-[#8B3FD9]', conditions: [{ es: 'Demencia temprana', en: 'Early dementia' }, { es: 'Riesgo de caídas', en: 'Fall risk' }], lastVisit: { es: 'hace 2 horas', en: '2 hours ago' } },
]

const FILTER_LABELS = {
  all: { es: 'Todos', en: 'All' },
  critical: { es: 'Crítico', en: 'Critical' },
  monitor: { es: 'Monitoreo', en: 'Monitor' },
  stable: { es: 'Estable', en: 'Stable' },
}

function ScoreBar({ label, value, max, color }) {
  const pct = (value / max) * 100
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-baseline">
        <span className="text-[11px] text-slate-500">{label}</span>
        <span className="text-[12px] font-bold text-slate-700">{value}<span className="text-slate-500 font-normal">/{max}</span></span>
      </div>
      <div className="w-full h-1.5 bg-black/[0.06] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function Residents() {
  const { t } = useLanguage()

  const RISK_CONFIG = {
    critical: { label: t({ es: 'Crítico', en: 'Critical' }), bg: 'bg-rose-500/10', text: 'text-rose-600', border: 'border-rose-500/20', dot: 'bg-rose-500' },
    monitor: { label: t({ es: 'Monitoreo', en: 'Monitor' }), bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-500/20', dot: 'bg-amber-500' },
    stable: { label: t({ es: 'Estable', en: 'Stable' }), bg: 'bg-green-500/10', text: 'text-green-600', border: 'border-green-500/20', dot: 'bg-green-500' },
  }
  const [selected, setSelected] = useState(RESIDENTS[0])
  const [searchTerm, setSearchTerm] = useState('')
  const [riskFilter, setRiskFilter] = useState('all')

  const filtered = RESIDENTS.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRisk = riskFilter === 'all' || r.risk === riskFilter
    return matchesSearch && matchesRisk
  })

  const risk = RISK_CONFIG[selected.risk]

  return (
    <div className="flex flex-col lg:flex-row gap-6 max-w-[1400px] mx-auto lg:h-[calc(100vh-130px)]">
      {/* Resident List */}
      <div className="w-full lg:w-[340px] max-lg:max-h-80 flex-shrink-0 glass-card flex flex-col overflow-hidden">
        <div className="p-4 border-b hairline space-y-3">
          <div className="flex items-center gap-2 px-3 py-2 glass-input">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={t({ es: 'Buscar residentes...', en: 'Search residents...' })}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-[12px] text-slate-700 outline-none flex-1 placeholder:text-slate-400"
            />
          </div>
          <div className="flex gap-1.5">
            {['all', 'critical', 'monitor', 'stable'].map(f => (
              <button
                key={f}
                onClick={() => setRiskFilter(f)}
                className={`flex-1 py-1.5 text-[10px] font-semibold transition-all ${
                  riskFilter === f
                    ? 'btn-primary'
                    : 'glass-btn text-slate-500'
                }`}
              >
                {t(FILTER_LABELS[f])}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.map(r => {
            const riskConf = RISK_CONFIG[r.risk]
            return (
              <button
                key={r.id}
                onClick={() => setSelected(r)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                  selected.id === r.id
                    ? 'bg-violeta/10 border border-violeta/20'
                    : 'hover:bg-white/60 border border-transparent'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${r.gradient} flex items-center justify-center text-[12px] font-bold text-white flex-shrink-0`}>
                  {r.photo}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-slate-700 truncate">{r.name}</p>
                  <p className="text-[10px] text-slate-500">{t({ es: 'Hab.', en: 'Rm.' })} {r.room} · {r.age} {t({ es: 'años', en: 'yrs' })}</p>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${riskConf.bg} ${riskConf.text} ${riskConf.border}`}>
                    {riskConf.label}
                  </span>
                  <ChevronRight className="w-3 h-3 text-slate-300" />
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Resident Detail */}
      <div className="flex-1 space-y-5 overflow-y-auto">
        {/* Profile Header */}
        <div className="glass-card p-6">
          <div className="flex items-start gap-5">
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${selected.gradient} flex items-center justify-center text-2xl font-bold text-white shadow-lg`}>
              {selected.photo}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-xl font-bold text-slate-800">{selected.name}</h2>
                <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${risk.bg} ${risk.text} border ${risk.border}`}>
                  {risk.label}
                </span>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-slate-500">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {t({ es: 'Habitación', en: 'Room' })} {selected.room}</span>
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {selected.age} {t({ es: 'años', en: 'years' })}</span>
                <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> {t({ es: 'Última visita:', en: 'Last visit:' })} {t(selected.lastVisit)}</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {selected.conditions.map((c, i) => (
                  <span key={i} className="text-[10px] font-medium px-2.5 py-1 glass-chip text-slate-600">
                    {t(c)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Clinical Scores */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-[13px] font-semibold text-slate-800">{t({ es: 'Puntuaciones Clínicas', en: 'Clinical Scores' })}</h3>
            <ScoreBar label={t({ es: 'Índice de Barthel (Funcional)', en: 'Barthel Index (Functional)' })} value={selected.barthel} max={100} color="bg-[#8B3FD9]" />
            <ScoreBar label={t({ es: 'GDS (Riesgo de depresión)', en: 'GDS (Depression Risk)' })} value={selected.gds} max={15} color="bg-amber-500" />
            <ScoreBar label={t({ es: 'WHOQOL (Calidad de vida)', en: 'WHOQOL (Quality of Life)' })} value={selected.whoqol} max={100} color="bg-[#2FD4C6]" />
            <ScoreBar label={t({ es: 'Adherencia alimentaria', en: 'Dietary Adherence' })} value={selected.adherence} max={100} color="bg-[#6E2CA5]" />
          </div>

          <div className="glass-card p-5">
            <h3 className="text-[13px] font-semibold text-slate-800 mb-4">{t({ es: 'Equipo de Cuidado', en: 'Care Team' })}</h3>
            <div className="space-y-3">
              {[
                { name: 'Dr. M. García', role: t({ es: 'Gerontólogo', en: 'Gerontologist' }), initials: 'DG', gradient: 'from-[#2FD4C6] to-[#0E8C7E]' },
                { name: 'Dr. R. Vargas', role: t({ es: 'Psicólogo', en: 'Psychologist' }), initials: 'RV', gradient: 'from-[#5B8DE5] to-[#3F72CC]' },
                { name: 'Lic. L. Castillo', role: t({ es: 'Nutriólogo', en: 'Nutritionist' }), initials: 'LC', gradient: 'from-[#8B3FD9] to-[#6E2CA5]' },
                { name: 'Lic. P. Torres', role: t({ es: 'Fisioterapeuta', en: 'Physiotherapist' }), initials: 'PT', gradient: 'from-[#6E2CA5] to-[#8B3FD9]' },
              ].map(member => (
                <div key={member.name} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/60 transition-colors">
                  <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${member.gradient} flex items-center justify-center text-[10px] font-bold text-white`}>
                    {member.initials}
                  </div>
                  <div>
                    <p className="text-[12px] font-medium text-slate-700">{member.name}</p>
                    <p className="text-[10px] text-slate-500">{member.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Alerts for this resident */}
        {selected.risk !== 'stable' && (
          <div className="bg-gradient-to-r from-rose-500/10 to-amber-500/10 rounded-3xl border border-rose-500/20 shadow-glass-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <h3 className="text-[13px] font-semibold text-rose-700">{t({ es: 'Alertas Activas', en: 'Active Alerts' })}</h3>
            </div>
            <div className="space-y-2">
              <div className="glass-panel p-3 border-rose-500/20">
                <p className="text-[12px] font-medium text-slate-700">{t({ es: 'Nivel de glucosa por encima del umbral — 142 mg/dL', en: 'Glucose level above threshold — 142 mg/dL' })}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{t({ es: 'Reportado hace 2 horas · Asignado a Dr. Fuentes', en: 'Reported 2 hours ago · Assigned to Dr. Fuentes' })}</p>
              </div>
              <div className="glass-panel p-3 border-amber-500/20">
                <p className="text-[12px] font-medium text-slate-700">{t({ es: 'Adherencia dietética por debajo del 70% por 5 días consecutivos', en: 'Dietary adherence below 70% for 5 consecutive days' })}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{t({ es: 'Detectado por IA · Asignado a Lic. Castillo', en: 'AI detected · Assigned to Lic. Castillo' })}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
