import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    ArrowLeft, Leaf, LogOut, Menu, X, Bell, Search, ChevronLeft, ChevronRight,
    LayoutDashboard, Users, AlertTriangle, Calendar, Mail, TrendingUp, ClipboardList,
    FileText, Pill, ShieldAlert, BarChart3, Users2, Download,
    HeartPulse, Microscope,
    Brain, TrendingDown, Flower2, BookOpen, Flame,
    Dumbbell, Target, CalendarDays,
    Home, UserCircle,
    Apple, UtensilsCrossed, ShoppingCart, MessageCircle, Star,
    Clock, Clipboard, UserCheck, Stethoscope,
    DollarSign, PieChart, Receipt, Calculator,
    Heart, Smile, Camera, Send, Shield,
    AlertCircle, Info, CheckCircle2, Sparkles, ClipboardPen
} from 'lucide-react'
import { RoleIcon } from './RoleIcons'
import { LogoMark } from './Logo'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from '../auth/AuthContext'
import { useRealtime } from '../data/realtime'
import LanguageSelector from './LanguageSelector'
import CopilotPanel from './CopilotPanel'

// Roles that get the clinical-coordination Copilot in their top bar. Family and
// patient portals are deliberately excluded — the copilot reads across the whole
// facility, which those scoped roles must never see.
const COPILOT_ROLES = new Set([
    'gerontologist', 'geriatrician', 'family-doctor',
    'nursing', 'psychologist', 'physiotherapist', 'nutritionist',
])

