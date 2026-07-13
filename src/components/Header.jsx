import { Search, Menu, Sparkles, Bell } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import LanguageSelector from './LanguageSelector'

export default function Header({ title, subtitle, segment, onToggleSidebar, onOpenCopilot }) {
  const { t } = useLanguage()

  const SEGMENT_LABELS = {
    geri: t({ es: 'Residencia Geriátrica', en: 'Geriatric Residence' }),
    clinic: t({ es: 'Clínica Ambulatoria', en: 'Outpatient Clinic' }),
    wellness: t({ es: 'Centro de Bienestar', en: 'Wellness Center' }),
  }

  return (
    <header className="mx-4 mt-3 h-14 glass rounded-2xl flex items-center px-4 gap-3 flex-shrink-0 z-30">
      <button onClick={onToggleSidebar} className="lg:hidden text-brand-muted hover:text-brand-dark">
        <Menu className="w-5 h-5" />
      </button>

      <div className="flex-1 min-w-0">
        <h1 className="text-[15px] font-bold text-brand-dark truncate">{title}</h1>
        <p className="text-[11px] text-brand-muted truncate">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 glass-input rounded-full w-56">
          <Search className="w-4 h-4 text-brand-muted" />
          <input
            type="text"
            placeholder={t({ es: 'Buscar residente, módulo...', en: 'Search resident, module…' })}
            className="bg-transparent text-[12px] text-brand-dark outline-none flex-1 placeholder:text-brand-muted/50"
          />
          <kbd className="text-[9px] text-brand-muted/70 bg-white/60 px-1.5 py-0.5 rounded border border-white/70">⌘K</kbd>
        </div>

        {/* Segment label */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 glass-chip">
          <div className="w-1.5 h-1.5 rounded-full bg-brand-accent-light pulse-dot" />
          <span className="text-[11px] text-slate-600 font-medium">{SEGMENT_LABELS[segment]}</span>
        </div>

        {/* Language Selector */}
        <LanguageSelector variant="light" />

        {/* Notifications */}
        <button className="relative p-2 glass-btn rounded-full text-brand-muted hover:text-brand-dark">
          <Bell className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-bold text-white flex items-center justify-center">
            7
          </span>
        </button>

        {/* AI Copilot */}
        <button
          onClick={onOpenCopilot}
          className="btn-primary flex items-center gap-2 px-4 py-2 text-[12px]"
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline">{t({ es: 'Copiloto IA', en: 'AI Copilot' })}</span>
        </button>
      </div>
    </header>
  )
}
