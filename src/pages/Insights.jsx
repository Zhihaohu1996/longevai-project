import { Sparkles, TrendingUp, TrendingDown, AlertTriangle, Brain, Target, Lightbulb } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts'
import { useLanguage } from '../i18n/LanguageContext'

export default function Insights() {
  const { t } = useLanguage()

  const TREND_DATA = [
    { month: t({ es: 'Oct', en: 'Oct' }), wellbeing: 68, adherence: 74, falls: 3 },
    { month: t({ es: 'Nov', en: 'Nov' }), wellbeing: 70, adherence: 76, falls: 2 },
    { month: t({ es: 'Dic', en: 'Dec' }), wellbeing: 69, adherence: 73, falls: 4 },
    { month: t({ es: 'Ene', en: 'Jan' }), wellbeing: 72, adherence: 78, falls: 2 },
    { month: t({ es: 'Feb', en: 'Feb' }), wellbeing: 74, adherence: 80, falls: 1 },
    { month: t({ es: 'Mar', en: 'Mar' }), wellbeing: 76, adherence: 82, falls: 2 },
  ]

  const DIMENSION_DATA = [
    { dimension: t({ es: 'Físico', en: 'Physical' }), score: 72 },
    { dimension: t({ es: 'Psicológico', en: 'Psychological' }), score: 65 },
    { dimension: t({ es: 'Social', en: 'Social' }), score: 58 },
    { dimension: t({ es: 'Ambiental', en: 'Environmental' }), score: 80 },
    { dimension: t({ es: 'Funcional', en: 'Functional' }), score: 70 },
    { dimension: t({ es: 'Nutricional', en: 'Nutritional' }), score: 68 },
  ]

  const ADHERENCE_DATA = [
    { name: t({ es: 'Medicación', en: 'Medication' }), value: 94, color: 'bg-violeta' },
    { name: t({ es: 'Dietético', en: 'Dietary' }), value: 78, color: 'bg-turquesa' },
    { name: t({ es: 'Ejercicio', en: 'Exercise' }), value: 72, color: 'bg-azul' },
    { name: t({ es: 'Actividades Sociales', en: 'Social Activities' }), value: 65, color: 'bg-magenta' },
    { name: t({ es: 'Higiene del Sueño', en: 'Sleep Hygiene' }), value: 84, color: 'bg-azul-txt' },
  ]

  const AI_INSIGHTS = [
    {
      icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-500/10 border border-green-500/20',
      title: t({ es: 'Tendencia positiva en independencia funcional', en: 'Positive trend in functional independence' }),
      text: t({ es: 'El índice de Barthel promedio mejoró +8 pts en el último trimestre. El Protocolo de Prevención de Caídas muestra una fuerte correlación con la mejora en las puntuaciones de movilidad (r=0.82).', en: 'Average Barthel index improved +8pts over last quarter. Fall Prevention Protocol shows strong correlation with improved mobility scores (r=0.82).' }),
      source: t({ es: 'Analizado a partir de 24 expedientes de residentes · 16 semanas', en: 'Analyzed from 24 resident records · 16 weeks' }),
    },
    {
      icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-500/10 border border-amber-500/20',
      title: t({ es: 'Patrón de aislamiento social detectado', en: 'Social isolation pattern detected' }),
      text: t({ es: 'El subdominio social de WHOQOL está en declive en 5 residentes (promedio -12 pts). Factores comunes: disminución reciente de visitas familiares y menor participación en actividades grupales.', en: 'WHOQOL social sub-domain declining in 5 residents (avg -12pts). Common factors: recent family visits decreased, reduced group activity participation.' }),
      source: t({ es: 'Patrón detectado en datos de Psicología y Actividades', en: 'Pattern detected across Psychology + Activities data' }),
    },
    {
      icon: TrendingDown, color: 'text-rose-600', bg: 'bg-rose-500/10 border border-rose-500/20',
      title: t({ es: 'Adherencia nutricional en declive en cohorte específica', en: 'Nutritional adherence declining in specific cohort' }),
      text: t({ es: '6 residentes por debajo del 70% de adherencia dietética. La correlación de IA sugiere fatiga de menú: la misma rotación durante 8 semanas. Se recomienda introducir variedad.', en: '6 residents below 70% dietary adherence. AI correlation suggests menu fatigue — same rotation for 8 weeks. Recommend variety introduction.' }),
      source: t({ es: 'Registros de cocina y evaluaciones de nutrición · 8 semanas', en: 'Kitchen logs + Nutrition assessments · 8 weeks' }),
    },
    {
      icon: Lightbulb, color: 'text-violeta-txt', bg: 'bg-violeta/10 border border-violeta/20',
      title: t({ es: 'Patrón óptimo de personal identificado', en: 'Optimal staffing pattern identified' }),
      text: t({ es: 'El tiempo de respuesta a alertas es 40% más rápido cuando enfermería y especialista coinciden en el mismo turno (mañanas). Considere ajustar la cobertura de los miércoles.', en: 'Alert response time is 40% faster when both nurse + specialist are on simultaneous shift (mornings). Consider adjusting Wednesday coverage.' }),
      source: t({ es: 'Datos de operaciones · análisis de 12 semanas', en: 'Operations data · 12 weeks analysis' }),
    },
  ]

  const PREDICTIONS = [
    { label: t({ es: 'Estabilización de glucosa de Elena M.', en: 'Elena M. glucose stabilization' }), confidence: 72, risk: t({ es: 'Si la intervención inicia esta semana, 72% de probabilidad de estabilización en 14 días', en: 'If intervention starts this week, 72% probability of stabilization within 14 days' }), color: 'from-amber-500 to-orange-500' },
    { label: t({ es: 'Trayectoria general de bienestar', en: 'General wellbeing trajectory' }), confidence: 88, risk: t({ es: 'La trayectoria actual proyecta un índice de 78/100 para el final del T2 (manteniendo los protocolos actuales)', en: 'Current trajectory projects 78/100 index by end of Q2 (maintaining current protocols)' }), color: 'from-green-500 to-teal-500' },
    { label: t({ es: 'Predicción de incidentes de caída', en: 'Fall incident prediction' }), confidence: 65, risk: t({ es: '2 eventos de riesgo moderado previstos en los próximos 30 días sin ajuste de protocolo', en: '2 moderate-risk events predicted in next 30 days without protocol adjustment' }), color: 'from-rose-500 to-pink-500' },
  ]
  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-lv-gradient flex items-center justify-center">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-800">{t({ es: 'Análisis Clínico Impulsado por IA', en: 'AI-Powered Clinical Insights' })}</h2>
          <p className="text-[12px] text-slate-500">{t({ es: 'Detección de patrones, predicciones e inteligencia accionable', en: 'Pattern detection, predictions, and actionable intelligence' })}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trend Chart */}
        <div className="glass-card p-6">
          <h3 className="text-[14px] font-semibold text-slate-800 mb-1">{t({ es: 'Análisis de Tendencias de 6 Meses', en: '6-Month Trend Analysis' })}</h3>
          <p className="text-[11px] text-slate-500 mb-4">{t({ es: 'Seguimiento de índice de bienestar y adherencia', en: 'Wellbeing index and adherence tracking' })}</p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} domain={[50, 100]} />
                <Tooltip contentStyle={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, fontSize: 12, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                <Line type="monotone" dataKey="wellbeing" stroke="#8B3FD9" strokeWidth={2.5} dot={{ r: 4, fill: '#8B3FD9' }} name={t({ es: 'Bienestar', en: 'Wellbeing' })} />
                <Line type="monotone" dataKey="adherence" stroke="#2FD4C6" strokeWidth={2.5} dot={{ r: 4, fill: '#2FD4C6' }} name={t({ es: 'Adherencia', en: 'Adherence' })} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar - Wellness Dimensions */}
        <div className="glass-card p-6">
          <h3 className="text-[14px] font-semibold text-slate-800 mb-1">{t({ es: 'Dimensiones de Bienestar', en: 'Wellness Dimensions' })}</h3>
          <p className="text-[11px] text-slate-500 mb-4">{t({ es: 'Promedio de cohorte en 6 dominios', en: 'Cohort average across 6 domains' })}</p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={DIMENSION_DATA} outerRadius="75%">
                <PolarGrid stroke="rgba(36,20,82,0.08)" />
                <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 10, fill: '#64748b' }} />
                <Radar name={t({ es: 'Puntuación', en: 'Score' })} dataKey="score" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.15} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Adherence Breakdown */}
      <div className="glass-card p-6">
        <h3 className="text-[14px] font-semibold text-slate-800 mb-1">{t({ es: 'Desglose de Adherencia a Protocolos', en: 'Protocol Adherence Breakdown' })}</h3>
        <p className="text-[11px] text-slate-500 mb-5">{t({ es: 'Cumplimiento promedio de todos los residentes', en: 'Average compliance across all residents' })}</p>
        <div className="space-y-4">
          {ADHERENCE_DATA.map(item => (
            <div key={item.name} className="flex items-center gap-4">
              <span className="text-[12px] text-slate-600 w-32 flex-shrink-0">{item.name}</span>
              <div className="flex-1 h-3 bg-black/[0.06] rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${item.color} transition-all duration-1000`} style={{ width: `${item.value}%` }} />
              </div>
              <span className={`text-[13px] font-bold w-12 text-right ${item.value >= 85 ? 'text-green-600' : item.value >= 70 ? 'text-amber-600' : 'text-rose-600'}`}>
                {item.value}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* AI Insights Cards */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-violeta" />
          <h2 className="text-[16px] font-bold text-slate-800">{t({ es: 'Patrones e Insights Detectados', en: 'Detected Patterns & Insights' })}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AI_INSIGHTS.map((insight, i) => {
            const Icon = insight.icon
            return (
              <div key={i} className="glass-card glass-hover p-5">
                <div className="flex gap-4">
                  <div className={`w-10 h-10 rounded-xl ${insight.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${insight.color}`} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[13px] font-semibold text-slate-800 mb-1">{insight.title}</h4>
                    <p className="text-[12px] text-slate-500 leading-relaxed">{insight.text}</p>
                    <p className="text-[10px] text-slate-500 mt-2 flex items-center gap-1">
                      <Target className="w-3 h-3" /> {insight.source}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Predictive Analytics */}
      <div>
        <h2 className="text-[16px] font-bold text-slate-800 mb-4">{t({ es: 'Analítica Predictiva', en: 'Predictive Analytics' })}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PREDICTIONS.map((pred, i) => (
            <div key={i} className="glass-card glass-hover p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-[12px] font-semibold text-slate-800">{pred.label}</h4>
              </div>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-3xl font-bold font-display text-slate-800">{pred.confidence}</span>
                <span className="text-[12px] text-slate-500 pb-1">{t({ es: '% confianza', en: '% confidence' })}</span>
              </div>
              <div className="w-full h-2 bg-black/[0.06] rounded-full overflow-hidden mb-3">
                <div className={`h-full rounded-full bg-gradient-to-r ${pred.color}`} style={{ width: `${pred.confidence}%` }} />
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">{pred.risk}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
