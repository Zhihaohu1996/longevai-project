import { useNavigate } from 'react-router-dom'
import { LogOut, Users, ShieldCheck } from 'lucide-react'
import { RoleIcon } from '../components/RoleIcons'
import { LogoMark } from '../components/Logo'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import LanguageSelector from '../components/LanguageSelector'

export default function DashboardHub() {
    const navigate = useNavigate()
    const { t } = useLanguage()
    const { logout, user } = useAuth()
    const isOwner = user?.role === 'OWNER'

    const DASHBOARDS = [
        { id: 'gerontologist', label: t({ es: 'Gerontólogo', en: 'Gerontologist' }), desc: t({ es: 'Resumen Maestro de Residentes', en: 'Master Resident Overview' }), color: 'from-[#2FD4C6] to-[#0E8C7E]', border: 'border-[#2FD4C6]/30' },
        { id: 'geriatrician', label: t({ es: 'Geriatra', en: 'Geriatrician' }), desc: t({ es: 'Reporte Clínico Integral de 16 Semanas', en: '16-Week Integral Clinical Report' }), color: 'from-[#8B3FD9] to-[#6E2CA5]', border: 'border-[#8B3FD9]/30' },
        { id: 'family-doctor', label: t({ es: 'Médico Familiar', en: 'Family Doctor' }), desc: t({ es: 'Panel de Evolución Clínica', en: 'Clinical Evolution Panel' }), color: 'from-[#5B8DE5] to-[#3F72CC]', border: 'border-[#5B8DE5]/30' },
        { id: 'psychologist', label: t({ es: 'Psicólogo', en: 'Psychologist' }), desc: t({ es: 'Monitoreo Emocional y Progreso Terapéutico', en: 'Emotional Monitoring & Therapeutic Progress' }), color: 'from-[#6E2CA5] to-[#4A1E86]', border: 'border-[#6E2CA5]/30' },
        { id: 'physiotherapist', label: t({ es: 'Fisioterapeuta', en: 'Physiotherapist' }), desc: t({ es: 'Panel de Progreso Funcional y Movilidad', en: 'Functional Progress & Mobility Panel' }), color: 'from-[#5B8DE5] to-[#8B3FD9]', border: 'border-[#5B8DE5]/30' },
        { id: 'nutritionist', label: t({ es: 'Nutriólogo', en: 'Nutritionist' }), desc: t({ es: 'Panel Inteligente de Control Nutricional', en: 'Smart Nutrition Control Panel' }), color: 'from-[#2FD4C6] to-[#5B8DE5]', border: 'border-[#2FD4C6]/30' },
        { id: 'chef', label: 'Chef', desc: t({ es: 'Panel de Ejecución de Cocina e Inventario', en: 'Kitchen Execution & Inventory Panel' }), color: 'from-[#8B3FD9] to-[#5B8DE5]', border: 'border-[#8B3FD9]/30' },
        { id: 'nursing', label: t({ es: 'Supervisor de Enfermería', en: 'Nursing Supervisor' }), desc: t({ es: 'Panel de Operaciones de Turno y Cuidado Diario', en: 'Shift Operations & Daily Care Panel' }), color: 'from-[#3F72CC] to-[#5B8DE5]', border: 'border-[#3F72CC]/30' },
        { id: 'ceo', label: t({ es: 'CEO Ejecutivo', en: 'CEO Executive' }), desc: t({ es: 'Panel Ejecutivo Unificado', en: 'Unified Executive Dashboard' }), color: 'from-[#7A2FC9] to-[#6E2CA5]', border: 'border-[#7A2FC9]/30' },
        { id: 'finance', label: t({ es: 'Finanzas y Admin', en: 'Finance & Admin' }), desc: t({ es: 'Panel de Control Financiero y Eficiencia', en: 'Financial Control & Efficiency Panel' }), color: 'from-[#0E8C7E] to-[#2FD4C6]', border: 'border-[#0E8C7E]/30' },
        { id: 'family', label: t({ es: 'Portal Familiar', en: 'Family Portal' }), desc: t({ es: 'Portal de Bienestar de su Ser Querido', en: "Your Loved One's Wellness Portal" }), color: 'from-[#8B3FD9] to-[#2FD4C6]', border: 'border-[#8B3FD9]/30' },
        { id: 'patient-360', label: t({ es: 'Paciente 360°', en: 'Patient 360°' }), desc: t({ es: 'Expediente Unificado del Residente', en: 'Unified Resident Record' }), color: 'from-[#241452] to-[#8B3FD9]', border: 'border-[#8B3FD9]/30' },
        { id: 'patient-portal', label: t({ es: 'Portal del Paciente', en: 'Patient Portal' }), desc: t({ es: 'Vista de Autoservicio del Residente', en: 'Resident Self-Service View' }), color: 'from-[#0E8C7E] to-[#2FD4C6]', border: 'border-[#0E8C7E]/30' },
    ]

    const handleLogout = async () => {
        await logout()
        navigate('/login')
    }

    return (
        <div className="min-h-screen bg-transparent">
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
                    <div className="flex items-center gap-3">
                        <LanguageSelector variant="dark" />
                        {isOwner && (
                            <>
                                <button
                                    onClick={() => navigate('/admin/users')}
                                    className="flex items-center gap-2 px-4 py-2 bg-brand-accent/20 hover:bg-brand-accent/30 border border-brand-accent/30 rounded-xl text-white/80 hover:text-white text-sm transition-all"
                                >
                                    <Users className="w-4 h-4" />
                                    {t({ es: 'Usuarios', en: 'Users' })}
                                </button>
                                <button
                                    onClick={() => navigate('/audit')}
                                    className="flex items-center gap-2 px-4 py-2 bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 rounded-xl text-white/60 hover:text-white text-sm transition-all"
                                >
                                    <ShieldCheck className="w-4 h-4" />
                                    {t({ es: 'Bitácora', en: 'Audit log' })}
                                </button>
                            </>
                        )}
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-4 py-2 bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 rounded-xl text-white/60 hover:text-white text-sm transition-all"
                        >
                            <LogOut className="w-4 h-4" />
                            {t({ es: 'Cerrar Sesión', en: 'Sign Out' })}
                        </button>
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-6 py-10">
                <div className="mb-10">
                    <h2 className="text-3xl font-bold text-brand-dark">{t({ es: 'Panel Principal', en: 'Dashboard Hub' })}</h2>
                    <p className="text-brand-muted mt-1">{t({ es: 'Seleccione un panel para ver. Cada rol tiene una vista especializada del sistema LongevAi.', en: 'Select a dashboard to view. Each role has a specialized view of the LongevAi system.' })}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {DASHBOARDS.map((db) => (
                        <button
                            key={db.id}
                            onClick={() => navigate(`/dashboard/${db.id}`)}
                            className="group relative glass-card glass-hover cursor-pointer p-6 text-left overflow-hidden"
                        >
                            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${db.color}`} />
                            <div className="flex items-start gap-4">
                                <div className="flex-shrink-0 mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center bg-white/40 border border-white/60">
                                    <RoleIcon roleId={db.id} size={22} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-brand-dark group-hover:text-brand-accent transition-colors">{db.label}</h3>
                                    <p className="text-sm text-brand-muted mt-1 line-clamp-2">{db.desc}</p>
                                </div>
                                <svg className="w-5 h-5 text-brand-muted/50 group-hover:text-brand-accent group-hover:translate-x-1 transition-all flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}
