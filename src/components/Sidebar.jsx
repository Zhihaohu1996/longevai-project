import {
  LayoutDashboard, Users, Stethoscope, ClipboardList, Bell,
  BookOpen, Brain, FileText, Sparkles, ChevronLeft, ChevronRight,
  Settings, X
} from 'lucide-react'
import { LogoMark } from './Logo'
import { useLanguage } from '../i18n/LanguageContext'

export default function Sidebar({ collapsed, onToggle, currentPage, onNavigate, segment, onSegmentChange, onOpenCopilot, mobileOpen, onCloseMobile }) {
  const { t } = useLanguage()

  const NAV_GROUPS = [
    {
      label: t({ es: 'General', en: 'Overview' }),
      items: [
        { id: 'executive', label: t({ es: 'Panel Ejecutivo', en: 'Executive Dashboard' }), icon: LayoutDashboard },
        { id: 'operations', label: t({ es: 'Operaciones', en: 'Operations' }), icon: ClipboardList, badge: '3' },
        { id: 'alerts', label: t({ es: 'Alertas', en: 'Alerts' }), icon: Bell, badge: '7', badgeColor: 'bg-rose-500' },
      ]
    },
    {
      label: t({ es: 'Atención Clínica', en: 'Clinical Care' }),
      items: [
        { id: 'residents', label: t({ es: 'Residentes 360°', en: 'Residents 360°' }), icon: Users },
        { id: 'multispec', label: t({ es: 'Multi-Especialista', en: 'Multi-Specialist' }), icon: Stethoscope, aiBadge: true },
        { id: 'programs', label: t({ es: 'Planes de Cuidado', en: 'Care Plans' }), icon: BookOpen },
      ]
    },
    {
      label: t({ es: 'Inteligencia', en: 'Intelligence' }),
      items: [
        { id: 'insights', label: t({ es: 'Análisis Clínico', en: 'Clinical Insights' }), icon: Brain },
        { id: 'reports', label: t({ es: 'Reportes', en: 'Reports' }), icon: FileText },
      ]
    }
  ]

  const SEGMENTS = [
    { id: 'geri', label: t({ es: 'Geriátrico', en: 'Geriatric' }) },
    { id: 'clinic', label: t({ es: 'Clínica', en: 'Clinic' }) },
    { id: 'wellness', label: t({ es: 'Bienestar', en: 'Wellness' }) },
  ]

  return (
    <nav
      className={`${collapsed ? 'w-[260px] lg:w-[72px]' : 'w-[260px]'} ${mobileOpen ? 'translate-x-0' : 'max-lg:-translate-x-[120%]'}
        fixed max-lg:inset-y-3 max-lg:left-3 lg:relative lg:my-3 lg:ml-3 lg:h-[calc(100vh-1.5rem)] flex flex-col flex-shrink-0
        glass-dark rounded-4xl
        transition-all duration-300 ease-in-out z-50`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b hairline-w ${collapsed ? 'justify-center' : ''}`}>
        <LogoMark size={34} radius="rounded-xl" />
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-lg font-bold text-white tracking-tight">
              Longev<span className="text-brand-accent-light">Ai</span>
            </h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest">{t({ es: 'Cuidado Inteligente', en: 'Intelligent Care' })}</p>
          </div>
        )}
        {/* Mobile close */}
        <button onClick={onCloseMobile} className="lg:hidden ml-auto text-white/50 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Segment Switcher */}
      {!collapsed && (
        <div className="mx-3 mt-3 flex bg-white/[0.08] rounded-xl p-0.5 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          {SEGMENTS.map(seg => (
            <button
              key={seg.id}
              onClick={() => onSegmentChange(seg.id)}
              className={`flex-1 py-1.5 text-[11px] font-medium rounded-lg transition-all duration-200
                ${segment === seg.id
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-white/50 hover:text-white/70'
                }`}
            >
              {seg.label}
            </button>
          ))}
        </div>
      )}

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-2 space-y-1">
        {NAV_GROUPS.map(group => (
          <div key={group.label} className="mt-4 first:mt-2">
            {!collapsed && (
              <p className="px-4 mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/30">
                {group.label}
              </p>
            )}
            {group.items.map(item => {
              const Icon = item.icon
              const isActive = currentPage === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`w-[calc(100%-1.25rem)] mx-2.5 flex items-center gap-2.5 px-3.5 py-2 rounded-xl transition-all duration-150 relative group
                    ${collapsed ? 'justify-center' : ''}
                    ${isActive
                      ? 'bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'text-white/50 hover:bg-white/[0.07] hover:text-white/90'
                    }`}
                  title={collapsed ? item.label : undefined}
                >
                  {isActive && (
                    <div className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-brand-accent-light rounded-full" />
                  )}
                  <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-brand-accent-light' : ''}`} />
                  {!collapsed && (
                    <>
                      <span className="text-[13px] font-medium truncate">{item.label}</span>
                      {item.badge && (
                        <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${item.badgeColor || 'bg-white/20'} text-white`}>
                          {item.badge}
                        </span>
                      )}
                      {item.aiBadge && (
                        <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-violeta/40 text-brand-accent-light border border-violeta/30">
                          {t({ es: 'IA', en: 'AI' })}
                        </span>
                      )}
                    </>
                  )}
                  {/* Tooltip for collapsed */}
                  {collapsed && (
                    <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-brand-dark-deeper/95 backdrop-blur-md text-white text-xs rounded-xl
                      opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-[100] shadow-glass-lg border border-white/10">
                      {item.label}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        ))}

        {/* AI Copilot Button */}
        <div className="mt-4 px-3">
          <button
            onClick={onOpenCopilot}
            className={`btn-primary w-full flex items-center gap-3 px-3 py-2.5 group
              ${collapsed ? 'justify-center' : ''}`}
          >
            <Sparkles className="w-[18px] h-[18px] text-brand-accent-light" />
            {!collapsed && <span className="text-[13px]">{t({ es: 'Copiloto IA', en: 'AI Copilot' })}</span>}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t hairline-w p-3">
        {!collapsed ? (
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] cursor-pointer transition-colors">
            <div className="w-8 h-8 rounded-full bg-lv-gradient flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
              DG
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] text-white/90 font-medium truncate">Dra. García</p>
              <p className="text-[10px] text-white/40">{t({ es: 'Gerontóloga en Jefe', en: 'Chief Gerontologist' })}</p>
            </div>
            <Settings className="w-4 h-4 text-white/30 hover:text-white/60" />
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-full bg-lv-gradient flex items-center justify-center text-[11px] font-bold text-white cursor-pointer">
              DG
            </div>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="hidden lg:flex absolute -right-3.5 top-20 w-7 h-7 glass-btn rounded-full items-center justify-center z-[60]"
      >
        {collapsed
          ? <ChevronRight className="w-3.5 h-3.5 text-brand-muted" />
          : <ChevronLeft className="w-3.5 h-3.5 text-brand-muted" />
        }
      </button>
    </nav>
  )
}
