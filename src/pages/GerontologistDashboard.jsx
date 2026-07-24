import { useState, useEffect } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine
} from 'recharts'
import {
    Users, AlertTriangle, Calendar, Mail, TrendingUp, ClipboardList,
    Circle, Clock, ChevronRight, Send, CheckCircle2, AlertCircle, Info,
    X, Activity, FileText, MapPin, Phone, User, Trash2, Edit3, Eye, Save,
    CalendarDays, FilePlus, ExternalLink,
    UserCircle, GraduationCap, Briefcase, Building2, Globe, Pencil
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import OverviewPanel from '../components/OverviewPanel'
import AgendaPanel from '../components/AgendaPanel'
import { useTodayAgenda } from '../data/sessions'
import AlertsPanel from '../components/AlertsPanel'
import { useOverview } from '../data/overview'
import { useAlertNotifications } from '../data/notifications'


// -- MOCK DATA --
const PROFILE_STORAGE_KEY = 'longevai-gerontologist-profile'

const DEFAULT_PROFILE = {
    name: 'Dr. Laura Castellanos',
    title: 'Gerontóloga principal',
    license: 'MED-4827-GER',
    specialization: 'Coordinación de cuidado geriátrico y programas de longevidad',
    email: 'l.castellanos@amatistalife.com',
    phone: '+34 611 234 567',
    office: 'Edificio A, Consultorio 201',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'Médica, Gerontología (Universidad Complutense de Madrid)',
    certifications: 'Gerontóloga certificada, especialista en cuidado de demencia',
    bio: 'Más de 18 años de experiencia en coordinación de cuidado geriátrico. Especializada en programas de longevidad multidisciplinarios para adultos mayores, con enfoque en el bienestar integral y la comunicación centrada en la familia.',
    shiftStart: '07:30',
    shiftEnd: '15:30',
    yearsExperience: 18,
    residentsManaged: 10,
}

function loadProfile() {
    try {
        const data = localStorage.getItem(PROFILE_STORAGE_KEY)
        return data ? { ...DEFAULT_PROFILE, ...JSON.parse(data) } : DEFAULT_PROFILE
    } catch { return DEFAULT_PROFILE }
}

function saveProfile(profile) {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
}

const RESIDENTS = [
    { id: 1, name: 'Elena Rodriguez', room: '101', week: 12, status: 'stable', lastNote: { es: 'Signos vitales matutinos normales. Buen apetito.', en: 'Morning vitals normal. Good appetite.' }, age: 78, admission: 'Dec 15, 2025', doctor: 'Dr. Gomez', conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Diabetes tipo 2', en: 'Type 2 diabetes' }], contact: { es: 'Sofia Rodriguez (hija)', en: 'Sofia Rodriguez (daughter)' }, phone: '+34 612 345 678' },
    { id: 2, name: 'Carlos Mendez', room: '102', week: 8, status: 'monitor', lastNote: { es: 'Ligera baja en el puntaje de movilidad. Se notificó a fisioterapia.', en: 'Slight drop in mobility score. Physio notified.' }, age: 82, admission: 'Jan 5, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Osteoartritis', en: 'Osteoarthritis' }, { es: 'Deterioro cognitivo leve', en: 'Mild cognitive impairment' }], contact: { es: 'Luis Mendez (hijo)', en: 'Luis Mendez (son)' }, phone: '+34 612 456 789' },
    { id: 3, name: 'María Silva', room: '103', week: 15, status: 'urgent', lastNote: { es: 'El GDS empeoró 4 puntos. Se solicitó sesión con psicología.', en: 'GDS worsened by 4 points. Psych session requested.' }, age: 85, admission: 'Nov 20, 2025', doctor: 'Dr. Torres', conditions: [{ es: 'Depresión', en: 'Depression' }, { es: 'Dolor crónico', en: 'Chronic pain' }], contact: { es: 'Ana Silva (hija)', en: 'Ana Silva (daughter)' }, phone: '+34 612 567 890' },
    { id: 4, name: 'Jorge Navarro', room: '104', week: 5, status: 'stable', lastNote: { es: 'Se adapta bien al nuevo plan de alimentación.', en: 'Adjusting well to new diet plan.' }, age: 74, admission: 'Feb 10, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Dislipidemia', en: 'Dyslipidemia' }], contact: { es: 'Marta Navarro (esposa)', en: 'Marta Navarro (wife)' }, phone: '+34 612 678 901' },
    { id: 5, name: 'Ana Torres', room: '105', week: 10, status: 'stable', lastNote: { es: 'Participó en musicoterapia grupal.', en: 'Participated in group music therapy.' }, age: 80, admission: 'Jan 15, 2026', doctor: 'Dr. Torres', conditions: [{ es: 'Ansiedad', en: 'Anxiety' }, { es: 'Insomnio', en: 'Insomnia' }], contact: { es: 'Pedro Torres (hijo)', en: 'Pedro Torres (son)' }, phone: '+34 612 789 012' },
    { id: 6, name: 'Roberto Díaz', room: '106', week: 3, status: 'monitor', lastNote: { es: 'Presión arterial elevada. En monitoreo estrecho.', en: 'Blood pressure elevated. Monitoring closely.' }, age: 77, admission: 'Mar 1, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Obesidad', en: 'Obesity' }], contact: { es: 'Carmen Diaz (esposa)', en: 'Carmen Diaz (wife)' }, phone: '+34 612 890 123' },
    { id: 7, name: 'Isabel Moreno', room: '107', week: 16, status: 'stable', lastNote: { es: 'Evaluación de cierre de ciclo programada.', en: 'Cycle completion evaluation scheduled.' }, age: 83, admission: 'Nov 1, 2025', doctor: 'Dr. Torres', conditions: ['EPOC'], contact: { es: 'Juan Moreno (hijo)', en: 'Juan Moreno (son)' }, phone: '+34 612 901 234' },
    { id: 8, name: 'Fernando López', room: '108', week: 7, status: 'stable', lastNote: { es: 'Peso estable. Buena participación social.', en: 'Weight stable. Good social engagement.' }, age: 79, admission: 'Jan 20, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Diabetes tipo 2', en: 'Type 2 diabetes' }], contact: { es: 'Rosa Lopez (hija)', en: 'Rosa Lopez (daughter)' }, phone: '+34 612 012 345' },
    { id: 9, name: 'Carmen Ruiz', room: '109', week: 11, status: 'urgent', lastNote: { es: 'Incidente de caída anoche. Sin lesiones. Se notificó al médico.', en: 'Fall incident last night. No injury. Doctor notified.' }, age: 88, admission: 'Dec 28, 2025', doctor: 'Dr. Torres', conditions: [{ es: 'Osteoporosis', en: 'Osteoporosis' }, { es: 'Riesgo de caídas', en: 'Fall risk' }], contact: { es: 'Miguel Ruiz (hijo)', en: 'Miguel Ruiz (son)' }, phone: '+34 612 123 456' },
    { id: 10, name: 'Miguel Herrera', room: '110', week: 1, status: 'stable', lastNote: { es: 'Evaluación de ingreso completada. Línea base registrada.', en: 'Intake assessment completed. Baseline recorded.' }, age: 72, admission: 'Mar 28, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Hipertensión', en: 'Hypertension' }], contact: { es: 'Laura Herrera (esposa)', en: 'Laura Herrera (wife)' }, phone: '+34 612 234 567' },
]

const ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'María Silva: el GDS empeoró 4+ puntos desde la última evaluación', en: 'Maria Silva: GDS worsened 4+ points since last eval' }, time: { es: 'hace 2 h', en: '2h ago' }, resident: 'María Silva', detail: { es: 'El puntaje GDS aumentó de 8 a 12 desde la última evaluación del 15 de marzo. Se ha solicitado sesión con psicología. Se recomienda seguimiento inmediato por parte del psicólogo y posible revisión de medicación por el geriatra.', en: 'GDS score increased from 8 to 12 since last evaluation on Mar 15. Psych session has been requested. Recommend immediate follow-up by psychologist and possible medication review by geriatrician.' } },
    { id: 2, severity: 'critical', area: { es: 'Operativo', en: 'Operational' }, message: { es: 'Carmen Ruiz: incidente de caída aún sin revisar por el médico', en: 'Carmen Ruiz: Fall incident not yet reviewed by doctor' }, time: { es: 'hace 8 h', en: '8h ago' }, resident: 'Carmen Ruiz', detail: { es: 'La caída ocurrió a las 22:15 en el baño. La enfermera nocturna García atendió. No se detectaron lesiones visibles; se aplicó hielo en la cadera derecha. La paciente estaba alerta y orientada. Se espera la exploración médica y la finalización del reporte de incidente.', en: 'Fall occurred at 22:15 in the bathroom. Night nurse Garcia responded. No visible injury detected, ice applied to right hip. Patient was alert and oriented. Awaiting doctor examination and incident report completion.' } },
    { id: 3, severity: 'warning', area: { es: 'Nutrición', en: 'Nutrition' }, message: { es: 'Roberto Díaz: adherencia a comidas por debajo del 70% esta semana', en: 'Roberto Diaz: Meal adherence below 70% this week' }, time: { es: 'hace 1 d', en: '1d ago' }, resident: 'Roberto Díaz', detail: { es: 'La adherencia a las comidas bajó al 65% esta semana (semana previa: 82%). Roberto ha omitido el desayuno 3 de 5 días. Se notificó a nutrición para revisión de la dieta. Posible pérdida de apetito relacionada con la nueva medicación.', en: 'Meal adherence has dropped to 65% this week (previous week: 82%). Roberto has been skipping breakfast on 3 of 5 days. Nutritionist has been notified for diet review. Possible appetite loss related to new medication.' } },
    { id: 4, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Carlos Méndez: el puntaje de Barthel disminuyó desde la última medición', en: 'Carlos Mendez: Barthel score declined since last measurement' }, time: { es: 'hace 2 d', en: '2d ago' }, resident: 'Carlos Mendez', detail: { es: 'El Índice de Barthel bajó de 72 a 66 en las últimas 2 semanas. El principal descenso se da en movilidad y transferencias. Se debe revisar la frecuencia de las sesiones de fisioterapia. Sin nuevos incidentes reportados.', en: 'Barthel Index dropped from 72 to 66 over the past 2 weeks. Main decline in mobility and transfers. Physiotherapy session frequency should be reviewed. No new incidents reported.' } },
    { id: 5, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: 'Isabel Moreno: ciclo de la semana 16 completo -- evaluación pendiente', en: 'Isabel Moreno: Week 16 cycle complete -- evaluation due' }, time: { es: 'hace 3 d', en: '3d ago' }, resident: 'Isabel Moreno', detail: { es: 'Isabel completó el ciclo de cuidado completo de 16 semanas. Deben entregarse todas las evaluaciones de los especialistas para el reporte integral final. El geriatra debe programar la evaluación de cierre. Es necesario generar el reporte familiar.', en: 'Isabel has completed the full 16-week care cycle. All specialist evaluations should be submitted for the final integral report. Geriatrician to schedule closing evaluation. Family report needs to be generated.' } },
    { id: 6, severity: 'info', area: { es: 'Administrativo', en: 'Admin' }, message: { es: 'Miguel Herrera: formulario de ingreso 100% completo', en: 'Miguel Herrera: Intake form 100% complete' }, time: { es: 'hace 3 d', en: '3d ago' }, resident: 'Miguel Herrera', detail: { es: 'Se completaron todas las evaluaciones de línea base: historia clínica, evaluación funcional (Barthel 68), tamizaje psicológico (GDS 10), evaluación nutricional (IMC 26.2) e ingreso de fisioterapia. Ya se puede generar el plan de cuidado.', en: 'All baseline assessments have been completed: medical history, functional assessment (Barthel 68), psychological screening (GDS 10), nutritional evaluation (BMI 26.2), and physiotherapy intake. Care plan can now be generated.' } },
    { id: 7, severity: 'warning', area: { es: 'Administrativo', en: 'Admin' }, message: { es: 'Ana Torres: reporte familiar con 5 días de retraso', en: 'Ana Torres: Family report overdue by 5 days' }, time: { es: 'hace 5 d', en: '5d ago' }, resident: 'Ana Torres', detail: { es: 'El reporte familiar mensual de Ana Torres venció el 3 de abril y no se ha enviado. Destinatario: Pedro Torres (hijo). El último reporte se envió el 3 de marzo de 2026. Por favor genere y revise el reporte lo antes posible.', en: 'Monthly family report for Ana Torres was due on Apr 3 and has not been sent. Recipient: Pedro Torres (son). Last report was sent on Mar 3, 2026. Please generate and review the report as soon as possible.' } },
]

const AGENDA = [
    { time: '08:00', event: { es: 'Briefing matutino', en: 'Morning Briefing' }, type: 'team', participants: { es: 'Todos los especialistas', en: 'All specialists' }, location: { es: 'Sala de juntas A', en: 'Conference Room A' }, notes: { es: 'Revisar incidentes de la noche, prioridades del día y personal.', en: 'Review overnight incidents, daily priorities, and staffing.' } },
    { time: '09:00', event: { es: 'Sesión de fisioterapia', en: 'Physiotherapy Session' }, type: 'therapy', participants: 'Elena Rodriguez, Carlos Mendez', location: { es: 'Sala de terapia 1', en: 'Therapy Room 1' }, notes: { es: 'Enfoque en ejercicios de equilibrio para Elena. Carlos: reevaluación TUG.', en: 'Focus on balance exercises for Elena. Carlos: TUG reassessment.' } },
    { time: '10:30', event: { es: 'Visita del psicólogo', en: 'Psychologist Visit' }, type: 'therapy', participants: 'María Silva', location: { es: 'Habitación 103', en: 'Room 103' }, notes: { es: 'Sesión de urgencia por empeoramiento del GDS. Evaluar estado de ánimo e ideación suicida.', en: 'Emergency session due to GDS worsening. Assess mood and suicidal ideation.' } },
    { time: '11:00', event: { es: 'Revisión con médico familiar', en: 'Family Doctor Review' }, type: 'review', participants: 'Roberto Diaz, Ana Torres', location: { es: 'Consultorio médico', en: 'Medical Office' }, notes: { es: 'Roberto: seguimiento de presión arterial. Ana: revisión de medicación para insomnio.', en: 'Roberto: BP follow-up. Ana: insomnia medication review.' } },
    { time: '14:00', event: { es: 'Consulta con nutrición', en: 'Nutritionist Consultation' }, type: 'therapy', participants: 'Jorge Navarro', location: { es: 'Consultorio de nutrición', en: 'Nutrition Office' }, notes: { es: 'Revisar adherencia al plan de alimentación y ajustar ingesta calórica.', en: 'Review diet plan adherence and adjust caloric intake.' } },
    { time: '15:30', event: { es: 'Evaluación geriátrica S8', en: 'Geriatrician W8 Eval' }, type: 'review', participants: 'Carlos Mendez', location: { es: 'Consultorio médico', en: 'Medical Office' }, notes: { es: 'Evaluación integral de punto medio (semana 8). Se requieren todos los reportes de especialistas.', en: 'Week 8 midpoint integral evaluation. All specialist reports needed.' } },
]

