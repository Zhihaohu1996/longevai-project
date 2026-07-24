import { useState } from 'react'
import { X, Sparkles, Send, Zap } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useCopilot } from '../data/copilot'
import { flags } from '../lib/config'

const INITIAL_MESSAGES = [
  {
    role: 'ai',
    text: {
      es: 'Hola, soy el Copiloto de LongevAi. Analizo los datos **en vivo** de residentes y alertas. Pregúnteme por el **riesgo** de hoy, un **resumen** operativo o un **residente** en específico.',
      en: "Hi, I'm the LongevAi Copilot. I analyze **live** resident and alert data. Ask me about today's **risk**, an operational **summary**, or a specific **resident**."
    },
    time: ''
  }
]

const QUICK_PROMPTS = [
  { es: 'Residentes en mayor riesgo', en: 'Highest-risk residents' },
  { es: 'Resumen del día', en: "Today's summary" },
  { es: 'Plan de intervención', en: 'Intervention plan' },
  { es: 'Estado de protocolos', en: 'Protocol status' },
]

export default function CopilotPanel({ open, onClose, residentId }) {
  const { t, lang } = useLanguage()
  const copilot = useCopilot()
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)

  const now = () => new Date().toLocaleTimeString(lang === 'es' ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' })

  const sendMessage = async (text) => {
    if (!text.trim() || typing) return
    setMessages(prev => [...prev, { role: 'user', text, time: now() }])
    setInput('')
    setTyping(true)

    // Live mode follows the same gating convention as every migrated screen.
    const live = flags.api.copilot && !flags.demoMode
    try {
      // Real backend, grounded in live data. Deterministic explainer answers
      // until an ANTHROPIC_API_KEY makes it live Claude — same endpoint either way.
      if (live) {
        const res = await copilot.mutateAsync({ question: text, residentId })
        setMessages(prev => [...prev, { role: 'ai', text: res.answer, time: now(), provider: res.provider }])
      } else {
        // Demo mode / flag off: the clearly-canned sample script.
        await new Promise(r => setTimeout(r, 900))
        setMessages(prev => [...prev, { role: 'ai', text: t(generateResponse(text)), time: now() }])
      }
    } catch {
      // NEVER substitute fabricated clinical content for a failed live call —
      // a clinician acting on invented data is worse than an error message.
      setMessages(prev => [...prev, {
        role: 'ai',
        time: now(),
        text: t({
          es: 'No pude consultar los datos en este momento (sin conexión con el servidor). Intente de nuevo en unos segundos.',
          en: "I couldn't reach the live data just now (no connection to the server). Please try again in a few seconds.",
        }),
      }])
    } finally {
      setTyping(false)
    }
  }

  const generateResponse = (query) => {
    const q = query.toLowerCase()
    if (q.includes('riesgo') || q.includes('risk')) {
      return {
        es: '**Residentes en riesgo esta semana:**\n\n[CRÍTICO] **Elena Morales** (Hab. 12) — Baja adherencia dietética correlacionada con deterioro en GDS. Requiere revisión nutricional urgente.\n\n[ADVERTENCIA] **Jorge Hernández** (Hab. 5) — Evaluación funcional de fisioterapia pendiente desde hace 9 días.\n\n[ADVERTENCIA] **Rosa Jiménez** (Hab. 8) — Descenso en el dominio social del WHOQOL. Se recomienda intervención grupal.',
        en: '**Residents at risk this week:**\n\n[CRITICAL] **Elena Morales** (Rm. 12) — Low dietary adherence correlated with GDS decline. Requires urgent nutritional review.\n\n[WARNING] **Jorge Hernández** (Rm. 5) — Physiotherapy functional assessment pending for 9 days.\n\n[WARNING] **Rosa Jiménez** (Rm. 8) — Decline in WHOQOL social domain. Group intervention recommended.'
      }
    }
    if (q.includes('resumen') || q.includes('summary')) {
      return {
        es: '**Resumen ejecutivo — Hoy:**\n\n• Ocupación: 87% (21/24 camas)\n• Índice de bienestar global: 76/100 (+4 pts)\n• 7 alertas activas (2 críticas)\n• 8 profesionales en turno\n• Adherencia a protocolos: 91%\n\nTodos los indicadores en tendencia positiva excepto la adherencia nutricional en 6 residentes.',
        en: '**Executive summary — Today:**\n\n• Occupancy: 87% (21/24 beds)\n• Global wellbeing index: 76/100 (+4 pts)\n• 7 active alerts (2 critical)\n• 8 staff on shift\n• Protocol adherence: 91%\n\nAll indicators trending positive except nutritional adherence in 6 residents.'
      }
    }
    if (q.includes('plan') || q.includes('intervención') || q.includes('intervention')) {
      return {
        es: '**Plan de intervención sugerido — Elena Morales:**\n\n> **Día 1-2:** Evaluación nutricional completa + ajuste de menú (proteína vegetal)\n> **Día 3-4:** Sesión psicológica individual (seguimiento GDS)\n> **Día 5:** Evaluación funcional TUG con fisioterapia\n> **Día 6-7:** Revisión interdisciplinaria + ajuste del plan\n\n¿Desea que genere las órdenes correspondientes?',
        en: '**Suggested intervention plan — Elena Morales:**\n\n> **Day 1-2:** Full nutritional assessment + menu adjustment (plant protein)\n> **Day 3-4:** Individual psychology session (GDS follow-up)\n> **Day 5:** TUG functional assessment with physiotherapy\n> **Day 6-7:** Interdisciplinary review + plan adjustment\n\nWould you like me to generate the corresponding orders?'
      }
    }
    return {
      es: 'He procesado su consulta. Con base en los datos actuales, puedo ofrecerle análisis detallados sobre cualquier residente, métricas de operación o generar planes de intervención personalizados. ¿Qué información específica necesita?',
      en: 'I have processed your query. Based on the current data, I can provide detailed analysis of any resident, operational metrics, or generate personalized intervention plans. What specific information do you need?'
    }
  }

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 bg-brand-dark/30 backdrop-blur-sm z-[199]" onClick={onClose} />
      )}

      {/* Panel */}
      <div className={`fixed top-3 right-3 bottom-3 w-[420px] max-w-[calc(100vw-1.5rem)] glass-modal rounded-3xl overflow-hidden z-[200] flex flex-col
        transition-transform duration-300 ease-in-out ${open ? 'translate-x-0' : 'translate-x-[110%]'}`}>

        {/* Header */}
        <div className="px-5 py-4 bg-lv-gradient flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shadow-glass-sm">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-white">{t({ es: 'Copiloto IA', en: 'AI Copilot' })}</h2>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-white pulse-dot" />
                <span className="text-[10px] text-white/70">{t({ es: 'Activo · Motor LongevAi', en: 'Active · LongevAi Engine' })}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] ${msg.role === 'user' ? '' : ''}`}>
                <div className={`px-4 py-3 text-[13px] leading-relaxed whitespace-pre-line ${msg.role === 'user'
                    ? 'bg-violeta text-white rounded-2xl rounded-br-md'
                    : 'glass-panel text-slate-700 rounded-2xl rounded-bl-md'
                  }`}>
                  {t(msg.text).split('**').map((part, j) =>
                    j % 2 === 1 ? <strong key={j}>{part}</strong> : <span key={j}>{part}</span>
                  )}
                </div>
                <p className={`text-[10px] text-slate-400 mt-1 ${msg.role === 'user' ? 'text-right' : ''}`}>
                  {msg.time}
                </p>
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex justify-start">
              <div className="glass-panel rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1.5 items-center h-5">
                  <div className="w-2 h-2 rounded-full bg-slate-400 typing-1" />
                  <div className="w-2 h-2 rounded-full bg-slate-400 typing-2" />
                  <div className="w-2 h-2 rounded-full bg-slate-400 typing-3" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick prompts */}
        <div className="px-4 py-3 border-t hairline flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => sendMessage(t(prompt))}
              className="px-3 py-1.5 glass-chip text-[11px] text-slate-600
                hover:bg-violeta/10 hover:border-violeta/30 hover:text-violeta-txt transition-all"
            >
              <Zap className="w-3 h-3 inline mr-1" />
              {t(prompt)}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t hairline flex items-center gap-3 bg-white/40">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            placeholder={t({ es: 'Pregunta algo al Copiloto…', en: 'Ask the Copilot something…' })}
            className="flex-1 px-4 py-2.5 glass-input rounded-full text-[13px] text-slate-700
              outline-none placeholder:text-slate-400"
          />
          <button
            onClick={() => sendMessage(input)}
            className="btn-primary w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  )
}
