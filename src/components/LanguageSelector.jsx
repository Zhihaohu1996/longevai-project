import { Globe } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

export default function LanguageSelector({ variant = 'dark' }) {
  const { lang, setLang } = useLanguage()

  const isDark = variant === 'dark'

  return (
    <div className={`flex items-center gap-1.5 px-1 py-0.5 rounded-full ${isDark ? 'border bg-white/10 border-white/15' : 'glass-btn'}`}>
      <Globe className={`w-3.5 h-3.5 ml-1.5 ${isDark ? 'text-white/40' : 'text-brand-muted'}`} />
      {['es', 'en'].map(l => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`px-2 py-1 text-[11px] font-semibold rounded-full transition-all ${
            lang === l
              ? isDark
                ? 'bg-white/20 text-white shadow-sm'
                : 'bg-white/80 text-brand-dark shadow-sm'
              : isDark
                ? 'text-white/50 hover:text-white/70'
                : 'text-brand-muted hover:text-brand-dark'
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
