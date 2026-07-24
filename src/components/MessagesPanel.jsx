import { useState } from 'react'
import { MessageCircle, Send, Clock, Loader2, Database } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useResidentMessages, useSendMessage } from '../data/messages'

const CATEGORY = {
  QUESTION: { es: 'Pregunta', en: 'Question' },
  CONCERN: { es: 'Inquietud', en: 'Concern' },
  GRATITUDE: { es: 'Agradecimiento', en: 'Gratitude' },
  REQUEST: { es: 'Solicitud', en: 'Request' },
}
const CATEGORY_KEYS = ['QUESTION', 'CONCERN', 'GRATITUDE', 'REQUEST']
const SLA_HOURS = 48

/**
 * Family Portal "Message the Care Team" — the real family ↔ care-team thread for
 * the linked resident (48h SLA). Replaces the localStorage mock when live.
 */
export default function MessagesPanel({ residentId }) {
  const { t, lang } = useLanguage()
  const locale = lang === 'es' ? 'es-MX' : 'en-US'
  const { messages, pendingReplySince, isLoading, isError } = useResidentMessages(residentId)
  const send = useSendMessage(residentId)
  const [category, setCategory] = useState('QUESTION')
  const [body, setBody] = useState('')

  const stamp = (iso) => new Date(iso).toLocaleString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  const pendingSince = pendingReplySince ? stamp(pendingReplySince) : null

  const submit = (e) => {
    e.preventDefault()
    const text = body.trim()
    if (!text || send.isPending) return
    send.mutate({ category, body: text }, { onSuccess: () => setBody('') })
  }

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-xl bg-brand-accent/10 flex items-center justify-center">
          <MessageCircle className="w-4 h-4 text-brand-accent" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Mensajes con el equipo — datos reales', en: 'Messages with the team — live data' })}</h3>
          <p className="text-[10px] text-brand-muted flex items-center gap-1">
            <Database className="w-3 h-3" />
            {t({ es: 'Escríbenos; respondemos en menos de 48 horas', en: 'Write to us; we reply within 48 hours' })}
          </p>
        </div>
      </div>

      {pendingSince && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 px-3 py-2 mb-3 text-[11px] font-semibold">
          <Clock className="w-3.5 h-3.5" />
          {t({ es: `Esperando respuesta desde ${pendingSince} · SLA ${SLA_HOURS}h`, en: `Awaiting reply since ${pendingSince} · SLA ${SLA_HOURS}h` })}
        </div>
      )}

      {isLoading ? (
        <div className="h-24 flex items-center justify-center text-brand-muted"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : isError ? (
        <p className="h-16 flex items-center justify-center text-xs font-semibold text-red-600">
          {t({ es: 'No se pudieron cargar los mensajes. Intenta más tarde.', en: 'Could not load messages. Try again later.' })}
        </p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto mb-3 pr-1">
          {messages.length === 0 && (
            <p className="h-16 flex items-center justify-center text-xs text-brand-muted">{t({ es: 'Aún no hay mensajes. Escribe el primero.', en: 'No messages yet. Send the first.' })}</p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.fromStaff ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 ${m.fromStaff ? 'bg-white/60 border border-white/70' : 'bg-brand-accent/10 border border-brand-accent/20'}`}>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[10px] font-bold text-brand-dark">{m.fromStaff ? m.authorName : t({ es: 'Tú', en: 'You' })}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-black/[0.04] text-brand-muted font-semibold">{t(CATEGORY[m.category] ?? { es: m.category, en: m.category })}</span>
                </div>
                <p className="text-xs text-brand-dark leading-snug whitespace-pre-wrap">{m.body}</p>
                <p className="text-[9px] text-brand-muted mt-1 text-right">{stamp(m.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="text-[11px] rounded-lg border border-white/60 bg-white/40 px-2 py-1.5 text-brand-dark outline-none"
          >
            {CATEGORY_KEYS.map((k) => (
              <option key={k} value={k}>{t(CATEGORY[k])}</option>
            ))}
          </select>
          <span className="text-[10px] text-brand-muted">{t({ es: 'Categoría de tu mensaje', en: 'Your message category' })}</span>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder={t({ es: 'Escribe un mensaje para el equipo de cuidado…', en: 'Write a message to the care team…' })}
            className="flex-1 text-xs rounded-xl border border-white/60 bg-white/40 px-3 py-2 text-brand-dark outline-none resize-none"
          />
          <button
            type="submit"
            disabled={!body.trim() || send.isPending}
            className="w-10 h-10 rounded-xl bg-brand-accent text-white flex items-center justify-center flex-shrink-0 disabled:opacity-40"
            aria-label={t({ es: 'Enviar', en: 'Send' })}
          >
            {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        {send.isError && <p className="text-[10px] text-red-600 font-semibold">{t({ es: 'No se pudo enviar. Intenta de nuevo.', en: "Couldn't send. Try again." })}</p>}
      </form>
    </div>
  )
}
