import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Construction } from 'lucide-react'
import { RoleIcon } from '../components/RoleIcons'
import { LogoMark } from '../components/Logo'
import { useLanguage } from '../i18n/LanguageContext'

const DASHBOARD_INFO = {
    nutritionist: { label: { es: 'Panel del Nutriólogo', en: 'Nutritionist Panel' }, subtitle: { es: 'Panel de Control de Nutrición Inteligente', en: 'Smart Nutrition Control Panel' }, accent: '#0E8C7E', bg: '#E5F7F4' },
    chef: { label: { es: 'Panel del Chef', en: 'Chef Panel' }, subtitle: { es: 'Panel de Ejecución de Cocina e Inventario', en: 'Kitchen Execution & Inventory Panel' }, accent: '#8B3FD9', bg: '#F1E8FA' },
    nursing: { label: { es: 'Panel de Supervisión de Enfermería', en: 'Nursing Supervision Panel' }, subtitle: { es: 'Panel de Operaciones por Turno y Cuidado Diario', en: 'Shift Operations & Daily Care Panel' }, accent: '#3F72CC', bg: '#E6EEFA' },
    finance: { label: { es: 'Panel de Finanzas y Administración', en: 'Finance & Administration Panel' }, subtitle: { es: 'Panel de Control Financiero y Eficiencia', en: 'Financial Control & Efficiency Panel' }, accent: '#0E8C7E', bg: '#E5F7F4' },
    family: { label: { es: 'Portal de Bienestar Familiar', en: 'Family Wellness Portal' }, subtitle: { es: 'Portal de Bienestar de su Ser Querido', en: "Your Loved One's Wellness Portal" }, accent: '#7A2FC9', bg: '#F1E8FA' },
}

export default function DummyDashboard() {
  const { t } = useLanguage()
    const { dashboardId } = useParams()
    const navigate = useNavigate()
    const info = DASHBOARD_INFO[dashboardId]

    if (!info) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-transparent">
                <div className="text-center">
                    <p className="text-2xl text-brand-muted">{t({ es: 'Panel no encontrado', en: 'Dashboard not found' })}</p>
                    <button onClick={() => navigate('/hub')} className="mt-4 text-brand-accent hover:underline">{t({ es: '← Regresar al Hub', en: '← Back to Hub' })}</button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-transparent">
            {/* Header */}
            <header className="max-w-7xl mx-auto px-6 pt-4">
                <div className="glass-dark rounded-3xl px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <LogoMark size={34} radius="rounded-xl" />
                        <div>
                            <h1 className="text-xl font-bold text-white tracking-tight">
                                Longev<span className="text-brand-accent-light">Ai</span>
                            </h1>
                            <p className="text-white/40 text-xs">{t({ es: 'Amatista Life · Plataforma de Inteligencia en Cuidado', en: 'Amatista Life · Care Intelligence Platform' })}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/hub')}
                        className="flex items-center gap-2 px-4 py-2 bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 rounded-xl text-white/60 hover:text-white text-sm transition-all"
                    >
                        <ArrowLeft className="w-4 h-4" />{t({ es: 'Regresar al Hub', en: 'Back to Hub' })}</button>
                </div>
            </header>

            {/* Content */}
            <div className="max-w-4xl mx-auto px-6 py-20">
                <div className="glass-card overflow-hidden">
                    {/* Accent bar */}
                    <div className="h-2" style={{ backgroundColor: info.accent }} />

                    <div className="p-12 text-center">
                        <div className="mb-6 flex justify-center">
                            <RoleIcon roleId={dashboardId} size={64} />
                        </div>
                        <h2 className="text-3xl font-bold text-brand-dark mb-2">{t({ es: 'Bienvenido al', en: 'Welcome to the' })}</h2>
                        <h3 className="text-2xl font-bold mb-3" style={{ color: info.accent }}>{t(info.label)}</h3>
                        <p className="text-brand-muted text-lg mb-8">{t(info.subtitle)}</p>

                        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium" style={{ backgroundColor: `${info.accent}1A`, color: info.accent, border: `1px solid ${info.accent}33` }}>
                            <Construction size={16} />{t({ es: 'Este panel está en desarrollo', en: 'This dashboard is under development' })}</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