function useRoleNav() {
    const { t } = useLanguage()
    return {
    gerontologist: {
        label: t({ es: 'Gerontólogo', en: 'Gerontologist' }),
        groups: [
            {
                label: t({ es: 'General', en: 'Overview' }), items: [
                    { id: 'residents', label: t({ es: 'Cuadro de Residentes', en: 'Resident Grid' }), icon: Users },
                    { id: 'alerts', label: t({ es: 'Alertas', en: 'Alert Feed' }), icon: AlertTriangle, badge: '2' },
                    { id: 'agenda', label: t({ es: 'Agenda del Día', en: "Today's Agenda" }), icon: Calendar },
                ]
            },
            {
                label: t({ es: 'Reportes', en: 'Reports' }), items: [
                    { id: 'family-reports', label: t({ es: 'Reportes Familiares', en: 'Family Reports' }), icon: Mail },
                    { id: 'trends', label: t({ es: 'Tendencias de Cohorte', en: 'Cohort Trends' }), icon: TrendingUp },
                    { id: 'briefing', label: t({ es: 'Briefing Matutino', en: 'Morning Briefing' }), icon: ClipboardList },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    geriatrician: {
        label: t({ es: 'Geriatra', en: 'Geriatrician' }),
        groups: [
            {
                // Módulo 3 · F-05, the VGI that governs the other fifteen weeks.
                label: t({ es: 'Valoración', en: 'Assessment' }), items: [
                    { id: 'captura', label: t({ es: 'Registrar datos', en: 'Enter data' }), icon: ClipboardPen },
                ]
            },
            {
                label: t({ es: 'Clínico', en: 'Clinical' }), items: [
                    { id: 'overview', label: t({ es: 'Resumen del Ciclo', en: 'Cycle Overview' }), icon: LayoutDashboard },
                    { id: 'history', label: t({ es: 'Historia Clínica', en: 'Clinical History' }), icon: FileText },
                    { id: 'medications', label: t({ es: 'Medicamentos', en: 'Medications' }), icon: Pill },
                ]
            },
            {
                label: t({ es: 'Análisis', en: 'Analysis' }), items: [
                    { id: 'risk', label: t({ es: 'Perfil de Riesgo', en: 'Risk Profile' }), icon: ShieldAlert },
                    { id: 'evolution', label: t({ es: 'Gráficas de Evolución', en: 'Evolution Charts' }), icon: BarChart3 },
                    { id: 'specialists', label: t({ es: 'Aportes de Especialistas', en: 'Specialist Inputs' }), icon: Users2 },
                    { id: 'reports', label: t({ es: 'Reporte del Ciclo', en: 'Cycle Report' }), icon: Download },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    'family-doctor': {
        label: t({ es: 'Médico Familiar', en: 'Family Doctor' }),
        groups: [
            {
                // Módulo 3 · the unified data-entry point, F-04 ronda semanal.
                label: t({ es: 'Valoración', en: 'Assessment' }), items: [
                    { id: 'captura', label: t({ es: 'Registrar datos', en: 'Enter data' }), icon: ClipboardPen },
                ]
            },
            {
                label: t({ es: 'Clínico', en: 'Clinical' }), items: [
                    { id: 'vitals', label: t({ es: 'Signos Vitales', en: 'Vital Signs' }), icon: HeartPulse },
                    { id: 'medications', label: t({ es: 'Registro de Medicamentos', en: 'Medication Log' }), icon: Pill },
                    { id: 'incidents', label: t({ es: 'Incidentes', en: 'Incidents' }), icon: AlertTriangle },
                ]
            },
            {
                label: t({ es: 'Revisión', en: 'Review' }), items: [
                    { id: 'specialists', label: t({ es: 'Reportes de Especialistas', en: 'Specialist Reports' }), icon: Microscope },
                    { id: 'kpis', label: t({ es: 'KPIs Clínicos', en: 'Clinical KPIs' }), icon: BarChart3 },
                    { id: 'weekly-review', label: t({ es: 'Revisión Semanal', en: 'Weekly Review' }), icon: ClipboardList },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    psychologist: {
        label: t({ es: 'Psicólogo', en: 'Psychologist' }),
        groups: [
            {
                // Módulo 3 · the unified data-entry point, F-03 Psicología.
                label: t({ es: 'Valoración', en: 'Assessment' }), items: [
                    { id: 'captura', label: t({ es: 'Registrar datos', en: 'Enter data' }), icon: ClipboardPen },
                ]
            },
            {
                label: t({ es: 'Evaluación', en: 'Assessment' }), items: [
                    { id: 'risk', label: t({ es: 'Estado de Riesgo', en: 'Risk Status' }), icon: ShieldAlert },
                    { id: 'gds', label: t({ es: 'Trayectoria GDS', en: 'GDS Trajectory' }), icon: TrendingDown },
                    { id: 'whoqol', label: t({ es: 'Puntuación WHOQOL', en: 'WHOQOL Score' }), icon: Flower2 },
                ]
            },
            {
                label: t({ es: 'Terapia', en: 'Therapy' }), items: [
                    { id: 'sessions', label: t({ es: 'Registro de Sesiones', en: 'Session Log' }), icon: BookOpen },
                    { id: 'thanatology', label: t({ es: 'Tanatológico', en: 'Thanatological' }), icon: Flame },
                    { id: 'calendar', label: t({ es: 'Calendario', en: 'Calendar' }), icon: Calendar },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    physiotherapist: {
        label: t({ es: 'Fisioterapeuta', en: 'Physiotherapist' }),
        groups: [
            {
                // Módulo 3 · the unified data-entry point the 2026-07-31 meeting
                // asked every specialist dashboard to carry.
                label: t({ es: 'Valoración', en: 'Assessment' }), items: [
                    { id: 'captura', label: t({ es: 'Registrar datos', en: 'Enter data' }), icon: ClipboardPen },
                ]
            },
            {
                label: t({ es: 'Movilidad', en: 'Mobility' }), items: [
                    { id: 'scores', label: t({ es: 'Puntuaciones de Movilidad', en: 'Mobility Scores' }), icon: TrendingUp },
                    { id: 'targets', label: t({ es: 'Metas de Mejora', en: 'Improvement Targets' }), icon: Target },
                    { id: 'falls', label: t({ es: 'Registro de Caídas', en: 'Falls Log' }), icon: AlertTriangle },
                ]
            },
            {
                label: t({ es: 'Rutina', en: 'Routine' }), items: [
                    { id: 'routine', label: t({ es: 'Rutina de Ejercicios', en: 'Exercise Routine' }), icon: Dumbbell },
                    { id: 'adherence', label: t({ es: 'Adherencia', en: 'Adherence' }), icon: BarChart3 },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    nutritionist: {
        label: t({ es: 'Nutriólogo', en: 'Nutritionist' }),
        groups: [
            {
                // Módulo 3 · F-02, semanas 2, 8 y 14 del ciclo.
                label: t({ es: 'Valoración', en: 'Assessment' }), items: [
                    { id: 'captura', label: t({ es: 'Registrar datos', en: 'Enter data' }), icon: ClipboardPen },
                ]
            },
            {
                label: t({ es: 'Nutrición', en: 'Nutrition' }), items: [
                    { id: 'menu', label: t({ es: 'Matriz de Menú', en: 'Menu Matrix' }), icon: Apple },
                    { id: 'restrictions', label: t({ es: 'Validador de Restricciones', en: 'Restriction Validator' }), icon: ShieldAlert },
                    { id: 'adherence', label: t({ es: 'Adherencia Alimentaria', en: 'Meal Adherence' }), icon: BarChart3 },
                ]
            },
            {
                label: t({ es: 'Seguimiento', en: 'Tracking' }), items: [
                    { id: 'feedback', label: t({ es: 'Retroalimentación de Comidas', en: 'Meal Feedback' }), icon: MessageCircle },
                    { id: 'evolution', label: t({ es: 'Evolución Nutricional', en: 'Nutritional Evolution' }), icon: TrendingUp },
                    { id: 'shopping', label: t({ es: 'Lista de Compras', en: 'Shopping List' }), icon: ShoppingCart },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    chef: {
        label: 'Chef',
        groups: [
            {
                label: t({ es: 'Cocina', en: 'Kitchen' }), items: [
                    { id: 'allergens', label: t({ es: 'Alertas de Alérgenos', en: 'Allergen Alerts' }), icon: AlertTriangle, badge: '!' },
                    { id: 'service', label: t({ es: 'Servicio del Día', en: "Today's Service" }), icon: UtensilsCrossed },
                    { id: 'inventory', label: t({ es: 'Inventario', en: 'Inventory' }), icon: ClipboardList },
                ]
            },
            {
                label: t({ es: 'Retroalimentación', en: 'Feedback' }), items: [
                    { id: 'feedback', label: t({ es: 'Retroalimentación de Comidas', en: 'Meal Feedback' }), icon: Star },
                    { id: 'purchases', label: t({ es: 'Registro de Compras', en: 'Purchase Log' }), icon: Receipt },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    nursing: {
        label: t({ es: 'Enfermería', en: 'Nursing' }),
        groups: [
            {
                // Módulo 3 · F-06, cada turno, todos los días del ciclo.
                label: t({ es: 'Valoración', en: 'Assessment' }), items: [
                    { id: 'captura', label: t({ es: 'Registrar datos', en: 'Enter data' }), icon: ClipboardPen },
                ]
            },
            {
                label: t({ es: 'Turno', en: 'Shift' }), items: [
                    { id: 'briefing', label: t({ es: 'Briefing de Turno', en: 'Shift Briefing' }), icon: Clipboard },
                    { id: 'log', label: t({ es: 'Bitácora de Turno', en: 'Shift Log' }), icon: FileText },
                    { id: 'meals', label: t({ es: 'Validación de Comidas', en: 'Meal Validation' }), icon: UserCheck },
                ]
            },
            {
                label: t({ es: 'Operaciones', en: 'Operations' }), items: [
                    { id: 'incidents', label: t({ es: 'Incidentes', en: 'Incidents' }), icon: AlertTriangle },
                    { id: 'roster', label: t({ es: 'Plantilla de Personal', en: 'Staff Roster' }), icon: Users },
                    { id: 'instructions', label: t({ es: 'Órdenes de Especialistas', en: 'Specialist Orders' }), icon: Stethoscope },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    finance: {
        label: t({ es: 'Finanzas y Admin', en: 'Finance & Admin' }),
        groups: [
            {
                label: t({ es: 'Financiero', en: 'Financial' }), items: [
                    { id: 'kpis', label: t({ es: 'Resumen de KPIs', en: 'KPI Overview' }), icon: DollarSign },
                    { id: 'pl', label: t({ es: 'Estado de Resultados', en: 'P&L Statement' }), icon: BarChart3 },
                    { id: 'cost', label: t({ es: 'Costo por Residente', en: 'Cost per Resident' }), icon: PieChart },
                ]
            },
            {
                label: t({ es: 'Planeación', en: 'Planning' }), items: [
                    { id: 'budget', label: t({ es: 'Presupuesto vs Real', en: 'Budget vs Actual' }), icon: Calculator },
                    { id: 'roi', label: t({ es: 'ROI del Ciclo', en: 'Cycle ROI' }), icon: TrendingUp },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    family: {
        label: t({ es: 'Portal Familiar', en: 'Family Portal' }),
        groups: [
            {
                label: t({ es: 'Bienestar', en: 'Wellbeing' }), items: [
                    { id: 'overview', label: t({ es: 'Resumen de Bienestar', en: 'Wellbeing Overview' }), icon: Heart },
                    { id: 'highlights', label: t({ es: 'Destacados Semanales', en: 'Weekly Highlights' }), icon: Star },
                    { id: 'report', label: t({ es: 'Reporte Mensual', en: 'Monthly Report' }), icon: FileText },
                ]
            },
            {
                label: t({ es: 'Conectar', en: 'Connect' }), items: [
                    { id: 'gallery', label: t({ es: 'Galería de Momentos', en: 'Moments Gallery' }), icon: Camera },
                    { id: 'visits', label: t({ es: 'Agendar Visita', en: 'Visit Scheduler' }), icon: Calendar },
                    { id: 'message', label: t({ es: 'Mensaje al Equipo', en: 'Message Team' }), icon: Send },
                ]
            },
            {
                label: t({ es: 'Cuenta', en: 'Account' }), items: [
                    { id: 'profile', label: t({ es: 'Mi Perfil', en: 'My Profile' }), icon: UserCircle },
                ]
            },
        ]
    },
    'patient-360': {
        label: t({ es: 'Paciente 360°', en: 'Patient 360°' }),
        groups: [
            {
                label: t({ es: 'Expediente', en: 'Record' }), items: [
                    { id: 'overview', label: t({ es: 'Resumen 360°', en: '360° Overview' }), icon: LayoutDashboard },
                    { id: 'clinical', label: t({ es: 'Clínico', en: 'Clinical' }), icon: HeartPulse },
                    { id: 'assessments', label: t({ es: 'Evaluaciones', en: 'Assessments' }), icon: BarChart3 },
                ]
            },
            {
                label: t({ es: 'Seguimiento', en: 'Tracking' }), items: [
                    { id: 'therapies', label: t({ es: 'Terapias', en: 'Therapies' }), icon: Users2 },
                    { id: 'alerts', label: t({ es: 'Alertas e Incidentes', en: 'Alerts & Incidents' }), icon: AlertTriangle },
                    { id: 'timeline', label: t({ es: 'Línea de Tiempo', en: 'Timeline' }), icon: CalendarDays },
                    { id: 'notes', label: t({ es: 'Notas del Equipo', en: 'Team Notes' }), icon: ClipboardList },
                ]
            },
        ]
    },
    'patient-portal': {
        label: t({ es: 'Portal del Paciente', en: 'Patient Portal' }),
        groups: [
            {
                label: t({ es: 'Mi Espacio', en: 'My Space' }), items: [
                    { id: 'today', label: t({ es: 'Mi Día', en: 'My Day' }), icon: Home },
                    { id: 'wellbeing', label: t({ es: 'Mi Bienestar', en: 'My Wellbeing' }), icon: Heart },
                    { id: 'meals', label: t({ es: 'Mis Comidas', en: 'My Meals' }), icon: Apple },
                ]
            },
            {
                label: t({ es: 'Conectar', en: 'Connect' }), items: [
                    { id: 'activities', label: t({ es: 'Mis Actividades', en: 'My Activities' }), icon: Star },
                    { id: 'messages', label: t({ es: 'Mensajes', en: 'Messages' }), icon: MessageCircle },
                ]
            },
        ]
    },
    }
}

export default function DashboardShell({ roleId, roleTag, title, tagline, children, badges = [], activeSection, onSectionChange, notifications = [] }) {
    const navigate = useNavigate()
    const { t } = useLanguage()
    const { logout } = useAuth()
    const ROLE_NAV = useRoleNav()
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [notifOpen, setNotifOpen] = useState(false)
    const [dismissedNotifs, setDismissedNotifs] = useState([])
    const [copilotOpen, setCopilotOpen] = useState(false)
    const showCopilot = COPILOT_ROLES.has(roleId)

    // Live cross-role alert propagation (falls back to polling if the stream
    // drops). Only for roles that hold alert:read server-side — the family and
    // patient portals must not open (and would be 403'd from) the stream.
    useRealtime(COPILOT_ROLES.has(roleId))

    const activeNotifications = notifications.filter(n => !dismissedNotifs.includes(n.id))
    const notifCount = activeNotifications.length

    const roleNav = ROLE_NAV[roleId]

    // Default to the first nav item if no activeSection is provided
    const allNavIds = roleNav?.groups.flatMap(g => g.items.map(i => i.id)) || []
    const currentSection = activeSection || allNavIds[0] || ''

    // Where a bell click lands. Not every role has an 'alerts' section —
    // navigating to a nonexistent id would blank the dashboard body.
    const goToAlerts = () => {
        if (allNavIds.includes('alerts')) onSectionChange?.('alerts')
        setNotifOpen(false)
    }

    const handleLogout = async () => {
        await logout()
        navigate('/login')
    }

    return (
        <div className="flex h-screen overflow-hidden bg-transparent">
            {/* Mobile overlay */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 bg-brand-dark/30 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
            )}

            {/* Sidebar — floating liquid-glass capsule */}
            <nav className={`
                ${sidebarCollapsed ? 'w-[76px]' : 'w-[248px]'}
                ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-[115%]'}
                lg:translate-x-0
                fixed max-lg:inset-y-3 max-lg:left-3 lg:relative z-50
                lg:my-3 lg:ml-3 lg:h-[calc(100vh-1.5rem)]
                flex flex-col flex-shrink-0
                glass-dark rounded-4xl transition-all duration-300 ease-in-out
            `}>
                {/* Sidebar header */}
                <div className={`flex items-center gap-3 px-4 py-4 border-b hairline-w ${sidebarCollapsed ? 'justify-center' : ''}`}>
                    <LogoMark size={34} radius="rounded-xl" />
                    {!sidebarCollapsed && (
                        <div className="overflow-hidden">
                            <h1 className="text-base font-bold text-white tracking-tight">
                                Longev<span className="text-brand-accent-light">Ai</span>
                            </h1>
                            <p className="text-[9px] text-white/40 tracking-wide">Amatista Life</p>
                        </div>
                    )}
                    {/* Mobile close */}
                    <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden ml-auto text-white/50 hover:text-white">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Role badge */}
                {!sidebarCollapsed && (
                    <div className="mx-3 mt-3 px-3 py-2 rounded-2xl bg-white/[0.08] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center gap-2">
                        <RoleIcon roleId={roleId} size={16} />
                        <span className="text-[11px] font-semibold text-white/70 truncate">{roleNav?.label || roleId}</span>
                    </div>
                )}

                {/* Nav items */}
                <div className="flex-1 overflow-y-auto py-2">
                    {roleNav?.groups.map(group => (
                        <div key={group.label} className="mt-3 first:mt-1">
                            {!sidebarCollapsed && (
                                <p className="px-4 mb-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-white/25">
                                    {group.label}
                                </p>
                            )}
                            {group.items.map(item => {
                                const Icon = item.icon
                                const isActive = currentSection === item.id
                                return (
                                    <button
                                        key={item.id}
                                        onClick={() => onSectionChange?.(item.id)}
                                        className={`w-[calc(100%-1.25rem)] mx-2.5 flex items-center gap-2.5 px-3.5 py-2 rounded-xl transition-all group relative
                                            ${sidebarCollapsed ? 'justify-center' : ''}
                                            ${isActive
                                                ? 'bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                                                : 'text-white/50 hover:bg-white/[0.07] hover:text-white/90'
                                            }`}
                                        title={sidebarCollapsed ? item.label : undefined}
                                    >
                                        {isActive && (
                                            <div className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-brand-accent-light rounded-full" />
                                        )}
                                        <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-brand-accent-light' : ''}`} />
                                        {!sidebarCollapsed && (
                                            <>
                                                <span className="text-[12px] font-medium truncate">{item.label}</span>
                                                {item.badge && (
                                                    <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/80 text-white">
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                        {sidebarCollapsed && (
                                            <div className="absolute left-full ml-3 px-2.5 py-1 bg-brand-dark-deeper/95 backdrop-blur-md text-white text-[11px] rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-[100] shadow-glass-lg border border-white/10">
                                                {item.label}
                                            </div>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    ))}
                </div>

                {/* Sidebar footer */}
                <div className="border-t hairline-w p-3 space-y-2">
                    <button
                        onClick={() => navigate('/hub')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/50 hover:text-white transition-all ${sidebarCollapsed ? 'justify-center' : ''}`}
                        title={sidebarCollapsed ? t({ es: 'Panel Principal', en: 'Dashboard Hub' }) : undefined}
                    >
                        <Home className="w-4 h-4 flex-shrink-0" />
                        {!sidebarCollapsed && <span className="text-[12px] font-medium">{t({ es: 'Panel Principal', en: 'Dashboard Hub' })}</span>}
                    </button>
                    <button
                        onClick={handleLogout}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300/70 hover:text-red-300 transition-all ${sidebarCollapsed ? 'justify-center' : ''}`}
                        title={sidebarCollapsed ? t({ es: 'Cerrar Sesión', en: 'Sign Out' }) : undefined}
                    >
                        <LogOut className="w-4 h-4 flex-shrink-0" />
                        {!sidebarCollapsed && <span className="text-[12px] font-medium">{t({ es: 'Cerrar Sesión', en: 'Sign Out' })}</span>}
                    </button>
                </div>

                {/* Collapse toggle */}
                <button
                    onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                    className="hidden lg:flex absolute -right-3.5 top-16 w-7 h-7 glass-btn rounded-full items-center justify-center z-[60]"
                >
                    {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5 text-brand-muted" /> : <ChevronLeft className="w-3.5 h-3.5 text-brand-muted" />}
                </button>
            </nav>

            {/* Main content */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Top navbar — floating glass bar */}
                <header className="mx-4 mt-3 h-14 glass rounded-2xl flex items-center px-4 gap-3 flex-shrink-0 z-30">
                    {/* Mobile menu toggle */}
                    <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden text-brand-muted hover:text-brand-dark">
                        <Menu className="w-5 h-5" />
                    </button>

                    {/* Title */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-white/60 border border-white/70 shadow-glass-sm flex items-center justify-center">
                            <RoleIcon roleId={roleId} size={18} />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-bold text-brand-dark truncate">{title}</h2>
                            <p className="text-[10px] text-brand-muted truncate">{roleTag}</p>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 glass-input rounded-full w-52">
                        <Search className="w-3.5 h-3.5 text-brand-muted" />
                        <input
                            type="text"
                            placeholder={t({ es: 'Buscar...', en: 'Search...' })}
                            className="bg-transparent text-xs text-brand-dark outline-none flex-1 placeholder:text-brand-muted/50"
                        />
                    </div>

                    {/* Language Selector */}
                    <LanguageSelector variant="light" />

                    {/* AI Copilot — clinical/coordination roles only */}
                    {showCopilot && (
                        <button
                            onClick={() => setCopilotOpen(true)}
                            className="btn-primary flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium"
                            title={t({ es: 'Copiloto IA', en: 'AI Copilot' })}
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{t({ es: 'Copiloto', en: 'Copilot' })}</span>
                        </button>
                    )}

                    {/* Notifications */}
                    <div className="relative">
                        <button
                            onClick={() => setNotifOpen(!notifOpen)}
                            className="relative p-2 glass-btn rounded-full text-brand-muted hover:text-brand-dark"
                        >
                            <Bell className="w-4 h-4" />
                            {notifCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center">{notifCount}</span>
                            )}
                        </button>

                        {/* Notification dropdown */}
                        {notifOpen && (
                            <>
                                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                                <div className="absolute right-0 top-full mt-2 w-80 glass-modal z-50 overflow-hidden max-sm:fixed max-sm:inset-x-4 max-sm:top-[4.5rem] max-sm:mt-0 max-sm:w-auto" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                                    <div className="px-4 py-3 border-b hairline flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Bell className="w-4 h-4 text-brand-accent" />
                                            <h3 className="text-sm font-semibold text-brand-dark">{t({ es: 'Notificaciones', en: 'Notifications' })}</h3>
                                        </div>
                                        {activeNotifications.length > 0 && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/10 text-red-700 border border-red-500/20">{activeNotifications.length} {t({ es: 'activas', en: 'active' })}</span>
                                        )}
                                    </div>
                                    <div className="max-h-80 overflow-y-auto">
                                        {activeNotifications.length === 0 ? (
                                            <div className="px-4 py-8 text-center">
                                                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                                                <p className="text-sm text-brand-muted">{t({ es: 'Todo al día', en: 'All caught up!' })}</p>
                                                <p className="text-xs text-brand-muted/60 mt-1">{t({ es: 'Sin notificaciones pendientes', en: 'No pending notifications' })}</p>
                                            </div>
                                        ) : (
                                            activeNotifications.map(n => {
                                                const severityIcons = { critical: AlertCircle, warning: AlertTriangle, info: Info }
                                                const severityColors = { critical: 'text-red-600 bg-red-500/10', warning: 'text-amber-600 bg-amber-500/10', info: 'text-emerald-600 bg-emerald-500/10' }
                                                const NIcon = severityIcons[n.severity] || Info
                                                const nColor = severityColors[n.severity] || severityColors.info
                                                return (
                                                    <div
                                                        key={n.id}
                                                        className="px-4 py-3 border-b hairline hover:bg-white/60 transition-colors cursor-pointer"
                                                        onClick={goToAlerts}
                                                    >
                                                        <div className="flex items-start gap-2.5">
                                                            <div className={'w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 ' + nColor.split(' ')[1]}>
                                                                <NIcon className={'w-3.5 h-3.5 ' + nColor.split(' ')[0]} />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-xs font-medium text-brand-dark leading-snug">{n.message}</p>
                                                                <div className="flex items-center gap-2 mt-1">
                                                                    <span className="text-[10px] text-brand-muted">{n.area}</span>
                                                                    <span className="text-[10px] text-brand-muted">{n.time}</span>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    setDismissedNotifs(prev => [...prev, n.id])
                                                                }}
                                                                className="p-1 rounded-md text-brand-muted hover:text-brand-dark hover:bg-black/[0.05] transition-colors flex-shrink-0"
                                                                title={t({ es: 'Descartar', en: 'Dismiss' })}
                                                            >
                                                                <X className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                    {activeNotifications.length > 0 && (
                                        <div className="px-4 py-2.5 border-t hairline">
                                            <button
                                                onClick={goToAlerts}
                                                className="w-full text-center text-xs font-semibold text-brand-primary hover:text-brand-primary-dark transition-colors"
                                            >
                                                {t({ es: 'Ver todas las alertas', en: 'View all alerts' })}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Logout */}
                    <button
                        onClick={handleLogout}
                        className="glass-btn flex items-center gap-2 px-3.5 py-1.5 rounded-full text-brand-muted hover:text-red-600 text-xs font-medium"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t({ es: 'Cerrar Sesión', en: 'Sign Out' })}</span>
                    </button>
                </header>

                {/* Scrollable body */}
                <main className="flex-1 overflow-y-auto">
                    {/* Dashboard info bar — floating glass strip */}
                    {(tagline || badges.length > 0) && (
                        <div className="mx-6 mt-5 glass-panel px-5 py-4">
                            {tagline && <p className="text-brand-muted text-sm max-w-3xl">{tagline}</p>}
                            {badges.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {badges.map((b, i) => (
                                        <span key={i} className="text-[10px] font-medium px-2.5 py-0.5 glass-chip text-brand-muted">
                                            {b}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Content */}
                    <div className="p-6">
                        {children}
                    </div>
                </main>
            </div>

            {/* AI Copilot slide-over — shared across clinical role dashboards */}
            {showCopilot && (
                <CopilotPanel open={copilotOpen} onClose={() => setCopilotOpen(false)} />
            )}
        </div>
    )
}