const INITIAL_FAMILY_REPORTS = [
    { resident: 'Elena Rodriguez', status: 'delivered', dueDate: 'Mar 28', sentTo: 'Sofia Rodriguez', lastSent: 'Mar 28, 2026' },
    { resident: 'Carlos Mendez', status: 'in-draft', dueDate: 'Apr 5', sentTo: 'Luis Mendez', lastSent: 'Feb 28, 2026' },
    { resident: 'María Silva', status: 'due', dueDate: 'Apr 2', sentTo: 'Ana Silva', lastSent: 'Feb 25, 2026' },
    { resident: 'Jorge Navarro', status: 'delivered', dueDate: 'Mar 30', sentTo: 'Marta Navarro', lastSent: 'Mar 30, 2026' },
    { resident: 'Ana Torres', status: 'due', dueDate: 'Apr 3', sentTo: 'Pedro Torres', lastSent: 'Mar 3, 2026' },
    { resident: 'Isabel Moreno', status: 'in-draft', dueDate: 'Apr 6', sentTo: 'Juan Moreno', lastSent: 'Mar 6, 2026' },
]

const TREND_DATA = [
    { week: 'W1', barthel: 62, gds: 12 },
    { week: 'W2', barthel: 63, gds: 12 },
    { week: 'W4', barthel: 65, gds: 11 },
    { week: 'W6', barthel: 66, gds: 10 },
    { week: 'W8', barthel: 68, gds: 9 },
    { week: 'W10', barthel: 70, gds: 9 },
    { week: 'W12', barthel: 71, gds: 8 },
    { week: 'W14', barthel: 73, gds: 7 },
    { week: 'W16', barthel: 74, gds: 7 },
]

// -- HELPERS --
const STATUS_CONFIG = {
    stable: { label: { es: 'Estable', en: 'Stable' }, color: 'bg-emerald-500', textColor: 'text-emerald-700', bgColor: 'bg-emerald-500/10 border border-emerald-500/20' },
    monitor: { label: { es: 'Monitoreo', en: 'Monitor' }, color: 'bg-amber-500', textColor: 'text-amber-700', bgColor: 'bg-amber-500/10 border border-amber-500/20' },
    urgent: { label: { es: 'Urgente', en: 'Urgent' }, color: 'bg-red-500', textColor: 'text-red-700', bgColor: 'bg-red-500/10 border border-red-500/20' },
}

