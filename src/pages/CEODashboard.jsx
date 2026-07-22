import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import CopilotPanel from '../components/CopilotPanel'
import ExecutiveDashboard from './ExecutiveDashboard'
import Residents from './Residents'
import MultiSpecialist from './MultiSpecialist'
import Operations from './Operations'
import Alerts from './Alerts'
import Programs from './Programs'
import Insights from './Insights'
import Reports from './Reports'
import { useLanguage } from '../i18n/LanguageContext'
import { useRealtime } from '../data/realtime'

export default function CEODashboard() {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState('executive')
    const [copilotOpen, setCopilotOpen] = useState(false)
    const [segment, setSegment] = useState('geri')
    const navigate = useNavigate()
    const { t } = useLanguage()

    // Live cross-role alert propagation (falls back to polling if the stream drops).
    useRealtime()

    const PAGE_TITLES = {
        executive: { title: t({ es: 'Panel Ejecutivo', en: 'Executive Dashboard' }), subtitle: t({ es: 'Amatista Life · Residencia Geriátrica San Ángel · T1 2025', en: 'Amatista Life · Geriatric Residence San Angel · Q1 2025' }) },
        residents: { title: t({ es: 'Residentes 360°', en: 'Residents 360°' }), subtitle: t({ es: 'Perfiles integrales de residentes y seguimiento clínico', en: 'Comprehensive resident profiles and clinical tracking' }) },
        multispec: { title: t({ es: 'Hub Multi-Especialista', en: 'Multi-Specialist Hub' }), subtitle: t({ es: 'Coordinación interdisciplinaria y recomendaciones de IA', en: 'Interdisciplinary coordination and AI recommendations' }) },
        operations: { title: t({ es: 'Centro de Operaciones', en: 'Operations Center' }), subtitle: t({ es: 'Gestión de tareas, programación y flujos de trabajo', en: 'Task management, scheduling and workflows' }) },
        alerts: { title: t({ es: 'Centro de Alertas', en: 'Alert Center' }), subtitle: t({ es: 'Alertas activas y notificaciones clínicas', en: 'Active alerts and clinical notifications' }) },
        programs: { title: t({ es: 'Planes y Programas de Cuidado', en: 'Care Plans & Programs' }), subtitle: t({ es: 'Programas de intervención estructurada', en: 'Structured intervention programs' }) },
        insights: { title: t({ es: 'Análisis Clínico', en: 'Clinical Insights' }), subtitle: t({ es: 'Analítica impulsada por IA y detección de patrones', en: 'AI-powered analytics and pattern detection' }) },
        reports: { title: t({ es: 'Reportes', en: 'Reports' }), subtitle: t({ es: 'Reportes completos y exportación', en: 'Comprehensive reporting and export' }) },
    }

    const pageInfo = PAGE_TITLES[currentPage] || PAGE_TITLES.executive

    const renderPage = () => {
        switch (currentPage) {
            case 'executive': return <ExecutiveDashboard onOpenCopilot={() => setCopilotOpen(true)} />
            case 'residents': return <Residents />
            case 'multispec': return <MultiSpecialist />
            case 'operations': return <Operations />
            case 'alerts': return <Alerts />
            case 'programs': return <Programs />
            case 'insights': return <Insights />
            case 'reports': return <Reports />
            default: return <ExecutiveDashboard onOpenCopilot={() => setCopilotOpen(true)} />
        }
    }

    return (
        <div className="flex h-screen overflow-hidden bg-transparent">
            {/* Mobile overlay */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 bg-brand-dark/30 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
            )}

            <Sidebar
                collapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
                mobileOpen={mobileMenuOpen}
                onCloseMobile={() => setMobileMenuOpen(false)}
                currentPage={currentPage}
                onNavigate={setCurrentPage}
                segment={segment}
                onSegmentChange={setSegment}
                onOpenCopilot={() => setCopilotOpen(true)}
                onBackToHub={() => navigate('/hub')}
            />

            <div className="flex-1 flex flex-col min-w-0">
                <Header
                    title={pageInfo.title}
                    subtitle={pageInfo.subtitle}
                    segment={segment}
                    onToggleSidebar={() => setMobileMenuOpen(true)}
                    onOpenCopilot={() => setCopilotOpen(true)}
                />

                <main className="flex-1 overflow-y-auto p-6">
                    <div className="animate-in" key={currentPage}>
                        {renderPage()}
                    </div>
                </main>
            </div>

            <CopilotPanel open={copilotOpen} onClose={() => setCopilotOpen(false)} />
        </div>
    )
}