const SEVERITY_CONFIG = {
    critical: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-500/10', border: 'border-red-500/20' },
    warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    info: { icon: Info, color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
}

const REPORT_STATUS = {
    delivered: { label: { es: 'Entregado', en: 'Delivered' }, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-500/10 border border-emerald-500/20' },
    'in-draft': { label: { es: 'En borrador', en: 'In Draft' }, icon: ClipboardList, color: 'text-blue-600', bg: 'bg-blue-500/10 border border-blue-500/20' },
    due: { label: { es: 'Pendiente', en: 'Due' }, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-500/10 border border-amber-500/20' },
}

const AGENDA_TYPE_CONFIG = {
    team: { bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', text: 'text-indigo-700', label: { es: 'Equipo', en: 'Team' } },
    therapy: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-700', label: { es: 'Terapia', en: 'Therapy' } },
    review: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-700', label: { es: 'Revisión', en: 'Review' } },
}

// -- MAIN COMPONENT --
const BRIEFING_STORAGE_KEY = 'longevai-briefing-history'

function loadBriefingHistory() {
    try {
        const data = localStorage.getItem(BRIEFING_STORAGE_KEY)
        return data ? JSON.parse(data) : []
    } catch { return [] }
}

const BRIEFING_DRAFT_KEY = 'longevai-briefing-draft'

function saveBriefingHistory(history) {
    localStorage.setItem(BRIEFING_STORAGE_KEY, JSON.stringify(history))
}

function saveBriefingDraft(notes) {
    localStorage.setItem(BRIEFING_DRAFT_KEY, JSON.stringify(notes))
}

function loadBriefingDraft() {
    try {
        const data = localStorage.getItem(BRIEFING_DRAFT_KEY)
        return data ? JSON.parse(data) : { clinical: '', nutrition: '', emotional: '', operational: '' }
    } catch { return { clinical: '', nutrition: '', emotional: '', operational: '' } }
}

export default function GerontologistDashboard() {
  const { t, lang } = useLanguage()
  const { overview } = useOverview()
  const useLive = flags.api.alerts && !flags.demoMode
  const sessionsLive = flags.api.sessions && !flags.demoMode
  const { sessions: todayAgenda } = useTodayAgenda(sessionsLive)
  const alertNotifs = useAlertNotifications(useLive)
    const dateLocale = lang === 'es' ? 'es-MX' : 'en-US'
    const [activeSection, setActiveSection] = useState('residents')
    const [briefingNotes, setBriefingNotes] = useState(() => loadBriefingDraft())
    const [briefingSubmitted, setBriefingSubmitted] = useState(false)
    const [briefingHistory, setBriefingHistory] = useState(() => loadBriefingHistory())
    const [selectedResident, setSelectedResident] = useState(null)
    const [selectedAlert, setSelectedAlert] = useState(null)
    const [selectedAgendaItem, setSelectedAgendaItem] = useState(null)
    const [selectedReport, setSelectedReport] = useState(null)
    const [familyReports, setFamilyReports] = useState(INITIAL_FAMILY_REPORTS)
    const [filterStatus, setFilterStatus] = useState('all')
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    // Auto-save briefing draft on every keystroke
    useEffect(() => {
        saveBriefingDraft(briefingNotes)
    }, [briefingNotes])

    const todayStats = {
        totalResidents: RESIDENTS.length,
        activeAlerts: ALERTS.filter(a => a.severity === 'critical').length,
        agendaItems: AGENDA.length,
        reportsDue: familyReports.filter(r => r.status === 'due').length,
    }

    const filteredResidents = filterStatus === 'all'
        ? RESIDENTS
        : RESIDENTS.filter(r => r.status === filterStatus)

    const handleBriefingSubmit = () => {
        const hasContent = Object.values(briefingNotes).some(v => v.trim() !== '')
        if (!hasContent) return

        const entry = {
            id: Date.now(),
            date: new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
            time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            notes: { ...briefingNotes }
        }
        const updated = [entry, ...briefingHistory].slice(0, 20)
        setBriefingHistory(updated)
        saveBriefingHistory(updated)
        const emptyNotes = { clinical: '', nutrition: '', emotional: '', operational: '' }
        setBriefingNotes(emptyNotes)
        saveBriefingDraft(emptyNotes)
        setBriefingSubmitted(true)
        setTimeout(() => setBriefingSubmitted(false), 3000)
    }

    const handleDeleteBriefing = (id) => {
        const updated = briefingHistory.filter(b => b.id !== id)
        setBriefingHistory(updated)
        saveBriefingHistory(updated)
    }

    const handleReportSent = (residentName) => {
        const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        setFamilyReports(prev => prev.map(r =>
            r.resident === residentName
                ? { ...r, status: 'delivered', lastSent: today }
                : r
        ))
        setSelectedReport(null)
    }

    return (
        <DashboardShell
            roleId="gerontologist"
            roleTag={t({ es: 'Gerontología -- Clínica principal', en: 'Gerontologist -- Lead Clinician' })}
            title={t({ es: 'Vista general de residentes', en: 'Master Resident Overview' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={useLive ? alertNotifs : ALERTS.map(a => ({ ...a, message: t(a.message), area: t(a.area), time: t(a.time) }))}
        >
            {/* Date Bar + Briefing Status */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(dateLocale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-muted">Briefing:</span>
                        {briefingHistory.length > 0 && briefingHistory[0].date === new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
                            ? <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t({ es: 'Enviado', en: 'Sent' })}</span>
                            : <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20 flex items-center gap-1"><Clock className="w-3 h-3" />{t({ es: 'Pendiente', en: 'Pending' })}</span>
                        }
                    </div>
                    <button
                        onClick={() => setActiveSection('profile')}
                        className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-full"
                    >
                        <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                            <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                        </div>
                        <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                    </button>
                </div>
            </div>

            {/* Summary Bar -- always visible */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <SummaryCard icon={Users} label={t({ es: 'Residentes activos', en: 'Active Residents' })} value={useLive ? overview.residents.total : todayStats.totalResidents} color="text-brand-accent" onClick={() => setActiveSection('residents')} />
                <SummaryCard icon={AlertTriangle} label={t({ es: 'Alertas críticas', en: 'Critical Alerts' })} value={useLive ? overview.alerts.bySeverity.CRITICAL : todayStats.activeAlerts} color="text-red-500" onClick={() => setActiveSection('alerts')} />
                <SummaryCard icon={Calendar} label={t({ es: 'Agenda de hoy', en: "Today's Agenda" })} value={(sessionsLive ? todayAgenda.length : todayStats.agendaItems) + ' ' + t({ es: 'eventos', en: 'items' })} color="text-brand-primary" onClick={() => setActiveSection('agenda')} />
                <SummaryCard icon={Mail} label={t({ es: 'Reportes pendientes', en: 'Reports Due' })} value={todayStats.reportsDue} color="text-amber-500" onClick={() => setActiveSection('family-reports')} />
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 flex-wrap mb-6">
                <span className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mr-1">{t({ es: 'Acciones rápidas:', en: 'Quick Actions:' })}</span>
                <button onClick={() => setActiveSection('briefing')} className="flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 glass-btn text-brand-dark">
                    <ClipboardList className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Briefing matutino', en: 'Morning Briefing' })}
                </button>
                <button onClick={() => { setFilterStatus('urgent'); setActiveSection('residents') }} className="flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 hover:shadow-glass-sm transition-all">
                    <AlertTriangle className="w-3.5 h-3.5" /> {t({ es: 'Ver residentes urgentes', en: 'View Urgent Residents' })}
                </button>
                <button onClick={() => setActiveSection('family-reports')} className="flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 hover:shadow-glass-sm transition-all">
                    <FilePlus className="w-3.5 h-3.5" /> {t({ es: 'Generar reporte', en: 'Generate Report' })}
                </button>
                <button onClick={() => setActiveSection('trends')} className="flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 glass-btn text-brand-dark">
                    <TrendingUp className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Tendencias de cohorte', en: 'Cohort Trends' })}
                </button>
            </div>

            {/* Live facility overview + alerts (real data, A-11) — the gerontologist
                coordinates the whole team, so the shared picture belongs here too. */}
            {useLive && <div className="space-y-6 mb-6"><OverviewPanel /><AlertsPanel /></div>}

            {/* SECTION: Resident Grid */}
            {activeSection === 'residents' && (
                <div className="space-y-6">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-brand-muted uppercase tracking-wider">{t({ es: 'Filtrar:', en: 'Filter:' })}</span>
                        {['all', 'stable', 'monitor', 'urgent'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={'text-xs font-medium px-3 py-1.5 transition-all ' + (filterStatus === status
                                    ? 'btn-primary'
                                    : 'glass-btn text-brand-muted'
                                )}
                            >
                                {status === 'all' ? t({ es: 'Todos', en: 'All' }) : t(STATUS_CONFIG[status].label)}
                                {status !== 'all' && (
                                    <span className="ml-1.5 text-[10px] opacity-70">
                                        ({RESIDENTS.filter(r => r.status === status).length})
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    <SectionCard title={t({ es: 'Cuadro de residentes', en: 'Resident Grid' })} icon={Users} subtitle={t({ es: 'Estado tipo semáforo', en: 'Traffic light status' }) + ' -- ' + filteredResidents.length + ' ' + t({ es: 'residentes', en: 'residents' })}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {filteredResidents.map(r => {
                                const st = STATUS_CONFIG[r.status]
                                return (
                                    <div
                                        key={r.id}
                                        onClick={() => setSelectedResident(r)}
                                        className={'flex items-start gap-3 p-3 cursor-pointer glass-hover ' + (r.status === 'urgent' ? 'rounded-2xl border border-red-500/20 bg-red-500/10' : 'glass-panel')}
                                    >
                                        <div className="flex-shrink-0 mt-1">
                                            <Circle className={'w-3 h-3 fill-current ' + st.color + ' ' + st.textColor} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-sm text-brand-dark">{r.name}</span>
                                                <span className="text-[10px] text-brand-muted">{t({ es: 'Hab', en: 'Rm' })} {r.room}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className={'text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ' + st.bgColor + ' ' + st.textColor}>{t(st.label)}</span>
                                                <span className="text-[10px] text-brand-muted">{t({ es: 'Semana', en: 'Week' })} {r.week}/16</span>
                                            </div>
                                            <p className="text-xs text-brand-muted mt-1 line-clamp-1">{t(r.lastNote)}</p>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1" />
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* SECTION: Alert Feed */}
            {activeSection === 'alerts' && (
                <SectionCard title={t({ es: 'Feed de alertas multiárea', en: 'Cross-Area Alert Feed' })} icon={AlertTriangle} subtitle={t({ es: 'Ordenadas por gravedad', en: 'Sorted by severity' })}>
                    <div className="space-y-2">
                        {ALERTS.map(a => {
                            const cfg = SEVERITY_CONFIG[a.severity]
                            const Icon = cfg.icon
                            return (
                                <div
                                    key={a.id}
                                    onClick={() => setSelectedAlert(a)}
                                    className={'flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer glass-hover ' + cfg.border + ' ' + cfg.bg}
                                >
                                    <Icon className={'w-4 h-4 mt-0.5 flex-shrink-0 ' + cfg.color} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium text-brand-dark">{t(a.message)}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[10px] text-brand-muted">{t(a.area)}</span>
                                            <span className="text-[10px] text-brand-muted">{t(a.time)}</span>
                                        </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* SECTION: Today's Agenda */}
            {activeSection === 'agenda' && sessionsLive && <AgendaPanel />}
            {activeSection === 'agenda' && !sessionsLive && (
                <SectionCard title={t({ es: 'Agenda de hoy', en: "Today's Agenda" })} icon={Calendar} subtitle={t({ es: 'Horario de personal y residentes', en: 'Staff + resident schedule' })}>
                    <div className="space-y-2">
                        {AGENDA.map((a, i) => {
                            const typeCfg = AGENDA_TYPE_CONFIG[a.type] || AGENDA_TYPE_CONFIG.team
                            return (
                                <div
                                    key={i}
                                    onClick={() => setSelectedAgendaItem(a)}
                                    className={'flex items-center gap-3 p-3 rounded-2xl border cursor-pointer glass-hover ' + typeCfg.bg + ' ' + typeCfg.border}
                                >
                                    <span className="text-xs font-mono font-semibold text-brand-primary w-12 flex-shrink-0">{a.time}</span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-brand-dark">{t(a.event)}</p>
                                        <p className="text-[11px] text-brand-muted truncate">{t(a.participants)}</p>
                                    </div>
                                    <span className={'text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ' + typeCfg.text}>{t(typeCfg.label)}</span>
                                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* SECTION: Family Reports */}
            {activeSection === 'family-reports' && (
                <SectionCard title={t({ es: 'Cola de reportes familiares', en: 'Family Report Queue' })} icon={Mail} subtitle={t({ es: 'Estado de reportes mensuales', en: 'Monthly reports status' })}>
                    <div className="space-y-2">
                        {familyReports.map((r, i) => {
                            const st = REPORT_STATUS[r.status]
                            const StIcon = st.icon
                            return (
                                <div key={i} className="flex items-center gap-3 p-3 glass-panel hover:shadow-glass transition-shadow">
                                    <div className={'w-8 h-8 rounded-xl flex items-center justify-center ' + st.bg}>
                                        <StIcon className={'w-4 h-4 ' + st.color} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-brand-dark truncate">{r.resident}</p>
                                        <p className="text-[11px] text-brand-muted">{t({ es: 'Vence', en: 'Due' })}: {r.dueDate} -- {t({ es: 'Enviado a', en: 'Sent to' })}: {r.sentTo}</p>
                                    </div>
                                    <span className={'text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ' + st.bg + ' ' + st.color}>{t(st.label)}</span>
                                    {r.status === 'due' && (
                                        <button
                                            onClick={() => setSelectedReport({ ...r, mode: 'generate' })}
                                            className="ml-2 btn-primary text-[10px] font-semibold px-3 py-1"
                                        >
                                            {t({ es: 'Generar', en: 'Generate' })}
                                        </button>
                                    )}
                                    {r.status === 'in-draft' && (
                                        <button
                                            onClick={() => setSelectedReport({ ...r, mode: 'edit' })}
                                            className="ml-2 text-[10px] font-semibold px-3 py-1 rounded-xl bg-blue-500 text-white shadow-lg shadow-blue-500/25 hover:bg-blue-600 transition-colors"
                                        >
                                            {t({ es: 'Editar borrador', en: 'Edit Draft' })}
                                        </button>
                                    )}
                                    {r.status === 'delivered' && (
                                        <button
                                            onClick={() => setSelectedReport({ ...r, mode: 'view' })}
                                            className="ml-2 text-[10px] font-semibold px-3 py-1 rounded-xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 hover:bg-emerald-600 transition-colors"
                                        >
                                            {t({ es: 'Ver', en: 'View' })}
                                        </button>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* SECTION: Cohort Trends */}
            {activeSection === 'trends' && (
                <SectionCard title={t({ es: 'Gráficas de tendencias de cohorte', en: 'Cohort Trend Charts' })} icon={TrendingUp} subtitle={t({ es: 'Promedios de Barthel y GDS en la cohorte', en: 'Barthel & GDS averages across cohort' })}>
                    <div className="flex gap-2 mb-3 flex-wrap">
                        <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {t({ es: 'Por debajo de lo esperado: Barthel S1-S4', en: 'Below expected: W1-W4 Barthel' })}</span>
                        <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {t({ es: 'Por encima de lo esperado: Barthel S14-S16', en: 'Above expected: W14-W16 Barthel' })}</span>
                    </div>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={TREND_DATA} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <ReferenceLine y={65} stroke="#ef4444" strokeDasharray="4 4" label={{ value: t({ es: 'Barthel mínimo esperado', en: 'Barthel Min Expected' }), position: 'insideTopLeft', fontSize: 10, fill: '#ef4444' }} />
                                <ReferenceLine y={10} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: t({ es: 'Umbral de riesgo GDS', en: 'GDS Risk Threshold' }), position: 'insideBottomLeft', fontSize: 10, fill: '#f59e0b' }} />
                                <Line type="monotone" dataKey="barthel" stroke="#8B3FD9" strokeWidth={2} dot={({ cx, cy, payload }) => {
                                    const isOutlier = payload.barthel < 65 || payload.barthel > 73
                                    return <circle cx={cx} cy={cy} r={isOutlier ? 5 : 3} fill={isOutlier ? (payload.barthel < 65 ? '#ef4444' : '#10b981') : '#8B3FD9'} stroke={isOutlier ? '#fff' : 'none'} strokeWidth={isOutlier ? 2 : 0} />
                                }} name={t({ es: 'Barthel prom.', en: 'Barthel Avg' })} />
                                <Line type="monotone" dataKey="gds" stroke="#2FD4C6" strokeWidth={2} dot={({ cx, cy, payload }) => {
                                    const isOutlier = payload.gds >= 10
                                    return <circle cx={cx} cy={cy} r={isOutlier ? 5 : 3} fill={isOutlier ? '#f59e0b' : '#2FD4C6'} stroke={isOutlier ? '#fff' : 'none'} strokeWidth={isOutlier ? 2 : 0} />
                                }} name={t({ es: 'GDS prom.', en: 'GDS Avg' })} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                        <div className="glass-panel p-4">
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Índice de Barthel (prom.)', en: 'Barthel Index (Avg)' })}</p>
                            <p className="text-2xl font-bold font-display text-violeta-txt">74</p>
                            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
                                <TrendingUp className="w-3 h-3" /> {t({ es: '+12 pts desde la línea base', en: '+12 pts from baseline' })}
                            </p>
                        </div>
                        <div className="glass-panel p-4">
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Puntaje GDS (prom.)', en: 'GDS Score (Avg)' })}</p>
                            <p className="text-2xl font-bold font-display text-turquesa-txt">7</p>
                            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
                                <TrendingUp className="w-3 h-3" /> {t({ es: '-5 pts (mejoría)', en: '-5 pts (improved)' })}
                            </p>
                        </div>
                    </div>
                </SectionCard>
            )}

            {/* SECTION: Morning Briefing */}
            {activeSection === 'briefing' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Formulario de briefing matutino', en: 'Morning Briefing Entry Form' })} icon={ClipboardList} subtitle={t({ es: 'Sincronización diaria del equipo -- cada área ingresa sus novedades clave', en: 'Daily team sync -- each area enters key updates' })}>
                        {briefingSubmitted && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <span className="text-sm font-medium text-emerald-700">{t({ es: 'Briefing guardado y enviado correctamente', en: 'Briefing saved and submitted successfully' })}</span>
                            </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                { key: 'clinical', label: { es: 'Actualización clínica', en: 'Clinical Update' } },
                                { key: 'nutrition', label: { es: 'Actualización de nutrición', en: 'Nutrition Update' } },
                                { key: 'emotional', label: { es: 'Emocional / psicológico', en: 'Emotional / Psychological' } },
                                { key: 'operational', label: { es: 'Operativo / enfermería', en: 'Operational / Nursing' } },
                            ].map(f => (
                                <div key={f.key}>
                                    <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">{t(f.label)}</label>
                                    <textarea
                                        rows={4}
                                        value={briefingNotes[f.key]}
                                        onChange={e => setBriefingNotes({ ...briefingNotes, [f.key]: e.target.value })}
                                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                                        placeholder={t({ es: 'Escribe las notas de ' + f.label.es.toLowerCase() + '...', en: 'Enter ' + f.label.en.toLowerCase() + ' notes...' })}
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end mt-4">
                            <button
                                onClick={handleBriefingSubmit}
                                className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
                            >
                                <Send className="w-4 h-4" /> {t({ es: 'Enviar briefing', en: 'Submit Briefing' })}
                            </button>
                        </div>
                    </SectionCard>

                    {/* Briefing History */}
                    {briefingHistory.length > 0 && (
                        <SectionCard title={t({ es: 'Historial de briefings', en: 'Briefing History' })} icon={FileText} subtitle={t({ es: `Últimos ${briefingHistory.length} envíos guardados localmente`, en: `Last ${briefingHistory.length} submissions stored locally` })}>
                            <div className="space-y-3">
                                {briefingHistory.map(entry => (
                                    <div key={entry.id} className="glass-panel p-4">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-3.5 h-3.5 text-brand-muted" />
                                                <span className="text-xs font-semibold text-brand-dark">{entry.date}</span>
                                                <span className="text-[10px] text-brand-muted">{entry.time}</span>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteBriefing(entry.id)}
                                                className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                                title={t({ es: 'Eliminar este briefing', en: 'Delete this briefing' })}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {[
                                                { key: 'clinical', label: { es: 'Clínico', en: 'Clinical' } },
                                                { key: 'nutrition', label: { es: 'Nutrición', en: 'Nutrition' } },
                                                { key: 'emotional', label: { es: 'Emocional', en: 'Emotional' } },
                                                { key: 'operational', label: { es: 'Operativo', en: 'Operational' } },
                                            ].map(f => entry.notes[f.key] ? (
                                                <div key={f.key} className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(f.label)}</p>
                                                    <p className="text-xs text-brand-dark line-clamp-2">{entry.notes[f.key]}</p>
                                                </div>
                                            ) : null)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </SectionCard>
                    )}
                </div>
            )}

            {/* SECTION: My Profile */}
            {activeSection === 'profile' && (
                <div className="space-y-6">
                    {/* Profile Card */}
                    <div className="glass-card overflow-hidden">
                        <div className="bg-gradient-to-r from-brand-primary/10 via-brand-accent/5 to-transparent px-6 py-5 border-b hairline">
                            <div className="flex items-start gap-4">
                                <div className="w-16 h-16 rounded-2xl bg-brand-primary/10 border-2 border-brand-primary/20 flex items-center justify-center flex-shrink-0">
                                    <UserCircle className="w-8 h-8 text-brand-primary" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-xl font-bold text-brand-dark">{profile.name}</h3>
                                    <p className="text-sm text-brand-accent font-medium">{profile.title}</p>
                                    <p className="text-xs text-brand-muted mt-1">{profile.institution}</p>
                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20">{profile.license}</span>
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Briefcase className="w-3 h-3" /> {profile.yearsExperience} {t({ es: 'años de experiencia', en: 'years experience' })}</span>
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Users className="w-3 h-3" /> {profile.residentsManaged} {t({ es: 'residentes', en: 'residents' })}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setEditingProfile(true)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn text-brand-dark"
                                >
                                    <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar perfil', en: 'Edit Profile' })}
                                </button>
                            </div>
                        </div>
                        <div className="p-6">
                            <p className="text-sm text-brand-dark leading-relaxed mb-5">{profile.bio}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <ProfileField icon={GraduationCap} label={t({ es: 'Formación', en: 'Education' })} value={profile.education} />
                                <ProfileField icon={FileText} label={t({ es: 'Certificaciones', en: 'Certifications' })} value={profile.certifications} />
                                <ProfileField icon={Mail} label={t({ es: 'Correo', en: 'Email' })} value={profile.email} />
                                <ProfileField icon={Phone} label={t({ es: 'Teléfono', en: 'Phone' })} value={profile.phone} />
                                <ProfileField icon={Building2} label={t({ es: 'Oficina', en: 'Office' })} value={profile.office} />
                                <ProfileField icon={Globe} label={t({ es: 'Especialización', en: 'Specialization' })} value={profile.specialization} />
                                <ProfileField icon={Clock} label={t({ es: 'Turno', en: 'Shift' })} value={profile.shiftStart + ' -- ' + profile.shiftEnd} />
                                <ProfileField icon={Activity} label={t({ es: 'Estado', en: 'Status' })} value={t({ es: 'En turno', en: 'On Shift' })} valueColor="text-emerald-600" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: Edit Profile */}
            {editingProfile && (
                <Modal onClose={() => setEditingProfile(false)}>
                    <ProfileEditModal profile={profile} onClose={() => setEditingProfile(false)} onSave={(updated) => {
                        setProfile(updated)
                        saveProfile(updated)
                        setEditingProfile(false)
                    }} />
                </Modal>
            )}

            {/* MODAL: Resident Detail */}
            {selectedResident && (
                <Modal onClose={() => setSelectedResident(null)}>
                    <ResidentDetailModal resident={selectedResident} onClose={() => setSelectedResident(null)} />
                </Modal>
            )}

            {/* MODAL: Alert Detail */}
            {selectedAlert && (
                <Modal onClose={() => setSelectedAlert(null)}>
                    <AlertDetailModal alert={selectedAlert} onClose={() => setSelectedAlert(null)} onViewResident={(name) => {
                        const resident = RESIDENTS.find(r => r.name === name)
                        if (resident) {
                            setSelectedAlert(null)
                            setSelectedResident(resident)
                        }
                    }} />
                </Modal>
            )}

            {/* MODAL: Agenda Item Detail */}
            {selectedAgendaItem && (
                <Modal onClose={() => setSelectedAgendaItem(null)}>
                    <AgendaDetailModal item={selectedAgendaItem} onClose={() => setSelectedAgendaItem(null)} />
                </Modal>
            )}

            {/* MODAL: Family Report */}
            {selectedReport && (
                <Modal onClose={() => setSelectedReport(null)}>
                    <FamilyReportModal report={selectedReport} onClose={() => setSelectedReport(null)} onSend={handleReportSent} />
                </Modal>
            )}
        </DashboardShell>
    )
}

// -- SUB-COMPONENTS --
function SummaryCard({ icon: Icon, label, value, color, onClick }) {
    return (
        <div
            onClick={onClick}
            className="glass-card glass-hover p-4 flex items-center gap-3 cursor-pointer"
        >
            <div className="w-10 h-10 rounded-xl bg-white/50 border border-white/60 flex items-center justify-center">
                <Icon className={'w-5 h-5 ' + color} />
            </div>
            <div>
                <p className="text-2xl font-bold font-display text-brand-dark">{value}</p>
                <p className="text-xs text-brand-muted">{label}</p>
            </div>
        </div>
    )
}

function SectionCard({ title, icon: Icon, subtitle, children }) {
    return (
        <div className="glass-card overflow-hidden">
            <div className="px-5 py-4 border-b hairline flex items-center gap-3">
                <Icon className="w-5 h-5 text-brand-accent" />
                <div>
                    <h3 className="text-sm font-semibold text-brand-dark">{title}</h3>
                    {subtitle && <p className="text-[11px] text-brand-muted">{subtitle}</p>}
                </div>
            </div>
            <div className="p-5">
                {children}
            </div>
        </div>
    )
}

function Modal({ onClose, children }) {
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-brand-dark/30 backdrop-blur-sm" />
            <div
                className="relative glass-modal w-full max-w-lg max-h-[85vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
                style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}
            >
                {children}
            </div>
        </div>
    )
}

function ResidentDetailModal({ resident, onClose }) {
    const { t } = useLanguage()
    const st = STATUS_CONFIG[resident.status]
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={'w-10 h-10 rounded-full flex items-center justify-center ' + st.bgColor}>
                        <User className={'w-5 h-5 ' + st.textColor} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-brand-dark">{resident.name}</h3>
                        <p className="text-xs text-brand-muted">{t({ es: 'Habitación', en: 'Room' })} {resident.room} -- {t({ es: 'Edad', en: 'Age' })} {resident.age}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-black/[0.05] transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={'text-xs font-semibold uppercase px-2 py-0.5 rounded-full ' + st.bgColor + ' ' + st.textColor}>{t(st.label)}</span>
                    <span className="text-xs text-brand-muted">{t({ es: 'Semana', en: 'Week' })} {resident.week}/16</span>
                    <div className="flex-1 bg-black/[0.06] rounded-full h-1.5 ml-2">
                        <div className="bg-brand-primary h-1.5 rounded-full" style={{ width: ((resident.week / 16) * 100) + '%' }} />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={Calendar} label={t({ es: 'Ingreso', en: 'Admitted' })} value={resident.admission} />
                    <InfoRow icon={Activity} label={t({ es: 'Médico', en: 'Doctor' })} value={resident.doctor} />
                    <InfoRow icon={Phone} label={t({ es: 'Contacto', en: 'Contact' })} value={t(resident.contact)} />
                    <InfoRow icon={MapPin} label={t({ es: 'Teléfono', en: 'Phone' })} value={resident.phone} />
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Condiciones', en: 'Conditions' })}</p>
                    <div className="flex flex-wrap gap-1.5">
                        {resident.conditions.map((c, i) => (
                            <span key={i} className="text-[11px] font-medium px-2.5 py-1 glass-chip text-brand-dark">{t(c)}</span>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Última nota', en: 'Latest Note' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark">{t(resident.lastNote)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function AlertDetailModal({ alert, onClose, onViewResident }) {
    const { t } = useLanguage()
    const cfg = SEVERITY_CONFIG[alert.severity]
    const Icon = cfg.icon
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + cfg.bg + ' ' + cfg.border}>
                <div className="flex items-center gap-3">
                    <Icon className={'w-5 h-5 ' + cfg.color} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Alerta', en: 'Alert' })}: {t(alert.area)}</h3>
                        <p className="text-[11px] text-brand-muted">{t(alert.time)} -- {alert.resident}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Resumen', en: 'Summary' })}</p>
                    <p className="text-sm font-medium text-brand-dark">{t(alert.message)}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Detalle', en: 'Detail' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(alert.detail)}</p>
                    </div>
                </div>
                {onViewResident && alert.resident && (
                    <button
                        onClick={() => onViewResident(alert.resident)}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 glass-btn text-brand-dark text-sm font-medium mb-2"
                    >
                        <ExternalLink className="w-4 h-4 text-brand-accent" /> {t({ es: `Ver perfil de ${alert.resident}`, en: `View ${alert.resident}'s Profile` })}
                    </button>
                )}
                <div className="flex gap-2">
                    <button className="btn-primary flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold">
                        <CheckCircle2 className="w-4 h-4" /> {t({ es: 'Confirmar', en: 'Acknowledge' })}
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 glass-btn text-brand-dark text-sm font-semibold">
                        <FileText className="w-4 h-4" /> {t({ es: 'Agregar nota', en: 'Add Note' })}
                    </button>
                </div>
            </div>
        </div>
    )
}

function AgendaDetailModal({ item, onClose }) {
    const { t } = useLanguage()
    const typeCfg = AGENDA_TYPE_CONFIG[item.type] || AGENDA_TYPE_CONFIG.team
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + typeCfg.bg + ' ' + typeCfg.border}>
                <div className="flex items-center gap-3">
                    <Calendar className={'w-5 h-5 ' + typeCfg.text} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(item.event)}</h3>
                        <p className="text-[11px] text-brand-muted">{item.time} -- {t(typeCfg.label)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={Clock} label={t({ es: 'Hora', en: 'Time' })} value={item.time} />
                    <InfoRow icon={MapPin} label={t({ es: 'Ubicación', en: 'Location' })} value={t(item.location)} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Participantes', en: 'Participants' })}</p>
                    <p className="text-sm text-brand-dark">{t(item.participants)}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas', en: 'Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(item.notes)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function InfoRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border border-white/60">
            <Icon className="w-3.5 h-3.5 text-brand-muted flex-shrink-0" />
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{label}</p>
                <p className="text-xs font-medium text-brand-dark truncate">{value}</p>
            </div>
        </div>
    )
}

const REPORT_TEMPLATES = {
    'Elena Rodriguez': { es: 'Elena continúa mostrando una evolución positiva en todos los ámbitos. Sus signos vitales se mantienen estables, su apetito ha mejorado y participa activamente en actividades grupales. Índice de Barthel: 72 (subió desde 65 al ingreso). GDS: 7 (mejoró desde 10). Fisioterapia: tiempo TUG 13 s, SPPB 9/12. Estado nutricional: IMC 23.8, adherencia a comidas 92%.', en: 'Elena continues to show positive progress across all domains. Her vital signs remain stable, appetite has improved, and she actively participates in group activities. Barthel Index: 72 (up from 65 at intake). GDS: 7 (improved from 10). Physiotherapy: TUG time 13s, SPPB 9/12. Nutritional status: BMI 23.8, meal adherence 92%.' },
    'Carlos Mendez': { es: 'Carlos se encuentra en el punto medio de la semana 8. Aunque su función física ha mejorado, una reciente disminución en los puntajes de movilidad amerita monitoreo. Índice de Barthel: 66 (ligera baja desde 68). Fisioterapia aumentará la frecuencia de las sesiones. GDS estable en 8. Adherencia nutricional: 85%.', en: 'Carlos is at his Week 8 midpoint. While physical function has improved, a recent decline in mobility scores warrants monitoring. Barthel Index: 66 (slight dip from 68). Physiotherapy is increasing session frequency. GDS stable at 8. Nutritional adherence: 85%.' },
    'María Silva': { es: 'María requiere atención cercana. El GDS empeoró de 8 a 12 en las últimas 3 semanas. Se ha programado una sesión con psicología. La función física se mantiene estable (Barthel 70). Adherencia a comidas: 78%. El equipo de cuidado recomienda una evaluación por psicología y una posible revisión de medicación.', en: 'Maria requires close attention. GDS has worsened from 8 to 12 over the past 3 weeks. A psychology session has been scheduled. Physical function remains stable (Barthel 70). Meal adherence: 78%. The care team recommends a psychologist evaluation and potential medication review.' },
    'Jorge Navarro': { es: 'Jorge se adapta bien a su plan de cuidado en la semana 5. Ha respondido de forma positiva a su nuevo plan de alimentación. IMC: 25.4, adherencia a comidas: 90%. Índice de Barthel: 68. GDS: 6. Sin incidentes que reportar.', en: 'Jorge is adjusting well to his care plan at Week 5. He has responded positively to his new diet plan. BMI: 25.4, meal adherence: 90%. Barthel Index: 68. GDS: 6. No incidents to report.' },
    'Ana Torres': { es: 'Ana avanza de manera constante en la semana 10. Participa con regularidad en musicoterapia y actividades sociales. El GDS mejoró de 9 a 6. La calidad del sueño ha mejorado con el ajuste de medicación. Índice de Barthel: 74.', en: 'Ana is progressing steadily at Week 10. She participates regularly in music therapy and social activities. GDS improved from 9 to 6. Sleep quality has improved with medication adjustment. Barthel Index: 74.' },
    'Isabel Moreno': { es: 'Isabel está completando su ciclo de 16 semanas. Mejoría general en todos los ámbitos. Índice de Barthel: 78 (desde 62 al ingreso). GDS: 5 (desde 11). EPOC bien controlada con la medicación actual. Se recomienda hablar con la familia sobre la renovación del ciclo.', en: 'Isabel is completing her 16-week cycle. Overall improvement across all domains. Barthel Index: 78 (from 62 at intake). GDS: 5 (from 11). COPD managed well with current medication. Recommending cycle renewal discussion with family.' },
}

function FamilyReportModal({ report, onClose, onSend }) {
    const { t } = useLanguage()
    const isEditable = report.mode === 'edit' || report.mode === 'generate'
    const modeConfig = {
        generate: { title: { es: 'Generar reporte', en: 'Generate Report' }, icon: FileText, color: 'text-brand-primary', bg: 'bg-brand-primary/10' },
        edit: { title: { es: 'Editar borrador de reporte', en: 'Edit Draft Report' }, icon: Edit3, color: 'text-blue-600', bg: 'bg-blue-500/10' },
        view: { title: { es: 'Ver reporte entregado', en: 'View Delivered Report' }, icon: Eye, color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
    }
    const cfg = modeConfig[report.mode]
    const Icon = cfg.icon
    const template = REPORT_TEMPLATES[report.resident]
        ? t(REPORT_TEMPLATES[report.resident])
        : t({ es: 'No hay contenido de reporte disponible para este residente.', en: 'No report content available for this resident.' })
    const [content, setContent] = useState(template)
    const [saved, setSaved] = useState(false)
    const [sent, setSent] = useState(false)

    const handleSave = () => {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
    }

    const handleSend = () => {
        setSent(true)
        setTimeout(() => {
            onSend?.(report.resident)
        }, 1500)
    }

    return (
        <div>
            <div className={'px-6 py-4 border-b hairline flex items-center justify-between ' + cfg.bg}>
                <div className="flex items-center gap-3">
                    <Icon className={'w-5 h-5 ' + cfg.color} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(cfg.title)}</h3>
                        <p className="text-[11px] text-brand-muted">{report.resident} -- {t({ es: 'Vence', en: 'Due' })}: {report.dueDate}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={User} label={t({ es: 'Destinatario', en: 'Recipient' })} value={report.sentTo} />
                    <InfoRow icon={Calendar} label={t({ es: 'Fecha límite', en: 'Due Date' })} value={report.dueDate} />
                </div>

                {saved && !sent && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-sm font-medium text-emerald-700">{t({ es: 'Reporte guardado correctamente', en: 'Report saved successfully' })}</span>
                    </div>
                )}

                {sent && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-sm font-medium text-emerald-700">{t({ es: 'Reporte enviado a', en: 'Report sent to' })} {report.sentTo}!</span>
                    </div>
                )}

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Contenido del reporte', en: 'Report Content' })}</p>
                    {isEditable && !sent ? (
                        <textarea
                            rows={10}
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark leading-relaxed"
                        />
                    ) : (
                        <div className="p-4 rounded-xl bg-white/40 border border-white/60">
                            <p className="text-sm text-brand-dark leading-relaxed">{content}</p>
                        </div>
                    )}
                </div>

                {isEditable && !sent && (
                    <div className="flex gap-2">
                        <button
                            onClick={handleSave}
                            className="btn-primary flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
                        >
                            <Save className="w-4 h-4" /> {t({ es: 'Guardar borrador', en: 'Save Draft' })}
                        </button>
                        <button
                            onClick={handleSend}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-emerald-500/25 hover:bg-emerald-600 transition-colors"
                        >
                            <Send className="w-4 h-4" /> {t({ es: 'Enviar a la familia', en: 'Send to Family' })}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

function ProfileField({ icon: Icon, label, value, valueColor }) {
    return (
        <div className="glass-panel flex items-start gap-2.5 p-3">
            <Icon className="w-4 h-4 text-brand-muted flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{label}</p>
                <p className={'text-xs font-medium mt-0.5 ' + (valueColor || 'text-brand-dark')}>{value}</p>
            </div>
        </div>
    )
}

function ProfileEditModal({ profile, onClose, onSave }) {
    const { t } = useLanguage()
    const [form, setForm] = useState({ ...profile })
    const [, setSaved] = useState(false)

    const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

    const handleSave = () => {
        onSave(form)
        setSaved(true)
    }

    const fields = [
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' },
        { key: 'title', label: { es: 'Cargo / rol', en: 'Title / Role' }, type: 'text' },
        { key: 'license', label: { es: 'Número de licencia', en: 'License Number' }, type: 'text' },
        { key: 'specialization', label: { es: 'Especialización', en: 'Specialization' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' },
        { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'office', label: { es: 'Ubicación de oficina', en: 'Office Location' }, type: 'text' },
        { key: 'institution', label: { es: 'Institución', en: 'Institution' }, type: 'text' },
        { key: 'education', label: { es: 'Formación', en: 'Education' }, type: 'text' },
        { key: 'certifications', label: { es: 'Certificaciones', en: 'Certifications' }, type: 'text' },
        { key: 'shiftStart', label: { es: 'Inicio de turno', en: 'Shift Start' }, type: 'time' },
        { key: 'shiftEnd', label: { es: 'Fin de turno', en: 'Shift End' }, type: 'time' },
    ]

    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between bg-white/40">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar perfil', en: 'Edit Profile' })}</h3>
                        <p className="text-[11px] text-brand-muted">{t({ es: 'Actualiza tu información personal y profesional', en: 'Update your personal and professional information' })}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {fields.map(f => (
                        <div key={f.key}>
                            <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(f.label)}</label>
                            <input
                                type={f.type}
                                value={form[f.key] || ''}
                                onChange={e => update(f.key, e.target.value)}
                                className="w-full px-3 py-2 text-sm glass-input focus:outline-none text-brand-dark"
                            />
                        </div>
                    ))}
                </div>
                <div>
                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Biografía', en: 'Bio' })}</label>
                    <textarea
                        rows={3}
                        value={form.bio || ''}
                        onChange={e => update('bio', e.target.value)}
                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark"
                    />
                </div>
            </div>
            <div className="px-6 py-4 border-t hairline flex justify-end gap-2">
                <button onClick={onClose} className="px-4 py-2 text-sm font-medium glass-btn text-brand-dark">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                <button
                    onClick={handleSave}
                    className="btn-primary flex items-center gap-2 px-5 py-2 text-sm font-semibold"
                >
                    <Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}
                </button>
            </div>
        </div>
    )
}
