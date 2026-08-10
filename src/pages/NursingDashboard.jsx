import { useState, useEffect } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    Cell, PieChart, Pie, Legend
} from 'recharts'
import {
    Clipboard, FileText, UserCheck, AlertTriangle, Users, Stethoscope,
    Clock, CheckCircle2, Circle, ChevronDown, ChevronRight, X,
    Send, Plus, Sunrise, Activity, Heart, Thermometer, Droplets,
    Wind, Shield, ArrowRight, Timer, Bell, Eye, MapPin,
    CalendarDays, CircleAlert, CircleDot, TriangleAlert, Phone,
    ClipboardCheck, CircleCheck, Gauge, ListChecks, BadgeCheck,
    ArrowUpRight, ArrowDownRight, Minus, Info,
    UserCircle, Briefcase, GraduationCap, Mail,
    Building2, Globe, Pencil, Save
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import { useResidents, useLatestVitals, useRecordVital } from '../data/nursing'
import CapturePanel from '../components/forms/CapturePanel'
import { F06 } from '../forms/f06-enfermeria'
import { useRecordMealAdherence } from '../data/meals'
import AlertsPanel from '../components/AlertsPanel'
import OverviewPanel from '../components/OverviewPanel'
import { useAlertNotifications } from '../data/notifications'
import { useIncidents } from '../data/incidents'

/* ================================================================
   REACTIVE LABEL MAPS (keys stay in logic; labels resolved at render)
   ================================================================ */
const INCIDENT_SEVERITY_LABEL = {
    minor: { es: 'Leve', en: 'Minor' },
    moderate: { es: 'Moderado', en: 'Moderate' },
    major: { es: 'Grave', en: 'Major' },
}
const PRIORITY_LABEL = {
    critical: { es: 'Crítica', en: 'Critical' },
    high: { es: 'Alta', en: 'High' },
    medium: { es: 'Media', en: 'Medium' },
}
const INSTRUCTION_FILTER_LABEL = {
    all: { es: 'Todas', en: 'All' },
    pending: { es: 'Pendientes', en: 'Pending' },
    confirmed: { es: 'Confirmadas', en: 'Confirmed' },
    overdue: { es: 'Vencidas', en: 'Overdue' },
}
const STAFF_STATUS_LABEL = {
    'on-duty': { es: 'En turno', en: 'On duty' },
    scheduled: { es: 'Programado', en: 'Scheduled' },
    'off-duty': { es: 'Fuera de turno', en: 'Off duty' },
}

/* ================================================================
   SHIFT CONFIGURATION
   ================================================================ */
const SHIFTS = [
    { id: 'morning', label: { es: 'Matutino', en: 'Morning' }, start: 6, end: 14, color: 'amber' },
    { id: 'afternoon', label: { es: 'Vespertino', en: 'Afternoon' }, start: 14, end: 22, color: 'sky' },
    { id: 'night', label: { es: 'Nocturno', en: 'Night' }, start: 22, end: 6, color: 'indigo' },
]

function getCurrentShift() {
    const h = new Date().getHours()
    if (h >= 6 && h < 14) return SHIFTS[0]
    if (h >= 14 && h < 22) return SHIFTS[1]
    return SHIFTS[2]
}

function useShiftClock() {
    const [now, setNow] = useState(new Date())
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(t)
    }, [])

    const shift = getCurrentShift()
    const h = now.getHours()
    const m = now.getMinutes()
    const currentMin = h * 60 + m

    let shiftStartMin = shift.start * 60
    let shiftEndMin = shift.end * 60
    if (shift.id === 'night') {
        // Night shift wraps around midnight
        if (h >= 22) {
            shiftStartMin = 22 * 60
            shiftEndMin = 30 * 60 // 6:00 next day = 30h
            const elapsed = currentMin - shiftStartMin
            const total = shiftEndMin - shiftStartMin
            const remaining = total - elapsed
            return { now, shift, progress: Math.round((elapsed / total) * 100), remainingMin: remaining }
        } else {
            shiftStartMin = -2 * 60 // 22:00 prev day
            shiftEndMin = 6 * 60
            const elapsed = currentMin - 0 + 2 * 60
            const total = 8 * 60
            const remaining = shiftEndMin - currentMin
            return { now, shift, progress: Math.round((elapsed / total) * 100), remainingMin: remaining }
        }
    }

    const elapsed = currentMin - shiftStartMin
    const total = shiftEndMin - shiftStartMin
    const remaining = total - elapsed

    return { now, shift, progress: Math.min(Math.round((elapsed / total) * 100), 100), remainingMin: remaining }
}

/* ================================================================
   RESIDENTS - ALL FACILITY
   ================================================================ */
const ALL_RESIDENTS = [
    { id: 1, name: 'Elena Rodriguez', room: '101', age: 78, conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Diabetes tipo 2', en: 'Type 2 diabetes' }], status: 'stable', nurse: 'Nurse Garcia' },
    { id: 2, name: 'Carlos Mendez', room: '102', age: 82, conditions: [{ es: 'Osteoartritis', en: 'Osteoarthritis' }, { es: 'Deterioro cognitivo leve', en: 'Mild cognitive impairment' }], status: 'attention', nurse: 'Nurse Garcia' },
    { id: 3, name: 'María Silva', room: '103', age: 85, conditions: [{ es: 'Depresión', en: 'Depression' }, { es: 'Dolor crónico', en: 'Chronic pain' }], status: 'critical', nurse: 'Nurse Garcia' },
    { id: 4, name: 'Jorge Navarro', room: '104', age: 79, conditions: ['EPOC', { es: 'Hipertensión', en: 'Hypertension' }], status: 'stable', nurse: 'Nurse Garcia' },
    { id: 5, name: 'Ana Torres', room: '105', age: 74, conditions: [{ es: 'Diabetes tipo 1', en: 'Type 1 diabetes' }, 'Osteoporosis'], status: 'stable', nurse: 'Nurse Martinez' },
    { id: 6, name: 'Roberto Díaz', room: '106', age: 77, conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Obesidad', en: 'Obesity' }], status: 'attention', nurse: 'Nurse Martinez' },
    { id: 7, name: 'Isabel Moreno', room: '107', age: 81, conditions: [{ es: 'Parkinson (temprano)', en: "Parkinson's (early)" }, { es: 'Ansiedad', en: 'Anxiety' }], status: 'stable', nurse: 'Nurse Martinez' },
    { id: 8, name: 'Fernando Castro', room: '108', age: 88, conditions: [{ es: 'Insuficiencia cardíaca (estable)', en: 'Heart failure (stable)' }, 'Anemia'], status: 'attention', nurse: 'Nurse Martinez' },
    { id: 9, name: 'Carmen Ruiz', room: '109', age: 76, conditions: [{ es: 'Artritis', en: 'Arthritis' }, { es: 'Insomnio', en: 'Insomnia' }], status: 'stable', nurse: 'Nurse Lopez' },
    { id: 10, name: 'Luis Herrera', room: '110', age: 83, conditions: [{ es: 'Demencia (moderada)', en: 'Dementia (moderate)' }, { es: 'Diabetes tipo 2', en: 'Type 2 diabetes' }], status: 'critical', nurse: 'Nurse Lopez' },
]

const STATUS_CONFIG = {
    stable: { label: { es: 'Estable', en: 'Stable' }, bg: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20', dot: 'text-emerald-500' },
    attention: { label: { es: 'Necesita atención', en: 'Needs attention' }, bg: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', dot: 'text-amber-500' },
    critical: { label: { es: 'Vigilancia crítica', en: 'Critical watch' }, bg: 'bg-red-500/10 text-red-700 border border-red-500/20', dot: 'text-red-500' },
}

/* ================================================================
   SHIFT BRIEFING DATA
   ================================================================ */
const BRIEFING_ITEMS = [
    { id: 1, category: 'overnight', icon: Clock, label: { es: 'Evento nocturno', en: 'Overnight Event' }, text: { es: 'Carmen Ruiz (Hab. 109) -- Caída leve a las 22:15. Valorada por enfermería nocturna, sin lesiones. Se aplicó hielo en la rodilla. Ver incidente #INC-041.', en: 'Carmen Ruiz (Rm 109) -- Minor fall at 22:15. Examined by night nurse, no injury. Ice applied to knee. See incident #INC-041.' }, severity: 'warning' },
    { id: 2, category: 'overnight', icon: Clock, label: { es: 'Evento nocturno', en: 'Overnight Event' }, text: { es: 'Roberto Díaz (Hab. 106) -- Sueño inquieto, tocó el timbre 3 veces entre las 01:00 y 03:00. Refirió agruras. Se administró antiácido. Se tranquilizó hacia las 03:30.', en: 'Roberto Diaz (Rm 106) -- Restless sleep, called bell 3x between 01:00-03:00. Complained of heartburn. Antacid given. Settled by 03:30.' }, severity: 'info' },
    { id: 3, category: 'overnight', icon: Clock, label: { es: 'Evento nocturno', en: 'Overnight Event' }, text: { es: 'Luis Herrera (Hab. 110) -- Episodio de deambulación a las 04:15. Encontrado en el pasillo, se le redirigió a su habitación. Tranquilo pero confundido. Se activó la alarma de puerta.', en: 'Luis Herrera (Rm 110) -- Wandering episode at 04:15. Found in hallway, redirected to room. Calm but confused. Door alarm activated.' }, severity: 'warning' },
    { id: 4, category: 'priority', icon: AlertTriangle, label: { es: 'Residente prioritario', en: 'Priority Resident' }, text: { es: 'María Silva (Hab. 103) -- Depresión en aumento. Rechazó la cena de anoche. El psicólogo aumentó las sesiones a 3 por semana. Se requiere monitoreo diario del estado de ánimo.', en: 'Maria Silva (Rm 103) -- Depression worsening. Refused dinner last night. Psychologist increased sessions to 3x/week. Daily mood monitoring required.' }, severity: 'critical' },
    { id: 5, category: 'priority', icon: AlertTriangle, label: { es: 'Residente prioritario', en: 'Priority Resident' }, text: { es: 'Roberto Díaz (Hab. 106) -- Monitoreo de PA cada 4 horas por indicación del Dr. Gomez. Última lectura 148/94 (limítrofe). Reportar si >150/95.', en: 'Roberto Diaz (Rm 106) -- BP monitoring every 4 hours per Dr. Gomez. Last reading 148/94 (borderline). Report if >150/95.' }, severity: 'warning' },
    { id: 6, category: 'priority', icon: AlertTriangle, label: { es: 'Residente prioritario', en: 'Priority Resident' }, text: { es: 'Fernando Castro (Hab. 108) -- Regresaron los nuevos laboratorios de anemia. Hemoglobina 10.2 g/dL. Se inició suplemento de hierro hoy. Vigilar efectos secundarios gastrointestinales.', en: 'Fernando Castro (Rm 108) -- New anemia labs came back. Hemoglobin 10.2 g/dL. Iron supplement started today. Watch for GI side effects.' }, severity: 'warning' },
    { id: 7, category: 'priority', icon: AlertTriangle, label: { es: 'Residente prioritario', en: 'Priority Resident' }, text: { es: 'Luis Herrera (Hab. 110) -- Se espera agitación vespertina (sundowning). Supervisión adicional de 16:00 a 20:00. La familia visita a las 15:00 -- puede ayudar con la ansiedad vespertina.', en: 'Luis Herrera (Rm 110) -- Sundowning expected. Extra supervision 16:00-20:00. Family visiting at 15:00 -- may help with evening anxiety.' }, severity: 'info' },
    { id: 8, category: 'staff', icon: Users, label: { es: 'Nota de personal', en: 'Staff Note' }, text: { es: 'Personal completo hoy. Enf. Garcia cubre las habitaciones 101-104 (Enf. Sanchez de permiso). La estudiante de enfermería Maria Reyes observa en el turno matutino.', en: 'Full staffing today. Nurse Garcia covering Rooms 101-104 (Nurse Sanchez on leave). Student nurse Maria Reyes observing on morning shift.' }, severity: 'info' },
    { id: 9, category: 'staff', icon: Users, label: { es: 'Nota de personal', en: 'Staff Note' }, text: { es: 'Simulacro de incendio programado a las 11:00. Todo el personal debe repasar las rutas de evacuación. Interrupción estimada de 15 minutos.', en: 'Fire drill scheduled for 11:00. All staff to review evacuation routes. Estimated 15-minute disruption.' }, severity: 'info' },
    { id: 10, category: 'task', icon: ListChecks, label: { es: 'Tarea del turno', en: 'Shift Task' }, text: { es: 'Inventario del carro de medicamentos antes de terminar el turno matutino. Verificar el conteo de sustancias controladas con la enfermería nocturna saliente.', en: 'Medication cart inventory due before end of morning shift. Check controlled substances count with outgoing night nurse.' }, severity: 'info' },
]

/* ================================================================
   VITALS DATA (per-resident latest + history)
   ================================================================ */
const VITALS_DATA = {
    1: { bp: '132/82', glucose: 128, temp: 36.4, spo2: 97, hr: 72, pain: 2, bpTrend: 'estable', glucoseTrend: 'down', prevBp: '135/85', prevGlucose: 134, notes: { es: 'Estable. La glucosa va a la baja con los cambios en la dieta.', en: 'Stable. Glucose trending down with dietary changes.' }, lastUpdated: 'Apr 7, 18:00' },
    2: { bp: '128/78', glucose: 98, temp: 36.6, spo2: 96, hr: 68, pain: 5, bpTrend: 'estable', glucoseTrend: 'estable', prevBp: '130/80', prevGlucose: 100, notes: { es: 'Nivel de dolor elevado -- brote de artritis. Día de acuaterapia.', en: 'Pain level elevated -- arthritis flare. Aquatherapy day.' }, lastUpdated: 'Apr 7, 18:00' },
    3: { bp: '118/72', glucose: 92, temp: 36.2, spo2: 98, hr: 64, pain: 6, bpTrend: 'estable', glucoseTrend: 'estable', prevBp: '120/74', prevGlucose: 90, notes: { es: 'Poco apetito. Monitoreo del estado de ánimo en curso. Rechazó los medicamentos de la noche.', en: 'Low appetite. Mood monitoring in progress. Refused evening meds.' }, lastUpdated: 'Apr 7, 18:00' },
    4: { bp: '140/88', glucose: 105, temp: 36.5, spo2: 94, hr: 78, pain: 1, bpTrend: 'up', glucoseTrend: 'estable', prevBp: '136/84', prevGlucose: 102, notes: { es: 'SpO2 en el límite inferior. EPOC -- vigilar de cerca. Usa O2 suplementario por la noche.', en: 'SpO2 at lower limit. COPD -- monitor closely. Using supplemental O2 at night.' }, lastUpdated: 'Apr 7, 18:00' },
    5: { bp: '122/76', glucose: 145, temp: 36.3, spo2: 98, hr: 70, pain: 0, bpTrend: 'estable', glucoseTrend: 'up', prevBp: '120/74', prevGlucose: 132, notes: { es: 'Glucosa ligeramente elevada. Puede requerir ajuste de la dosis de insulina. Se consultó al endocrinólogo.', en: 'Glucose slightly elevated. Insulin dose may need adjustment. Endocrinologist consulted.' }, lastUpdated: 'Apr 7, 18:00' },
    6: { bp: '148/94', glucose: 118, temp: 36.7, spo2: 97, hr: 82, pain: 1, bpTrend: 'up', glucoseTrend: 'estable', prevBp: '142/90', prevGlucose: 120, notes: { es: 'PA limítrofe alta. Indicaciones del Dr. Gomez: monitorear cada 4 h. Reportar si >150/95.', en: 'BP borderline high. Dr. Gomez orders: monitor every 4h. Report if >150/95.' }, lastUpdated: 'Apr 7, 22:00' },
    7: { bp: '126/80', glucose: 95, temp: 36.4, spo2: 97, hr: 66, pain: 2, bpTrend: 'estable', glucoseTrend: 'estable', prevBp: '128/82', prevGlucose: 96, notes: { es: 'Temblor un poco más marcado por las mañanas. Seguimiento con neurología en 2 semanas.', en: 'Tremor slightly more pronounced in mornings. Neuro follow-up in 2 weeks.' }, lastUpdated: 'Apr 7, 18:00' },
    8: { bp: '135/85', glucose: 102, temp: 36.8, spo2: 95, hr: 88, pain: 3, bpTrend: 'estable', glucoseTrend: 'estable', prevBp: '138/86', prevGlucose: 104, notes: { es: 'Frecuencia cardiaca ligeramente elevada pero dentro del rango esperado para insuficiencia cardíaca. Peso estable en 78 kg.', en: 'Heart rate slightly elevated but within expected range for heart failure. Weight stable at 78kg.' }, lastUpdated: 'Apr 7, 18:00' },
    9: { bp: '130/82', glucose: 100, temp: 36.5, spo2: 98, hr: 74, pain: 3, bpTrend: 'estable', glucoseTrend: 'estable', prevBp: '132/84', prevGlucose: 98, notes: { es: 'Caída anoche -- ver reporte de incidente. Sin dolor nuevo. Rodilla revisada -- sin inflamación.', en: 'Fall last night -- see incident report. No new pain. Knee checked -- no swelling.' }, lastUpdated: 'Apr 8, 06:30' },
    10: { bp: '142/88', glucose: 156, temp: 36.6, spo2: 96, hr: 76, pain: 0, bpTrend: 'up', glucoseTrend: 'up', prevBp: '138/86', prevGlucose: 148, notes: { es: 'Glucosa al alza -- apego a la dieta difícil por la demencia. Episodio de deambulación durante la noche.', en: 'Glucose trending up -- dietary compliance difficult due to dementia. Wandering episode overnight.' }, lastUpdated: 'Apr 8, 04:30' },
}

const VITAL_RANGES = {
    glucose: { low: 70, normalLow: 80, normalHigh: 130, high: 160, unit: 'mg/dL' },
    temp: { low: 35.5, normalLow: 36.0, normalHigh: 37.2, high: 38.0, unit: 'C' },
    spo2: { low: 90, normalLow: 95, normalHigh: 100, high: 100, unit: '%' },
    hr: { low: 50, normalLow: 60, normalHigh: 100, high: 120, unit: 'bpm' },
    pain: { low: 0, normalLow: 0, normalHigh: 3, high: 7, unit: '/10' },
}

function vitalStatus(key, value) {
    const r = VITAL_RANGES[key]
    if (!r) return 'normal'
    if (value <= r.low || value >= r.high) return 'critical'
    if (value < r.normalLow || value > r.normalHigh) return 'warning'
    return 'normal'
}

/* ================================================================
   MEAL VALIDATION DATA
   ================================================================ */
const MEALS_TODAY = [
    { residentId: 1, resident: 'Elena Rodriguez', room: '101', meal: 'Desayuno', dish: { es: 'Avena con frutos rojos', en: 'Oatmeal with berries' }, served: true, eaten: 'full', calories: 420, notes: '' },
    { residentId: 2, resident: 'Carlos Mendez', room: '102', meal: 'Desayuno', dish: { es: 'Huevos revueltos, pan tostado', en: 'Scrambled eggs, toast' }, served: true, eaten: 'partial', calories: 280, notes: { es: 'No comió el pan tostado. Dolor mandibular por artritis.', en: 'Left toast uneaten. Jaw pain from arthritis.' } },
    { residentId: 3, resident: 'María Silva', room: '103', meal: 'Desayuno', dish: { es: 'Parfait de yogur', en: 'Yogurt parfait' }, served: true, eaten: 'refused', calories: 0, notes: { es: 'Se negó a ir al comedor. Ánimo muy bajo.', en: 'Refused to come to dining room. Mood very low.' } },
    { residentId: 4, resident: 'Jorge Navarro', room: '104', meal: 'Desayuno', dish: { es: 'Pan tostado con mermelada, té', en: 'Toast with jam, tea' }, served: true, eaten: 'full', calories: 350, notes: '' },
    { residentId: 5, resident: 'Ana Torres', room: '105', meal: 'Desayuno', dish: { es: 'Hotcakes para diabéticos', en: 'Diabetic pancakes' }, served: true, eaten: 'full', calories: 380, notes: '' },
    { residentId: 6, resident: 'Roberto Díaz', room: '106', meal: 'Desayuno', dish: { es: 'En ayuno', en: 'Fasting' }, served: false, eaten: 'n/a', calories: 0, notes: { es: 'En ayuno para análisis de sangre a las 09:00', en: 'Fasting for blood test at 09:00' } },
    { residentId: 7, resident: 'Isabel Moreno', room: '107', meal: 'Desayuno', dish: { es: 'Huevos revueltos suaves', en: 'Soft scrambled eggs' }, served: true, eaten: 'full', calories: 390, notes: '' },
    { residentId: 8, resident: 'Fernando Castro', room: '108', meal: 'Desayuno', dish: { es: 'Avena rica en hierro', en: 'Iron-rich porridge' }, served: true, eaten: 'partial', calories: 260, notes: { es: 'Comió 60%. Refirió náusea leve -- posible efecto secundario del suplemento de hierro.', en: 'Ate 60%. Complained of mild nausea -- possible iron supplement side effect.' } },
    { residentId: 9, resident: 'Carmen Ruiz', room: '109', meal: 'Desayuno', dish: { es: 'Ensalada de frutas, yogur', en: 'Fruit salad, yogurt' }, served: true, eaten: 'full', calories: 310, notes: '' },
    { residentId: 10, resident: 'Luis Herrera', room: '110', meal: 'Desayuno', dish: { es: 'Pan suave, mantequilla, té', en: 'Soft bread, butter, tea' }, served: true, eaten: 'partial', calories: 200, notes: { es: 'Requirió asistencia. Comió aproximadamente la mitad. Confundida respecto al horario de la comida.', en: 'Needed assistance. Ate about half. Confused about meal time.' } },
]

const EATEN_CONFIG = {
    full: { label: { es: 'Completo', en: 'Full' }, bg: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20', pct: 100 },
    partial: { label: { es: 'Parcial', en: 'Partial' }, bg: 'bg-amber-500/10 text-amber-700 border border-amber-500/20', pct: 60 },
    refused: { label: { es: 'Rechazado', en: 'Refused' }, bg: 'bg-red-500/10 text-red-700 border border-red-500/20', pct: 0 },
    'n/a': { label: { es: 'N/A', en: 'N/A' }, bg: 'bg-gray-500/10 text-gray-500 border border-gray-500/20', pct: 0 },
}

/* ================================================================
   INCIDENTS DATA
   ================================================================ */
const INCIDENTS_LOG = [
    {
        id: 'INC-041', date: 'Apr 7, 2026', time: '22:15', type: { es: 'Caída', en: 'Fall' }, severity: 'minor',
        resident: 'Carmen Ruiz', room: '109', reportedBy: 'Night Nurse Rivera',
        description: { es: 'Se encontró a la residente en el piso junto a la cama. Refiere que intentaba llegar al baño. Sin pérdida de conciencia. Alerta y orientada.', en: 'Resident found on floor next to bed. Reports she was trying to reach the bathroom. No loss of consciousness. Alert and oriented.' },
        injury: { es: 'Hematoma pequeño en la rodilla derecha. Sin traumatismo craneal. Sin sospecha de fractura.', en: 'Small bruise on right knee. No head injury. No fracture suspected.' },
        noInjury: false,
        immediateResponse: { es: 'Se le ayudó a volver a la cama. Se revisaron los signos vitales -- todos normales. Se aplicó hielo en la rodilla. Incidente documentado.', en: 'Helped back to bed. Vital signs checked -- all normal. Ice applied to knee. Incident documented.' },
        escalation: 'resolved',
        notified: [{ es: 'Médico familiar (8 abr AM)', en: 'Family Doctor (Apr 8 AM)' }, { es: 'Gerontólogo', en: 'Gerontologist' }, { es: 'Familia (llamó la hija)', en: 'Family (daughter called)' }],
        followUp: { es: 'Se reubicó el tapete antideslizante. Se aumentó el brillo de la luz nocturna. Fisioterapia reevaluará el riesgo de caídas. Considerar prueba de cómodo junto a la cama.', en: 'Non-slip mat repositioned. Night light brightness increased. Physiotherapist to reassess fall risk. Consider bedside commode trial.' },
        witnesses: ['Night Nurse Rivera'],
        environmentFactors: [{ es: 'Horario nocturno', en: 'Nighttime' }, { es: 'Intento de llegar al baño', en: 'Reaching for bathroom' }, { es: 'Sin barra de apoyo junto a la cama', en: 'No grab bar at bedside' }],
    },
    {
        id: 'INC-042', date: 'Apr 8, 2026', time: '07:30', type: { es: 'Cambio conductual', en: 'Behavioral change' }, severity: 'moderate',
        resident: 'María Silva', room: '103', reportedBy: 'Nurse Garcia',
        description: { es: 'La residente se negó a levantarse de la cama. Llanto al acercársele. Manifestó que "ya no quiere estar aquí". No expresó ideación suicida al evaluarla directamente.', en: 'Resident refused to get out of bed. Crying when approached. Stated she "doesn\'t want to be here anymore." No suicidal ideation expressed when directly assessed.' },
        injury: { es: 'Ninguna (conductual/psicológica)', en: 'None (behavioral/psychological)' },
        noInjury: true,
        immediateResponse: { es: 'Se acompañó a la residente durante 15 minutos. Se le brindó contención. Se garantizó su seguridad. Se documentaron las expresiones textualmente. Se notificó al psicólogo para consulta urgente.', en: 'Sat with resident for 15 minutes. Offered comfort. Ensured safety. Documented statements verbatim. Psychologist notified for urgent consult.' },
        escalation: 'reported',
        notified: [{ es: 'Psicólogo Vega (urgente)', en: 'Psychologist Vega (urgent)' }, { es: 'Gerontólogo', en: 'Gerontologist' }],
        followUp: { es: 'Sesión con el psicólogo programada hoy a las 10:00. Continuar las revisiones 1:1 cada 2 horas. Documentar el estado de ánimo y las expresiones. Asegurar que se ofrezcan los alimentos en la habitación si rechaza el comedor.', en: 'Psychologist session scheduled for today 10:00. Continue 1:1 check-ins every 2 hours. Document mood and statements. Ensure meals offered in room if refuses dining room.' },
        witnesses: ['Nurse Garcia', 'Student Nurse Reyes'],
        environmentFactors: [{ es: 'Alteración de la rutina matutina', en: 'Morning routine disruption' }, { es: 'Empeoramiento de la depresión', en: 'Depression worsening' }, { es: 'Aislamiento social', en: 'Social isolation' }],
    },
    {
        id: 'INC-043', date: 'Apr 8, 2026', time: '04:15', type: { es: 'Deambulación', en: 'Wandering' }, severity: 'minor',
        resident: 'Luis Herrera', room: '110', reportedBy: 'Night Nurse Rivera',
        description: { es: 'Se encontró al residente deambulando por el pasillo cerca del comedor. Vestía pijama y pantuflas. Tranquilo pero desorientado. No pudo decir su nombre ni su número de habitación al preguntarle.', en: 'Resident found wandering in corridor near dining room. Wearing pajamas and slippers. Calm but disoriented. Could not state his name or room number when asked.' },
        injury: { es: 'Ninguna', en: 'None' },
        noInjury: true,
        immediateResponse: { es: 'Se le redirigió con calma a su habitación. Se le ofreció agua. Se permaneció con él hasta que se tranquilizó. La alarma de puerta no se activó -- se revisó y reinició.', en: 'Gently redirected to room. Offered water. Stayed until settled. Door alarm was not activated -- checked and reset.' },
        escalation: 'reported',
        notified: [{ es: 'Gerontólogo', en: 'Gerontologist' }, { es: 'Familia (el hijo, llamada matutina)', en: 'Family (son, morning call)' }],
        followUp: { es: 'Sistema de alarma de puerta verificado y probado. Se actualizó el protocolo de supervisión nocturna. Considerar rastreador GPS portátil. Comentar con la familia.', en: 'Door alarm system verified and tested. Night-time supervision protocol updated. Consider wearable GPS tracker. Discuss with family.' },
        witnesses: ['Night Nurse Rivera'],
        environmentFactors: [{ es: 'Horario nocturno', en: 'Nighttime' }, { es: 'Demencia', en: 'Dementia' }, { es: 'Falla de la alarma de puerta', en: 'Door alarm malfunction' }],
    },
]

const ESCALATION_PIPELINE = {
    detected: { label: { es: 'Detectado', en: 'Detected' }, color: 'bg-red-500/10 text-red-700 border-red-500/20' },
    assessed: { label: { es: 'Valorado', en: 'Assessed' }, color: 'bg-amber-500/10 text-amber-700 border-amber-500/20' },
    reported: { label: { es: 'Reportado', en: 'Reported' }, color: 'bg-blue-500/10 text-blue-700 border-blue-500/20' },
    resolved: { label: { es: 'Resuelto', en: 'Resolved' }, color: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' },
}
const ESCALATION_ORDER = ['detected', 'assessed', 'reported', 'resolved']

// --- Real Incident (API) -> the shape this dashboard's list + modal render ---
const INCIDENT_TYPE_LABEL = {
    FALL: { es: 'Caída', en: 'Fall' },
    MEDICATION_ERROR: { es: 'Error de medicación', en: 'Medication error' },
    BEHAVIORAL: { es: 'Cambio conductual', en: 'Behavioral change' },
    SKIN_INJURY: { es: 'Lesión cutánea', en: 'Skin injury' },
    ELOPEMENT: { es: 'Deambulación', en: 'Wandering' },
    OTHER: { es: 'Otro', en: 'Other' },
}
const INCIDENT_STATUS_TO_ESCALATION = { OPEN: 'reported', REVIEWING: 'reported', RESOLVED: 'resolved' }
const INCIDENT_SEVERITY_MAP = { MINOR: 'minor', MODERATE: 'moderate', SEVERE: 'major' }
const INCIDENT_STATUS_LABEL = {
    OPEN: { es: 'Abierto', en: 'Open' },
    REVIEWING: { es: 'En revisión', en: 'Reviewing' },
    RESOLVED: { es: 'Resuelto', en: 'Resolved' },
}

function mapIncidentToView(inc, loc) {
    const d = new Date(inc.occurredAt)
    return {
        id: 'INC-' + inc.id.slice(-6).toUpperCase(),
        isReal: true,
        status: inc.status,
        statusLabel: INCIDENT_STATUS_LABEL[inc.status] ?? { es: inc.status, en: inc.status },
        type: INCIDENT_TYPE_LABEL[inc.type] ?? { es: inc.type, en: inc.type },
        severity: INCIDENT_SEVERITY_MAP[inc.severity] ?? 'minor',
        resident: inc.residentName,
        room: inc.room ?? '—',
        date: d.toLocaleDateString(loc, { month: 'short', day: 'numeric' }),
        time: d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }),
        description: inc.description,
        escalation: INCIDENT_STATUS_TO_ESCALATION[inc.status] ?? 'reported',
        location: inc.location,
        resolution: inc.resolution,
    }
}

/* ================================================================
   STAFF ROSTER DATA
   ================================================================ */
const STAFF_DATA = [
    { id: 1, name: 'Nurse Garcia', role: 'RN', shift: 'morning', rooms: ['101', '102', '103', '104'], status: 'on-duty', phone: 'Ext. 201', tasksCompleted: 4, tasksTotal: 8, specialNote: { es: 'Cubre a Enf. Sanchez (permiso)', en: 'Covering for Nurse Sanchez (leave)' } },
    { id: 2, name: 'Nurse Martinez', role: 'RN', shift: 'morning', rooms: ['105', '106', '107', '108'], status: 'on-duty', phone: 'Ext. 202', tasksCompleted: 5, tasksTotal: 7, specialNote: '' },
    { id: 3, name: 'Nurse Lopez', role: 'RN', shift: 'morning', rooms: ['109', '110'], status: 'on-duty', phone: 'Ext. 203', tasksCompleted: 3, tasksTotal: 5, specialNote: '' },
    { id: 4, name: 'Student Nurse Reyes', role: { es: 'Estudiante', en: 'Student' }, shift: 'morning', rooms: [], status: 'on-duty', phone: 'Ext. 209', tasksCompleted: 0, tasksTotal: 0, specialNote: { es: 'En observación -- asignada a Enf. Garcia', en: 'Observing -- assigned to Nurse Garcia' } },
    { id: 5, name: 'Nurse Torres', role: 'RN', shift: 'afternoon', rooms: ['101', '102', '103', '104', '105'], status: 'scheduled', phone: 'Ext. 204', tasksCompleted: 0, tasksTotal: 0, specialNote: '' },
    { id: 6, name: 'Nurse Diaz', role: 'RN', shift: 'afternoon', rooms: ['106', '107', '108', '109', '110'], status: 'scheduled', phone: 'Ext. 205', tasksCompleted: 0, tasksTotal: 0, specialNote: '' },
    { id: 7, name: 'Nurse Rivera', role: 'RN', shift: 'night', rooms: ['101', '102', '103', '104', '105', '106', '107', '108', '109', '110'], status: 'off-duty', phone: 'Ext. 206', tasksCompleted: 0, tasksTotal: 0, specialNote: { es: 'Terminó el turno nocturno a las 06:00', en: 'Completed night shift 06:00' } },
]

const SHIFT_TIMELINE = [
    { shift: 'Night', nurse: 'Rivera', start: 0, end: 6, rooms: 10, color: '#818cf8' },
    { shift: 'Morning', nurse: 'Garcia', start: 6, end: 14, rooms: 4, color: '#f59e0b' },
    { shift: 'Morning', nurse: 'Martinez', start: 6, end: 14, rooms: 4, color: '#f59e0b' },
    { shift: 'Morning', nurse: 'Lopez', start: 6, end: 14, rooms: 2, color: '#f59e0b' },
    { shift: 'Afternoon', nurse: 'Torres', start: 14, end: 22, rooms: 5, color: '#38bdf8' },
    { shift: 'Afternoon', nurse: 'Diaz', start: 14, end: 22, rooms: 5, color: '#38bdf8' },
    { shift: 'Night', nurse: 'Rivera', start: 22, end: 24, rooms: 10, color: '#818cf8' },
]

/* ================================================================
   SPECIALIST INSTRUCTIONS
   ================================================================ */
const SPECIALIST_ORDERS = [
    { id: 1, specialist: 'Dr. Gomez', role: { es: 'Médico familiar', en: 'Family Doctor' }, resident: 'Roberto Díaz', room: '106', instruction: { es: 'Monitorear la PA cada 4 horas. Reportar de inmediato si la sistólica >150 o la diastólica >95.', en: 'Monitor BP every 4 hours. Report immediately if systolic >150 or diastolic >95.' }, date: 'Apr 5', deadline: '2026-04-08T14:00', priority: 'high', category: 'vitals' },
    { id: 2, specialist: 'Psychologist Vega', role: { es: 'Psicólogo', en: 'Psychologist' }, resident: 'María Silva', room: '103', instruction: { es: 'Revisiones adicionales cada 2 horas durante las horas de vigilia. Documentar el estado de ánimo, el apetito y cualquier expresión sobre no querer continuar. Reportar textualmente las expresiones preocupantes.', en: 'Extra check-ins every 2 hours during waking hours. Document mood, appetite, and any statements about not wanting to continue. Report verbatim concerning statements.' }, date: 'Apr 7', deadline: '2026-04-08T22:00', priority: 'critical', category: 'monitoring' },
    { id: 3, specialist: 'Nutritionist Reyes', role: { es: 'Nutriólogo', en: 'Nutritionist' }, resident: 'Carlos Mendez', room: '102', instruction: { es: 'Cambiar TODOS los lácteos por alternativas sin lactosa a partir de hoy. Verificar que la cocina haya confirmado el cambio para la comida y la cena.', en: 'Switch ALL dairy to lactose-free alternatives starting today. Check kitchen has confirmed the change for lunch and dinner.' }, date: 'Apr 4', deadline: '2026-04-08T12:00', priority: 'medium', category: 'dietary' },
    { id: 4, specialist: 'Physiotherapist Luna', role: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, resident: 'Elena Rodriguez', room: '101', instruction: { es: 'Asegurar que se realicen los ejercicios de equilibrio sentado 3 veces esta semana (lun, mié, vie). Programa de caminata 20 min al día. Documentar cualquier rechazo.', en: 'Ensure seated balance exercises completed 3x this week (Mon, Wed, Fri). Walking program 20 min daily. Document any refusals.' }, date: 'Apr 2', deadline: '2026-04-11T18:00', priority: 'medium', category: 'exercise' },
    { id: 5, specialist: 'Dr. Gomez', role: { es: 'Médico familiar', en: 'Family Doctor' }, resident: 'Fernando Castro', room: '108', instruction: { es: 'Iniciar sulfato ferroso 325 mg una vez al día con el desayuno. Vigilar efectos secundarios gastrointestinales (náusea, estreñimiento, heces oscuras). Reportar si no lo tolera.', en: 'Start Ferrous Sulfate 325mg once daily with breakfast. Monitor for GI side effects (nausea, constipation, dark stools). Report if unable to tolerate.' }, date: 'Apr 7', deadline: '2026-04-08T09:00', priority: 'high', category: 'medication' },
    { id: 6, specialist: 'Gerontologist Torres', role: { es: 'Gerontólogo', en: 'Gerontologist' }, resident: 'Luis Herrera', room: '110', instruction: { es: 'Implementar el protocolo de agitación vespertina (sundowning) de 16:00 a 20:00: atenuar luces, música tranquilizante, limitar la estimulación. Supervisión 1:1 si aumenta la agitación. Registrar los episodios.', en: 'Implement sundowning protocol 16:00-20:00: dim lights, calming music, limit stimulation. 1:1 supervision if agitation increases. Log episodes.' }, date: 'Apr 6', deadline: '2026-04-08T16:00', priority: 'high', category: 'protocol' },
    { id: 7, specialist: 'Dr. Gomez', role: { es: 'Médico familiar', en: 'Family Doctor' }, resident: 'Carmen Ruiz', room: '109', instruction: { es: 'Monitoreo posterior a la caída: revisar síntomas tardíos (mareo, inflamación, dolor nuevo) cada 4 horas durante 48 h. Próxima revisión antes de las 10:15 de hoy.', en: 'Post-fall monitoring: check for delayed symptoms (dizziness, swelling, new pain) every 4 hours for 48h. Next check due by 10:15 today.' }, date: 'Apr 8', deadline: '2026-04-08T10:15', priority: 'high', category: 'monitoring' },
    { id: 8, specialist: 'Physiotherapist Luna', role: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, resident: 'Carmen Ruiz', room: '109', instruction: { es: 'Valoración posterior a la caída programada para mañana. Hoy: observar la marcha si deambula. No fomentar la marcha independiente hasta reevaluar.', en: 'Post-fall assessment scheduled for tomorrow. Today: observe gait if ambulating. Do not encourage independent walking until reassessed.' }, date: 'Apr 8', deadline: '2026-04-09T10:00', priority: 'medium', category: 'safety' },
]

/* ================================================================
   NURSING ALERTS
   ================================================================ */
const NURSING_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Conductual', en: 'Behavioral' }, message: { es: 'Maria Silva (103): Manifestó que "ya no quiere estar aquí". Se notificó al psicólogo con urgencia.', en: 'Maria Silva (103): Stated she "doesn\'t want to be here anymore." Psychologist notified urgently.' }, time: { es: 'hace 1 h', en: '1h ago' } },
    { id: 2, severity: 'critical', area: { es: 'Signos vitales', en: 'Vitals' }, message: { es: 'Luis Herrera (110): Glucosa 156 mg/dL -- al alza. La demencia complica el apego a la dieta.', en: 'Luis Herrera (110): Glucose 156 mg/dL -- trending up. Dementia complicating dietary compliance.' }, time: { es: 'hace 3 h', en: '3h ago' } },
    { id: 3, severity: 'warning', area: { es: 'Caída', en: 'Fall' }, message: { es: 'Carmen Ruiz (109): Caída a las 22:15 anoche. Sin lesiones, pero con monitoreo posterior a la caída activo.', en: 'Carmen Ruiz (109): Fall at 22:15 last night. No injury but post-fall monitoring active.' }, time: { es: 'hace 8 h', en: '8h ago' } },
    { id: 4, severity: 'warning', area: { es: 'Signos vitales', en: 'Vitals' }, message: { es: 'Roberto Diaz (106): PA 148/94 -- limítrofe. Próxima revisión en 2 horas.', en: 'Roberto Diaz (106): BP 148/94 -- borderline. Next check due in 2 hours.' }, time: { es: 'hace 4 h', en: '4h ago' } },
    { id: 5, severity: 'warning', area: { es: 'Deambulación', en: 'Wandering' }, message: { es: 'Luis Herrera (110): Episodio de deambulación a las 04:15. Falla de la alarma de puerta -- corregida.', en: 'Luis Herrera (110): Wandering episode at 04:15. Door alarm malfunction -- fixed.' }, time: { es: 'hace 4 h', en: '4h ago' } },
    { id: 6, severity: 'warning', area: { es: 'Medicación', en: 'Medication' }, message: { es: 'Fernando Castro (108): Se inició nuevo suplemento de hierro -- vigilar efectos secundarios gastrointestinales.', en: 'Fernando Castro (108): New iron supplement started -- watch for GI side effects.' }, time: { es: 'hace 6 h', en: '6h ago' } },
    { id: 7, severity: 'info', area: { es: 'Dietético', en: 'Dietary' }, message: { es: 'Carlos Mendez (102): La cocina confirmó el cambio a sin lactosa para hoy.', en: 'Carlos Mendez (102): Lactose-free switch confirmed by kitchen for today.' }, time: { es: 'hace 12 h', en: '12h ago' } },
    { id: 8, severity: 'info', area: { es: 'Administración', en: 'Admin' }, message: { es: 'Simulacro de incendio programado hoy a las 11:00. Se espera una interrupción de 15 minutos.', en: 'Fire drill scheduled 11:00 today. 15-minute disruption expected.' }, time: { es: 'hace 1 d', en: '1d ago' } },
]

/* ================================================================
   PROFILE
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-nursing-profile'
const DEFAULT_PROFILE = {
    name: 'Isabel Moreno, RN',
    title: 'Nursing Shift Supervisor',
    license: 'RN-6413-SUP',
    specialization: 'Geriatric Nursing, Shift Operations & Clinical Supervision',
    email: 'i.moreno@amatistalife.com',
    phone: '+34 611 789 012',
    office: 'Building A, Nursing Station',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'BSN, Geriatric Nursing (Universidad de Sevilla)',
    certifications: 'Registered Nurse, Geriatric Care Supervisor, Medication Safety Certified',
    bio: 'Over 16 years of hands-on geriatric nursing experience. Dedicated to shift accountability, resident safety, and seamless interdisciplinary communication across all care teams.',
    shiftStart: '06:00',
    shiftEnd: '14:00',
    yearsExperience: 16,
    residentsManaged: 10,
}
function loadProfile() {
    try { const d = localStorage.getItem(PROFILE_STORAGE_KEY); return d ? { ...DEFAULT_PROFILE, ...JSON.parse(d) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

/* ================================================================
   LIVE-DATA HELPERS (Increment B — Nursing wired to the real API)
   ================================================================ */
function LogStateCard({ variant, t }) {
    const cfg = {
        loading: { title: { es: 'Cargando residentes…', en: 'Loading residents…' }, sub: { es: 'Consultando la base de datos', en: 'Querying the database' } },
        error: { title: { es: 'No se pudieron cargar los residentes', en: 'Could not load residents' }, sub: { es: 'Revise la conexión con el servidor e intente de nuevo', en: 'Check the server connection and try again' } },
        empty: { title: { es: 'Sin residentes registrados', en: 'No residents yet' }, sub: { es: 'La base de datos no tiene residentes. Cuando se registren aparecerán aquí.', en: 'The database has no residents. Once they are added they will appear here.' } },
    }[variant]
    return (
        <SectionCard title={t({ es: 'Bitácora por residente', en: 'Per-Resident Shift Log' })} icon={FileText}>
            <div className="flex flex-col items-center justify-center py-12 text-center">
                {variant === 'loading'
                    ? <div className="w-8 h-8 border-2 border-brand-primary/30 border-t-brand-primary rounded-full animate-spin mb-4" />
                    : variant === 'error'
                        ? <AlertTriangle className="w-8 h-8 text-red-500 mb-3" />
                        : <Users className="w-8 h-8 text-brand-muted/50 mb-3" />}
                <p className="text-sm font-semibold text-brand-dark">{t(cfg.title)}</p>
                <p className="text-xs text-brand-muted mt-1 max-w-sm">{t(cfg.sub)}</p>
            </div>
        </SectionCard>
    )
}

// Real latest vitals for the selected resident (read path). Replaces the mock
// VITALS_DATA lookup when the residents feature flag is on.
function LiveVitalsPanel({ residentId, t }) {
    const { latest, isLoading } = useLatestVitals(residentId)
    const has = Object.keys(latest).length > 0
    const bpSys = latest.BP_SYSTOLIC?.value
    const bpDia = latest.BP_DIASTOLIC?.value
    const cards = [
        { key: 'bp', label: { es: 'PA', en: 'BP' }, value: (bpSys != null && bpDia != null) ? `${bpSys}/${bpDia}` : '—', icon: Heart, unit: 'mmHg' },
        { key: 'glucose', label: { es: 'Glucosa', en: 'Glucose' }, value: latest.GLUCOSE?.value ?? '—', icon: Droplets, unit: 'mg/dL' },
        { key: 'spo2', label: { es: 'SpO2', en: 'SpO2' }, value: latest.SPO2?.value ?? '—', icon: Wind, unit: '%' },
        { key: 'hr', label: { es: 'FC', en: 'HR' }, value: latest.HEART_RATE?.value ?? '—', icon: Activity, unit: 'bpm' },
        { key: 'temp', label: { es: 'Temp', en: 'Temp' }, value: latest.TEMPERATURE?.value ?? '—', icon: Thermometer, unit: '°C' },
    ]
    if (isLoading) {
        return <p className="text-[11px] text-brand-muted mb-4">{t({ es: 'Cargando signos vitales…', en: 'Loading vitals…' })}</p>
    }
    if (!has) {
        return (
            <div className="mb-4 p-3 rounded-xl bg-white/40 border border-white/60 text-center">
                <p className="text-[11px] text-brand-muted">{t({ es: 'Sin signos vitales registrados para este residente', en: 'No vitals recorded for this resident' })}</p>
            </div>
        )
    }
    return (
        <div className="mb-4">
            <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Últimos signos vitales (datos reales)', en: 'Latest Vitals (live data)' })}</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {cards.map(v => {
                    const Icon = v.icon
                    return (
                        <div key={v.key} className="p-2.5 rounded-xl border border-brand-primary/15 bg-brand-primary/5 text-center">
                            <Icon className="w-3.5 h-3.5 mx-auto mb-1 text-brand-primary" />
                            <p className="text-[9px] font-semibold text-brand-muted uppercase">{t(v.label)}</p>
                            <p className="text-sm font-bold text-brand-dark">{v.value}</p>
                            <p className="text-[9px] text-brand-muted">{v.unit}</p>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// Single-value vital types a nurse records via the quick recorder. BP is split
// into systolic/diastolic so each is a plain numeric reading (matches the API).
const VITAL_OPTIONS = [
    { type: 'GLUCOSE', unit: 'mg/dL', label: { es: 'Glucosa', en: 'Glucose' } },
    { type: 'HEART_RATE', unit: 'bpm', label: { es: 'FC', en: 'HR' } },
    { type: 'SPO2', unit: '%', label: { es: 'SpO2', en: 'SpO2' } },
    { type: 'TEMPERATURE', unit: '°C', label: { es: 'Temp', en: 'Temp' } },
    { type: 'BP_SYSTOLIC', unit: 'mmHg', label: { es: 'PA sistólica', en: 'BP systolic' } },
    { type: 'BP_DIASTOLIC', unit: 'mmHg', label: { es: 'PA diastólica', en: 'BP diastolic' } },
    { type: 'WEIGHT', unit: 'kg', label: { es: 'Peso', en: 'Weight' } },
]

// Record a structured vital -> API -> DB (the WRITE path). The nurse's core
// action. On success the LiveVitalsPanel above refreshes via query invalidation.
function QuickVitalRecorder({ residentId, t }) {
    const [type, setType] = useState('GLUCOSE')
    const [value, setValue] = useState('')
    const [err, setErr] = useState('')
    const record = useRecordVital(residentId)
    const opt = VITAL_OPTIONS.find(o => o.type === type)

    const submit = () => {
        setErr('')
        const num = Number(value)
        if (value === '' || Number.isNaN(num)) {
            setErr(t({ es: 'Ingrese un valor numérico', en: 'Enter a numeric value' }))
            return
        }
        record.mutate({ type, value: num, unit: opt.unit }, {
            onSuccess: () => setValue(''),
            onError: (e) => setErr(e?.status === 422
                ? t({ es: 'Valor no válido', en: 'Invalid value' })
                : t({ es: 'No se pudo registrar', en: 'Could not record' })),
        })
    }

    return (
        <div className="glass-panel p-3 mb-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">
                <Plus className="w-3 h-3" /> {t({ es: 'Registrar signo vital', en: 'Record a vital' })}
            </p>
            <div className="flex items-end gap-2 flex-wrap">
                <div className="relative">
                    <select
                        value={type}
                        onChange={e => { setType(e.target.value); setErr('') }}
                        className="appearance-none glass-input px-3 py-1.5 pr-7 text-xs font-medium text-brand-dark focus:outline-none"
                    >
                        {VITAL_OPTIONS.map(o => <option key={o.type} value={o.type}>{t(o.label)}</option>)}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-brand-muted pointer-events-none" />
                </div>
                <input
                    type="number"
                    value={value}
                    onChange={e => { setValue(e.target.value); setErr('') }}
                    placeholder={opt.unit}
                    className="glass-input px-3 py-1.5 text-xs w-24 text-brand-dark placeholder-brand-muted/50 focus:outline-none"
                />
                <span className="text-[11px] text-brand-muted pb-1.5">{opt.unit}</span>
                <button
                    onClick={submit}
                    disabled={record.isPending}
                    className="btn-primary flex items-center gap-1.5 px-4 py-1.5 text-xs disabled:opacity-60"
                >
                    <Send className="w-3 h-3" /> {record.isPending ? t({ es: 'Guardando…', en: 'Saving…' }) : t({ es: 'Registrar', en: 'Record' })}
                </button>
                {record.isSuccess && !err && (
                    <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t({ es: 'Registrado', en: 'Recorded' })}</span>
                )}
                {err && (
                    <span className="text-[11px] font-medium text-red-600 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> {err}</span>
                )}
            </div>
        </div>
    )
}

// Meal-intake options a nurse records. Percentage of the served meal eaten.
const MEAL_TYPE_OPTIONS = [
    { type: 'BREAKFAST', label: { es: 'Desayuno', en: 'Breakfast' } },
    { type: 'LUNCH', label: { es: 'Comida', en: 'Lunch' } },
    { type: 'DINNER', label: { es: 'Cena', en: 'Dinner' } },
    { type: 'SNACK', label: { es: 'Colación', en: 'Snack' } },
]

// Record meal intake -> API -> DB, which auto-evaluates the conflict rules
// (low intake is half of the flagship metformin conflict). On success the
// AlertsPanel refreshes via query invalidation.
function QuickMealRecorder({ residentId, t }) {
    const [mealType, setMealType] = useState('LUNCH')
    const [percent, setPercent] = useState('')
    const [err, setErr] = useState('')
    const record = useRecordMealAdherence(residentId)

    const submit = () => {
        setErr('')
        const num = Number(percent)
        if (percent === '' || Number.isNaN(num) || num < 0 || num > 100) {
            setErr(t({ es: 'Ingrese 0–100', en: 'Enter 0–100' }))
            return
        }
        record.mutate({ mealType, percent: Math.round(num) }, {
            onSuccess: () => setPercent(''),
            onError: () => setErr(t({ es: 'No se pudo registrar', en: 'Could not record' })),
        })
    }

    return (
        <div className="glass-panel p-3 mb-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">
                <Plus className="w-3 h-3" /> {t({ es: 'Registrar ingesta de comida', en: 'Record meal intake' })}
            </p>
            <div className="flex items-end gap-2 flex-wrap">
                <div className="relative">
                    <select
                        value={mealType}
                        onChange={e => { setMealType(e.target.value); setErr('') }}
                        className="appearance-none glass-input px-3 py-1.5 pr-7 text-xs font-medium text-brand-dark focus:outline-none"
                    >
                        {MEAL_TYPE_OPTIONS.map(o => <option key={o.type} value={o.type}>{t(o.label)}</option>)}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-brand-muted pointer-events-none" />
                </div>
                <input
                    type="number"
                    min="0"
                    max="100"
                    value={percent}
                    onChange={e => { setPercent(e.target.value); setErr('') }}
                    placeholder="%"
                    className="glass-input px-3 py-1.5 text-xs w-24 text-brand-dark placeholder-brand-muted/50 focus:outline-none"
                />
                <span className="text-[11px] text-brand-muted pb-1.5">% {t({ es: 'consumido', en: 'eaten' })}</span>
                <button
                    onClick={submit}
                    disabled={record.isPending}
                    className="btn-primary flex items-center gap-1.5 px-4 py-1.5 text-xs disabled:opacity-60"
                >
                    <Send className="w-3 h-3" /> {record.isPending ? t({ es: 'Guardando…', en: 'Saving…' }) : t({ es: 'Registrar', en: 'Record' })}
                </button>
                {record.isSuccess && !err && (
                    <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t({ es: 'Registrado', en: 'Recorded' })}</span>
                )}
                {err && (
                    <span className="text-[11px] font-medium text-red-600 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> {err}</span>
                )}
            </div>
        </div>
    )
}

export default function NursingDashboard() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('briefing')
    const { now, shift, progress, remainingMin } = useShiftClock()
    const shiftLabel = t(shift.label)

    /* Profile */
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    /* Briefing checklist -- localStorage persisted */
    const [briefingChecked, setBriefingChecked] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nursing_briefing_checks') || '{}') } catch { return {} }
    })
    const toggleBriefing = (id) => {
        const next = { ...briefingChecked, [id]: briefingChecked[id] ? null : new Date().toLocaleString() }
        setBriefingChecked(next)
        localStorage.setItem('nursing_briefing_checks', JSON.stringify(next))
    }

    /* Residents source: real API (behind the feature flag) or frozen mock.
       When live, the dropdown/completion/vitals below derive from the DB, so
       "Elena Rodriguez rm101" (mock) becomes the real "Elena Morales rm12" and
       the drift across dashboards disappears. */
    const useLiveResidents = flags.api.residents && !flags.demoMode
    const { residents: liveResidents, isLoading: residentsLoading, isError: residentsError } = useResidents()
    const residents = useLiveResidents ? liveResidents : ALL_RESIDENTS

    /* Live cross-role alerts (Week 2 A-4). Only mounted when the alerts API is
       on; the nurse can also trigger a conflict sweep across the live roster. */
    const showAlerts = flags.api.alerts && !flags.demoMode
    const liveResidentIds = useLiveResidents ? liveResidents.map(r => r.id) : []
    // Bell shows the real coordination alerts (same source as the panels).
    const alertNotifs = useAlertNotifications(showAlerts)

    /* Live incidents (Week 2 F2). Real safety events reported/reviewed across the
       care team; falls back to the frozen sample when the API is off. */
    const useLiveIncidents = flags.api.incidents && !flags.demoMode
    const { incidents: liveIncidentsRaw, isLoading: incidentsLoading, isError: incidentsError } = useIncidents({ enabled: useLiveIncidents })
    const incidentLoc = lang === 'es' ? 'es-MX' : 'en-US'
    const incidentsView = useLiveIncidents
        ? liveIncidentsRaw.map((i) => mapIncidentToView(i, incidentLoc))
        : INCIDENTS_LOG

    /* Shift log -- localStorage persisted */
    const [shiftLogs, setShiftLogs] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nursing_shift_logs') || '{}') } catch { return {} }
    })
    const [logResident, setLogResident] = useState(useLiveResidents ? null : ALL_RESIDENTS[0])
    // Derived selection (no effect, per React "you might not need an effect"):
    // use the picked resident if it still exists in the current list, else fall
    // back to the first. Survives a DB wipe/reseed changing the resident set.
    const activeResident = (logResident && residents.some(r => String(r.id) === String(logResident.id)))
        ? logResident
        : (residents[0] ?? null)
    const [logStatus, setLogStatus] = useState('stable')
    const [logFields, setLogFields] = useState({ vitals: '', medications: '', observations: '', mood: '' })
    const [logSaved, setLogSaved] = useState(false)
    const saveShiftLog = () => {
        const key = activeResident.id + ':' + shift.id
        const next = { ...shiftLogs, [key]: { ...logFields, status: logStatus, timestamp: new Date().toLocaleString() } }
        setShiftLogs(next)
        localStorage.setItem('nursing_shift_logs', JSON.stringify(next))
        setLogSaved(true)
        setTimeout(() => setLogSaved(false), 3000)
    }

    /* Meal validation -- localStorage persisted */
    const [mealOverrides, setMealOverrides] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nursing_meal_overrides') || '{}') } catch { return {} }
    })
    const toggleMealStatus = (residentId, newStatus) => {
        const next = { ...mealOverrides, [residentId]: newStatus }
        setMealOverrides(next)
        localStorage.setItem('nursing_meal_overrides', JSON.stringify(next))
    }

    /* Incident modals */
    const [selectedIncident, setSelectedIncident] = useState(null)
    const [incidentNotes, setIncidentNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nursing_incident_notes') || '{}') } catch { return {} }
    })
    const addIncidentNote = (incId, text) => {
        const key = incId
        const existing = incidentNotes[key] || []
        const next = { ...incidentNotes, [key]: [...existing, { text, timestamp: new Date().toLocaleString() }] }
        setIncidentNotes(next)
        localStorage.setItem('nursing_incident_notes', JSON.stringify(next))
    }

    /* Staff modal */
    const [selectedStaff, setSelectedStaff] = useState(null)

    /* Specialist instruction confirmations */
    const [orderConfirms, setOrderConfirms] = useState(() => {
        try { return JSON.parse(localStorage.getItem('nursing_order_confirms') || '{}') } catch { return {} }
    })
    const [instructionFilter, setInstructionFilter] = useState('all')
    const confirmOrder = (id) => {
        const next = { ...orderConfirms, [id]: new Date().toLocaleString() }
        setOrderConfirms(next)
        localStorage.setItem('nursing_order_confirms', JSON.stringify(next))
    }

    /* Selected resident for vitals modal */
    const [selectedVitalsResident, setSelectedVitalsResident] = useState(null)

    /* Computed */
    const briefingTotal = BRIEFING_ITEMS.length
    const briefingDone = BRIEFING_ITEMS.filter(b => briefingChecked[b.id]).length
    const briefingPct = Math.round((briefingDone / briefingTotal) * 100)

    const remainH = Math.floor(remainingMin / 60)
    const remainM = remainingMin % 60

    const ordersConfirmedCount = SPECIALIST_ORDERS.filter(o => orderConfirms[o.id]).length

    // Shift completeness score
    const logsCompleted = ALL_RESIDENTS.filter(r => shiftLogs[r.id + ':' + shift.id]).length
    const mealsValidated = MEALS_TODAY.filter(m => mealOverrides[m.residentId] || m.eaten).length
    const shiftCompleteness = Math.round(((briefingDone + logsCompleted + mealsValidated + ordersConfirmedCount) / (briefingTotal + ALL_RESIDENTS.length + MEALS_TODAY.length + SPECIALIST_ORDERS.length)) * 100)

    return (
        <DashboardShell
            roleId="nursing"
            roleTag={t({ es: 'Supervisora de enfermería -- 3 turnos al día', en: 'Nursing Supervisor -- 3 Shifts Daily' })}
            title={t({ es: 'Centro de mando de operaciones de turno', en: 'Shift Operations Command Center' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={showAlerts ? alertNotifs : NURSING_ALERTS.map(n => ({ ...n, area: t(n.area), message: t(n.message), time: t(n.time) }))}
        >
            {/* Date Bar + Profile Button */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button onClick={() => setActiveSection('profile')} className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-xl">
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* ── LIVE SHIFT BAR ── */}
            <div className="glass-card p-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${shift.id === 'morning' ? 'bg-amber-500/10' : shift.id === 'afternoon' ? 'bg-sky-500/10' : 'bg-indigo-500/10'}`}>
                            <Sunrise className={`w-5 h-5 ${shift.id === 'morning' ? 'text-amber-600' : shift.id === 'afternoon' ? 'text-sky-600' : 'text-indigo-600'}`} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-brand-dark">{t({ es: `Turno ${shiftLabel}`, en: `${shiftLabel} Shift` })}</span>
                                <span className="text-xs text-brand-muted">({String(shift.start).padStart(2, '0')}:00 -- {String(shift.end).padStart(2, '0')}:00)</span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                                <Clock className="w-3 h-3 text-brand-muted" />
                                <span className="text-xs font-mono text-brand-dark">{now.toLocaleTimeString()}</span>
                                <span className="text-[10px] text-brand-muted">|</span>
                                <span className={`text-[10px] font-semibold ${remainingMin <= 60 ? 'text-amber-600' : 'text-brand-muted'}`}>
                                    {remainH}h {remainM}m {t({ es: 'restantes', en: 'remaining' })}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-semibold text-brand-muted uppercase">{t({ es: 'Progreso del turno', en: 'Shift Progress' })}</span>
                            <span className="text-[10px] font-bold text-brand-dark">{progress}%</span>
                        </div>
                        <div className="w-full bg-black/[0.06] rounded-full h-2.5">
                            <div
                                className={`h-2.5 rounded-full transition-all duration-1000 ${progress >= 90 ? 'bg-red-500' : progress >= 75 ? 'bg-amber-500' : 'bg-brand-primary'}`}
                                style={{ width: progress + '%' }}
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="text-center px-3 py-1.5 bg-brand-primary/5 rounded-xl border border-brand-primary/10">
                            <p className="text-lg font-bold font-display text-violeta-txt">{shiftCompleteness}%</p>
                            <p className="text-[9px] font-semibold text-brand-muted uppercase">{t({ es: 'Documentado', en: 'Documented' })}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {SHIFTS.map(s => (
                                <div key={s.id} className={`px-2 py-1 rounded-md text-[10px] font-semibold border ${s.id === shift.id ? (s.id === 'morning' ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : s.id === 'afternoon' ? 'bg-sky-500/10 text-sky-700 border-sky-500/20' : 'bg-indigo-500/10 text-indigo-700 border-indigo-500/20') : 'bg-white/40 text-gray-600 border-white/60'}`}>
                                    {t(s.label).charAt(0)}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION: SHIFT BRIEFING ── */}
            {activeSection === 'captura' && <CapturePanel form={F06} />}

            {activeSection === 'briefing' && (
                <div className="space-y-6">
                    {showAlerts && <OverviewPanel />}
                    {showAlerts && <AlertsPanel residentIds={liveResidentIds} />}
                    <SectionCard title={t({ es: 'Lista de verificación del briefing', en: 'Shift Briefing Checklist' })} icon={Clipboard} subtitle={t({ es: `${briefingDone}/${briefingTotal} elementos revisados -- ${briefingPct}% completado`, en: `${briefingDone}/${briefingTotal} items reviewed -- ${briefingPct}% complete` })}
                        headerRight={<span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${briefingPct === 100 ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : briefingPct >= 50 ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}`}>{briefingPct === 100 ? t({ es: 'Completo', en: 'Complete' }) : t({ es: 'En progreso', en: 'In progress' })}</span>}>
                        {['overnight', 'priority', 'staff', 'task'].map(cat => {
                            const items = BRIEFING_ITEMS.filter(b => b.category === cat)
                            if (items.length === 0) return null
                            const catLabels = { overnight: { es: 'Eventos nocturnos', en: 'Overnight Events' }, priority: { es: 'Residentes prioritarios', en: 'Priority Residents' }, staff: { es: 'Personal y administración', en: 'Staffing & Admin' }, task: { es: 'Tareas del turno', en: 'Shift Tasks' } }
                            return (
                                <div key={cat} className="mb-4 last:mb-0">
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t(catLabels[cat])}</p>
                                    <div className="space-y-2">
                                        {items.map(item => {
                                            const checked = !!briefingChecked[item.id]
                                            const Icon = item.icon
                                            return (
                                                <div
                                                    key={item.id}
                                                    onClick={() => toggleBriefing(item.id)}
                                                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${checked ? 'border-emerald-500/20 bg-emerald-500/10 opacity-75' : item.severity === 'critical' ? 'border-red-500/20 bg-red-500/5' : item.severity === 'warning' ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/60 bg-white/40'}`}
                                                >
                                                    <div className="flex-shrink-0 mt-0.5">
                                                        {checked ? (
                                                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                                        ) : (
                                                            <Circle className={`w-5 h-5 ${item.severity === 'critical' ? 'text-red-300' : item.severity === 'warning' ? 'text-amber-300' : 'text-gray-300'}`} />
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <Icon className={`w-3.5 h-3.5 ${item.severity === 'critical' ? 'text-red-500' : item.severity === 'warning' ? 'text-amber-500' : 'text-brand-muted'}`} />
                                                            <span className={`text-[10px] font-bold uppercase ${item.severity === 'critical' ? 'text-red-600' : item.severity === 'warning' ? 'text-amber-600' : 'text-brand-muted'}`}>{t(item.label)}</span>
                                                        </div>
                                                        <p className={`text-xs mt-1 leading-relaxed ${checked ? 'text-brand-muted line-through' : 'text-brand-dark'}`}>{t(item.text)}</p>
                                                        {checked && briefingChecked[item.id] && (
                                                            <p className="text-[10px] text-emerald-600 mt-1 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t({ es: 'Revisado el', en: 'Reviewed at' })} {briefingChecked[item.id]}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                        })}
                    </SectionCard>

                    {/* Resident Status Overview */}
                    <SectionCard title={t({ es: 'Panorama de estado de residentes', en: 'Resident Status Overview' })} icon={Activity} subtitle={t({ es: 'Estado rápido de los 10 residentes', en: 'Quick status of all 10 residents' })}>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {ALL_RESIDENTS.map(r => {
                                const st = STATUS_CONFIG[r.status]
                                return (
                                    <div key={r.id} className={`p-2.5 rounded-xl border text-center cursor-default ${r.status === 'critical' ? 'border-red-500/20 bg-red-500/5' : r.status === 'attention' ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/60 bg-white/40'}`}>
                                        <Circle className={`w-2.5 h-2.5 fill-current mx-auto mb-1 ${st.dot}`} />
                                        <p className="text-xs font-semibold text-brand-dark truncate">{r.name.split(' ')[0]}</p>
                                        <p className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {r.room}</p>
                                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full mt-1 inline-block ${st.bg}`}>{t(st.label)}</span>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ── SECTION: SHIFT LOG ── */}
            {activeSection === 'log' && (
                <div className="space-y-6">
                    {useLiveResidents && residentsLoading ? (
                        <LogStateCard variant="loading" t={t} />
                    ) : useLiveResidents && residentsError ? (
                        <LogStateCard variant="error" t={t} />
                    ) : residents.length === 0 ? (
                        <LogStateCard variant="empty" t={t} />
                    ) : !activeResident ? (
                        <LogStateCard variant="loading" t={t} />
                    ) : (
                      <>
                    <SectionCard title={t({ es: 'Bitácora por residente', en: 'Per-Resident Shift Log' })} icon={FileText} subtitle={t({ es: 'Registro estructurado de signos vitales con indicadores de rango', en: 'Structured vitals entry with range indicators' })}>
                        {/* Resident selector */}
                        <div className="glass-panel p-3 mb-4 flex items-center gap-3 flex-wrap">
                            <UserCheck className="w-4 h-4 text-brand-accent" />
                            <span className="text-xs font-semibold text-brand-dark">{t({ es: 'Residente:', en: 'Resident:' })}</span>
                            <div className="relative">
                                <select
                                    value={activeResident.id}
                                    onChange={e => { setLogResident(residents.find(r => String(r.id) === e.target.value)); setLogFields({ vitals: '', medications: '', observations: '', mood: '' }); setLogStatus('stable') }}
                                    className="appearance-none glass-input px-3 py-1.5 pr-7 text-xs font-medium text-brand-dark focus:outline-none"
                                >
                                    {residents.map(r => (
                                        <option key={r.id} value={r.id}>{r.name} ({t({ es: 'Hab.', en: 'Rm' })} {r.room})</option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-brand-muted pointer-events-none" />
                            </div>
                            <div className="ml-auto flex items-center gap-2">
                                {shiftLogs[activeResident.id + ':' + shift.id] && (
                                    <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t({ es: 'Registrado', en: 'Logged' })}</span>
                                )}
                                <select
                                    value={logStatus}
                                    onChange={e => setLogStatus(e.target.value)}
                                    className={`appearance-none text-[10px] font-bold uppercase px-2 py-1 rounded-full ${STATUS_CONFIG[logStatus].bg}`}
                                >
                                    <option value="stable">{t({ es: 'Estable', en: 'Stable' })}</option>
                                    <option value="attention">{t({ es: 'Necesita atención', en: 'Needs attention' })}</option>
                                    <option value="critical">{t({ es: 'Vigilancia crítica', en: 'Critical watch' })}</option>
                                </select>
                            </div>
                        </div>

                        {/* Current vitals display — real data when the flag is on */}
                        {useLiveResidents ? (
                            <LiveVitalsPanel residentId={activeResident.id} t={t} />
                        ) : VITALS_DATA[activeResident.id] && (
                            <div className="mb-4">
                                <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Últimos signos vitales (clic para detalle)', en: 'Latest Vitals (click for detail)' })}</p>
                                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                    {[
                                        { key: 'bp', label: { es: 'PA', en: 'BP' }, value: VITALS_DATA[activeResident.id].bp, icon: Heart, unit: 'mmHg', status: VITALS_DATA[activeResident.id].bpTrend },
                                        { key: 'glucose', label: { es: 'Glucosa', en: 'Glucose' }, value: VITALS_DATA[activeResident.id].glucose, icon: Droplets, unit: 'mg/dL', status: vitalStatus('glucose', VITALS_DATA[activeResident.id].glucose) },
                                        { key: 'temp', label: { es: 'Temp', en: 'Temp' }, value: VITALS_DATA[activeResident.id].temp, icon: Thermometer, unit: 'C', status: vitalStatus('temp', VITALS_DATA[activeResident.id].temp) },
                                        { key: 'spo2', label: { es: 'SpO2', en: 'SpO2' }, value: VITALS_DATA[activeResident.id].spo2, icon: Wind, unit: '%', status: vitalStatus('spo2', VITALS_DATA[activeResident.id].spo2) },
                                        { key: 'hr', label: { es: 'FC', en: 'HR' }, value: VITALS_DATA[activeResident.id].hr, icon: Activity, unit: 'bpm', status: vitalStatus('hr', VITALS_DATA[activeResident.id].hr) },
                                        { key: 'pain', label: { es: 'Dolor', en: 'Pain' }, value: VITALS_DATA[activeResident.id].pain, icon: CircleAlert, unit: '/10', status: vitalStatus('pain', VITALS_DATA[activeResident.id].pain) },
                                    ].map(v => {
                                        const Icon = v.icon
                                        const colors = { normal: 'border-emerald-500/20 bg-emerald-500/10', warning: 'border-amber-500/20 bg-amber-500/10', critical: 'border-red-500/20 bg-red-500/10', stable: 'border-emerald-500/20 bg-emerald-500/10', up: 'border-amber-500/20 bg-amber-500/10', down: 'border-sky-500/20 bg-sky-500/10' }
                                        const textColors = { normal: 'text-emerald-700', warning: 'text-amber-700', critical: 'text-red-700', stable: 'text-emerald-700', up: 'text-amber-700', down: 'text-sky-700' }
                                        return (
                                            <div
                                                key={v.key}
                                                onClick={() => setSelectedVitalsResident(activeResident)}
                                                className={`p-2.5 rounded-xl border text-center cursor-pointer hover:shadow-sm transition-all ${colors[v.status] || colors.normal}`}
                                            >
                                                <Icon className={`w-3.5 h-3.5 mx-auto mb-1 ${textColors[v.status] || textColors.normal}`} />
                                                <p className="text-[9px] font-semibold text-brand-muted uppercase">{t(v.label)}</p>
                                                <p className={`text-sm font-bold ${textColors[v.status] || textColors.normal}`}>{v.value}</p>
                                                <p className="text-[9px] text-brand-muted">{v.unit}</p>
                                            </div>
                                        )
                                    })}
                                </div>
                                {VITALS_DATA[activeResident.id].notes && (
                                    <p className="text-[11px] text-brand-muted mt-2 p-2 bg-white/40 rounded-xl border border-white/60">
                                        <Info className="w-3 h-3 inline mr-1 text-brand-muted" />{t(VITALS_DATA[activeResident.id].notes)}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Record a vital (write path) — live data only */}
                        {useLiveResidents && <QuickVitalRecorder residentId={activeResident.id} t={t} />}

                        {/* Record meal intake (write path) — live data only. Both feed the
                            conflict engine, which auto-evaluates after each write. */}
                        {useLiveResidents && <QuickMealRecorder residentId={activeResident.id} t={t} />}

                        {/* Generate a printable / downloadable report from real data. */}
                        {useLiveResidents && (
                            <button
                                onClick={() => window.open(`/report/${activeResident.id}`, '_blank')}
                                className="flex items-center gap-1.5 px-3 py-1.5 mb-4 rounded-xl text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                                <FileText className="w-3.5 h-3.5" /> {t({ es: 'Generar reporte del residente', en: 'Generate resident report' })}
                            </button>
                        )}

                        {/* Previous shift log if exists */}
                        {shiftLogs[activeResident.id + ':' + shift.id] && (
                            <div className="p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10 mb-4">
                                <p className="text-[10px] font-semibold text-brand-primary uppercase mb-1">{t({ es: 'Registrado previamente en este turno', en: 'Previously Logged This Shift' })}</p>
                                <p className="text-[10px] text-brand-muted">{t({ es: 'Registrado el', en: 'Logged at' })} {shiftLogs[activeResident.id + ':' + shift.id].timestamp}</p>
                            </div>
                        )}

                        {/* Log fields */}
                        <div className="space-y-3">
                            {[
                                { key: 'vitals', label: { es: 'Actualización de signos vitales', en: 'Vital Signs Update' }, placeholder: { es: 'PA, glucosa, temperatura, SpO2, FC, nivel de dolor...', en: 'BP, glucose, temp, SpO2, HR, pain level...' }, icon: Heart },
                                { key: 'medications', label: { es: 'Medicamentos administrados', en: 'Medications Administered' }, placeholder: { es: 'Confirmar medicamentos administrados, hora, cualquier incidencia...', en: 'Confirm medications given, time, any issues...' }, icon: Shield },
                                { key: 'observations', label: { es: 'Observaciones clínicas', en: 'Clinical Observations' }, placeholder: { es: 'Observaciones, cambios o preocupaciones relevantes...', en: 'Notable observations, changes, concerns...' }, icon: Eye },
                                { key: 'mood', label: { es: 'Estado de ánimo y conducta', en: 'Mood & Behavior' }, placeholder: { es: 'Estado emocional, participación, interacción social...', en: 'Emotional state, engagement, social interaction...' }, icon: Activity },
                            ].map(f => {
                                const Icon = f.icon
                                return (
                                    <div key={f.key}>
                                        <label className="flex items-center gap-1.5 text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">
                                            <Icon className="w-3 h-3" /> {t(f.label)}
                                        </label>
                                        <textarea
                                            rows={2} value={logFields[f.key]}
                                            onChange={e => setLogFields({ ...logFields, [f.key]: e.target.value })}
                                            className="w-full px-3 py-2 text-xs glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                                            placeholder={t(f.placeholder)}
                                        />
                                    </div>
                                )
                            })}
                        </div>

                        <div className="flex items-center gap-3 mt-4">
                            <button onClick={saveShiftLog} className="btn-primary flex items-center gap-2 px-5 py-2.5 text-xs">
                                <Send className="w-3.5 h-3.5" /> {t({ es: 'Enviar bitácora de turno', en: 'Submit Shift Log' })}
                            </button>
                            {logSaved && (
                                <span className="text-xs font-medium text-emerald-600 flex items-center gap-1" style={{ animation: 'modalIn 0.2s ease-out' }}>
                                    <CheckCircle2 className="w-3.5 h-3.5" /> {t({ es: 'Guardado correctamente', en: 'Saved successfully' })}
                                </span>
                            )}
                        </div>
                    </SectionCard>

                    {/* Log completion tracker */}
                    <SectionCard title={t({ es: 'Avance de la bitácora de turno', en: 'Shift Log Completion' })} icon={ClipboardCheck} subtitle={t({ es: `${residents.filter(r => shiftLogs[r.id + ':' + shift.id]).length}/${residents.length} residentes registrados en este turno`, en: `${residents.filter(r => shiftLogs[r.id + ':' + shift.id]).length}/${residents.length} residents logged this shift` })}>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {residents.map(r => {
                                const logged = !!shiftLogs[r.id + ':' + shift.id]
                                return (
                                    <div key={r.id} className={`p-2.5 rounded-xl border text-center ${logged ? 'border-emerald-500/20 bg-emerald-500/10' : 'border-white/60 bg-white/40'}`}>
                                        {logged ? <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto mb-1" /> : <Circle className="w-4 h-4 text-gray-300 mx-auto mb-1" />}
                                        <p className="text-[11px] font-semibold text-brand-dark truncate">{r.name.split(' ')[0]}</p>
                                        <p className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {r.room}</p>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                      </>
                    )}
                </div>
            )}

            {/* ── SECTION: MEAL VALIDATION ── */}
            {activeSection === 'meals' && (
                <SectionCard title={t({ es: 'Lista de validación de comidas', en: 'Meal Validation Checklist' })} icon={UserCheck} subtitle={t({ es: 'Cambia el estado -- registra el consumo de todos los residentes', en: 'Toggle status -- track intake across all residents' })}>
                    {(() => {
                        const mealData = MEALS_TODAY.map(m => {
                            const override = mealOverrides[m.residentId]
                            const eaten = override || m.eaten
                            return { ...m, eaten }
                        })
                        const fullCount = mealData.filter(m => m.eaten === 'full').length
                        const partialCount = mealData.filter(m => m.eaten === 'partial').length
                        const refusedCount = mealData.filter(m => m.eaten === 'refused').length
                        const naCount = mealData.filter(m => m.eaten === 'n/a').length
                        const avgCalories = Math.round(mealData.reduce((sum, m) => sum + (EATEN_CONFIG[m.eaten]?.pct || 0) * m.calories / 100, 0) / mealData.filter(m => m.eaten !== 'n/a').length)

                        return (
                            <div>
                                {/* Summary bar */}
                                <div className="flex flex-wrap items-center gap-3 p-3 glass-panel mb-4">
                                    <span className="text-xs font-semibold text-brand-dark">{t({ es: 'Resumen:', en: 'Summary:' })}</span>
                                    <span className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 rounded-full font-semibold">{fullCount} {t({ es: 'Completos', en: 'Full' })}</span>
                                    <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-700 border border-amber-500/20 rounded-full font-semibold">{partialCount} {t({ es: 'Parciales', en: 'Partial' })}</span>
                                    <span className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-700 border border-red-500/20 rounded-full font-semibold">{refusedCount} {t({ es: 'Rechazados', en: 'Refused' })}</span>
                                    <span className="text-[10px] px-2 py-0.5 bg-gray-500/10 text-gray-500 border border-gray-500/20 rounded-full font-semibold">{naCount} N/A</span>
                                    <span className="ml-auto text-[10px] font-semibold text-brand-muted">{t({ es: 'Consumo est. promedio:', en: 'Avg Est. Intake:' })} <strong className="text-brand-dark">{avgCalories} kcal</strong></span>
                                </div>

                                {/* Meal cards */}
                                <div className="space-y-2">
                                    {mealData.map((m, i) => {
                                        const statusOptions = ['full', 'partial', 'refused', 'n/a']
                                        return (
                                            <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${m.eaten === 'refused' ? 'border-red-500/20 bg-red-500/5' : m.eaten === 'partial' ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/60 bg-white/40'}`}>
                                                <div className="flex-shrink-0">
                                                    {m.served ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-gray-300" />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-semibold text-brand-dark">{m.resident}</span>
                                                        <span className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {m.room}</span>
                                                    </div>
                                                    <p className="text-[11px] text-brand-muted">{t(m.dish)}</p>
                                                    {m.notes && <p className="text-[10px] text-amber-600 mt-0.5">{t(m.notes)}</p>}
                                                </div>
                                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                                    {statusOptions.map(s => (
                                                        <button
                                                            key={s}
                                                            onClick={() => toggleMealStatus(m.residentId, s)}
                                                            className={`text-[9px] font-bold uppercase px-2 py-1 rounded-full border transition-all ${m.eaten === s ? EATEN_CONFIG[s].bg : 'bg-white/40 text-gray-600 border-white/60 hover:bg-white/70'}`}
                                                        >
                                                            {t(EATEN_CONFIG[s].label)}
                                                        </button>
                                                    ))}
                                                </div>
                                                <span className="text-[10px] font-semibold text-brand-muted flex-shrink-0 w-12 text-right">
                                                    {Math.round(m.calories * (EATEN_CONFIG[m.eaten]?.pct || 0) / 100)} cal
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>

                                {/* Intake distribution chart */}
                                <div className="mt-6">
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Distribución del consumo', en: 'Intake Distribution' })}</p>
                                    <div className="h-48">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={[
                                                        { name: t({ es: 'Completo', en: 'Full' }), value: fullCount, fill: '#059669' },
                                                        { name: t({ es: 'Parcial', en: 'Partial' }), value: partialCount, fill: '#d97706' },
                                                        { name: t({ es: 'Rechazado', en: 'Refused' }), value: refusedCount, fill: '#dc2626' },
                                                        { name: 'N/A', value: naCount, fill: '#9ca3af' },
                                                    ].filter(d => d.value > 0)}
                                                    cx="50%" cy="50%" outerRadius={60} innerRadius={30}
                                                    dataKey="value" label={({ name, value }) => name + ': ' + value}
                                                    labelLine={false}
                                                >
                                                </Pie>
                                                <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                                <Legend wrapperStyle={{ fontSize: 10 }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        )
                    })()}
                </SectionCard>
            )}

            {/* ── SECTION: INCIDENTS ── */}
            {activeSection === 'incidents' && (
                <SectionCard title={t({ es: 'Registro de incidentes y escalamiento', en: 'Incident Log & Escalation' })} icon={AlertTriangle} subtitle={t({ es: incidentsView.length + ' incidentes activos', en: incidentsView.length + ' active incidents' })}>
                    <div className="space-y-3">
                        {/* Honest states: never show "all clear" while loading or broken. */}
                        {useLiveIncidents && incidentsLoading && (
                            <p className="text-xs text-brand-muted py-6 text-center">{t({ es: 'Cargando incidentes…', en: 'Loading incidents…' })}</p>
                        )}
                        {useLiveIncidents && incidentsError && !incidentsLoading && (
                            <p className="text-xs text-red-600 py-6 text-center">{t({ es: 'No se pudieron cargar los incidentes. Verifique la conexión.', en: 'Could not load incidents. Check the connection.' })}</p>
                        )}
                        {!(useLiveIncidents && (incidentsLoading || incidentsError)) && incidentsView.length === 0 && (
                            <p className="text-xs text-brand-muted py-6 text-center">{t({ es: 'Sin incidentes activos. Todo en orden.', en: 'No active incidents. All clear.' })}</p>
                        )}
                        {incidentsView.map(inc => {
                            const escConfig = ESCALATION_PIPELINE[inc.escalation]
                            return (
                                <div
                                    key={inc.id}
                                    onClick={() => setSelectedIncident(inc)}
                                    className={`p-4 rounded-xl border cursor-pointer glass-hover ${inc.severity === 'major' ? 'border-red-500/20 bg-red-500/5' : inc.severity === 'moderate' ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/60 bg-white/40'}`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-mono text-brand-muted">{inc.id}</span>
                                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${inc.severity === 'major' ? 'bg-red-500/10 text-red-700 border-red-500/20' : inc.severity === 'moderate' ? 'bg-amber-500/10 text-amber-700 border-amber-500/20' : 'bg-gray-500/10 text-gray-600 border-gray-500/20'}`}>{t(INCIDENT_SEVERITY_LABEL[inc.severity] || inc.severity)}</span>
                                            <span className="text-xs font-semibold text-brand-dark">{t(inc.type)}</span>
                                        </div>
                                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${escConfig.color}`}>{t(escConfig.label)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs text-brand-dark font-medium">{inc.resident}</span>
                                        <span className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {inc.room}</span>
                                        <span className="text-[10px] text-brand-muted ml-auto">{inc.date} {t({ es: 'a las', en: 'at' })} {inc.time}</span>
                                    </div>
                                    <p className="text-xs text-brand-muted line-clamp-2">{t(inc.description)}</p>

                                    {/* Mini escalation pipeline */}
                                    <div className="flex items-center gap-1 mt-3">
                                        {ESCALATION_ORDER.map((stage, i) => {
                                            const reached = ESCALATION_ORDER.indexOf(inc.escalation) >= i
                                            return (
                                                <div key={stage} className="flex items-center gap-1">
                                                    <div className={`w-2 h-2 rounded-full ${reached ? (stage === 'resolved' ? 'bg-emerald-500' : 'bg-brand-primary') : 'bg-gray-300'}`} />
                                                    <span className={`text-[9px] ${reached ? 'text-brand-dark font-semibold' : 'text-gray-400'}`}>{t(ESCALATION_PIPELINE[stage].label)}</span>
                                                    {i < ESCALATION_ORDER.length - 1 && <ArrowRight className={`w-3 h-3 ${reached ? 'text-brand-primary' : 'text-gray-300'}`} />}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: STAFF ROSTER ── */}
            {activeSection === 'roster' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Plantilla de personal y cobertura', en: 'Staff Roster & Coverage' })} icon={Users} subtitle={t({ es: 'Asignaciones de turno y avance de tareas', en: 'Shift assignments and task progress' })}>
                        <div className="space-y-2">
                            {STAFF_DATA.map(s => {
                                const isCurrentShift = s.shift === shift.id
                                const taskPct = s.tasksTotal > 0 ? Math.round((s.tasksCompleted / s.tasksTotal) * 100) : null
                                return (
                                    <div
                                        key={s.id}
                                        onClick={() => setSelectedStaff(s)}
                                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer glass-hover ${isCurrentShift ? 'border-emerald-500/20 bg-emerald-500/10' : 'border-white/60 bg-white/40'}`}
                                    >
                                        <Circle className={`w-3 h-3 fill-current flex-shrink-0 ${s.status === 'on-duty' ? 'text-emerald-500' : s.status === 'scheduled' ? 'text-sky-400' : 'text-gray-300'}`} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-semibold text-brand-dark">{s.name}</span>
                                                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${s.status === 'on-duty' ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' : s.status === 'scheduled' ? 'bg-sky-500/10 text-sky-700 border-sky-500/20' : 'bg-gray-500/10 text-gray-500 border-gray-500/20'}`}>{t(SHIFTS.find(sh => sh.id === s.shift)?.label || s.shift)}</span>
                                                <span className="text-[10px] text-brand-muted">{t(s.role)}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-[10px] text-brand-muted">{t({ es: 'Habitaciones:', en: 'Rooms:' })} {s.rooms.length > 0 ? s.rooms.join(', ') : 'N/A'}</span>
                                                {s.specialNote && <span className="text-[10px] text-amber-600 font-medium">-- {t(s.specialNote)}</span>}
                                            </div>
                                        </div>
                                        {taskPct !== null && (
                                            <div className="flex flex-col items-end flex-shrink-0">
                                                <span className={`text-sm font-bold font-display ${taskPct >= 80 ? 'text-emerald-600' : taskPct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{taskPct}%</span>
                                                <span className="text-[9px] text-brand-muted">{s.tasksCompleted}/{s.tasksTotal} {t({ es: 'tareas', en: 'tasks' })}</span>
                                            </div>
                                        )}
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    {/* Shift Coverage Timeline */}
                    <SectionCard title={t({ es: 'Línea de tiempo de cobertura 24 horas', en: '24-Hour Coverage Timeline' })} icon={CalendarDays} subtitle={t({ es: 'Cobertura de enfermería en todos los turnos', en: 'Nurse coverage across all shifts' })}>
                        <div className="h-48">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={SHIFT_TIMELINE} layout="vertical" margin={{ top: 5, right: 10, left: 60, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis type="number" domain={[0, 24]} tick={{ fontSize: 10 }} stroke="#9ca3af" tickCount={9} />
                                    <YAxis type="category" dataKey="nurse" tick={{ fontSize: 10 }} stroke="#9ca3af" width={55} />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v, name) => {
                                        if (name === 'start') return [v + ':00', t({ es: 'Inicio', en: 'Start' })]
                                        return [v + ':00', t({ es: 'Fin', en: 'End' })]
                                    }} />
                                    <Bar dataKey="end" radius={[0, 4, 4, 0]} name={t({ es: 'Cobertura', en: 'Coverage' })}>
                                        {SHIFT_TIMELINE.map((entry, i) => (
                                            <Cell key={i} fill={entry.color} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex items-center gap-4 mt-2 justify-center">
                            <span className="flex items-center gap-1.5 text-[10px] text-brand-muted"><div className="w-3 h-3 rounded bg-amber-400" /> {t({ es: 'Matutino', en: 'Morning' })}</span>
                            <span className="flex items-center gap-1.5 text-[10px] text-brand-muted"><div className="w-3 h-3 rounded bg-sky-400" /> {t({ es: 'Vespertino', en: 'Afternoon' })}</span>
                            <span className="flex items-center gap-1.5 text-[10px] text-brand-muted"><div className="w-3 h-3 rounded bg-indigo-400" /> {t({ es: 'Nocturno', en: 'Night' })}</span>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ── SECTION: SPECIALIST INSTRUCTIONS ── */}
            {activeSection === 'instructions' && (
                <SectionCard title={t({ es: 'Órdenes de especialistas', en: 'Specialist Instructions Feed' })} icon={Stethoscope} subtitle={t({ es: `${ordersConfirmedCount}/${SPECIALIST_ORDERS.length} confirmadas`, en: `${ordersConfirmedCount}/${SPECIALIST_ORDERS.length} confirmed` })}
                    headerRight={
                        <div className="flex items-center gap-1">
                            {['all', 'pending', 'confirmed', 'overdue'].map(f => (
                                <button key={f} onClick={() => setInstructionFilter(f)} className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border transition-all ${instructionFilter === f ? 'bg-brand-primary text-white border-brand-primary' : 'bg-white/40 text-brand-muted border-white/60 hover:bg-white/70'}`}>{t(INSTRUCTION_FILTER_LABEL[f])}</button>
                            ))}
                        </div>
                    }
                >
                    <div className="space-y-2">
                        {SPECIALIST_ORDERS.filter(o => {
                            if (instructionFilter === 'all') return true
                            if (instructionFilter === 'confirmed') return !!orderConfirms[o.id]
                            if (instructionFilter === 'pending') return !orderConfirms[o.id]
                            if (instructionFilter === 'overdue') return !orderConfirms[o.id] && new Date(o.deadline) < new Date()
                            return true
                        }).map(order => {
                            const confirmed = orderConfirms[order.id]
                            const isOverdue = !confirmed && new Date(order.deadline) < new Date()
                            const deadlineDate = new Date(order.deadline)
                            const diffMs = deadlineDate - new Date()
                            const diffH = Math.floor(diffMs / 3600000)
                            const diffM = Math.floor((diffMs % 3600000) / 60000)
                            const countdown = diffMs > 0 ? (diffH > 0 ? diffH + 'h ' + diffM + 'm' : diffM + 'm') : t({ es: 'Vencido', en: 'Overdue' })

                            const priorityColors = {
                                critical: 'border-red-500/20 bg-red-500/10',
                                high: 'border-amber-500/20 bg-amber-500/5',
                                medium: 'border-white/60 bg-white/40',
                            }
                            const priorityBadge = {
                                critical: 'bg-red-500/10 text-red-700 border border-red-500/20',
                                high: 'bg-amber-500/10 text-amber-700 border border-amber-500/20',
                                medium: 'bg-gray-500/10 text-gray-600 border border-gray-500/20',
                            }

                            return (
                                <div key={order.id} className={`p-3 rounded-xl border transition-all ${confirmed ? 'border-emerald-500/20 bg-emerald-500/10 opacity-75' : isOverdue ? 'border-red-500/30 bg-red-500/10 animate-pulse' : priorityColors[order.priority]}`}>
                                    <div className="flex items-start gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                <span className="text-xs font-semibold text-brand-dark">{order.resident}</span>
                                                <span className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {order.room}</span>
                                                <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${priorityBadge[order.priority]}`}>{t(PRIORITY_LABEL[order.priority] || order.priority)}</span>
                                                {!confirmed && (
                                                    <span className={`text-[9px] font-semibold ml-auto flex items-center gap-1 ${isOverdue ? 'text-red-600' : diffH < 2 ? 'text-amber-600' : 'text-brand-muted'}`}>
                                                        <Timer className="w-3 h-3" /> {countdown}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-brand-dark leading-relaxed">{t(order.instruction)}</p>
                                            <div className="flex items-center gap-2 mt-1.5">
                                                <span className="text-[10px] text-brand-muted">{order.specialist} ({t(order.role)})</span>
                                                <span className="text-[10px] text-brand-muted">-- {order.date}</span>
                                            </div>
                                        </div>
                                        <div className="flex-shrink-0">
                                            {confirmed ? (
                                                <div className="flex flex-col items-center">
                                                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                                    <span className="text-[9px] text-emerald-600 mt-0.5">{t({ es: 'Confirmada', en: 'Confirmed' })}</span>
                                                </div>
                                            ) : (
                                                <button onClick={(e) => { e.stopPropagation(); confirmOrder(order.id) }} className={`text-[10px] font-semibold px-3 py-1.5 rounded-xl border transition-all ${isOverdue ? 'bg-red-500/10 text-red-700 border-red-500/20 hover:bg-red-500/20' : 'bg-amber-500/10 text-amber-700 border-amber-500/20 hover:bg-amber-500/20'}`}>
                                                    {t({ es: 'Confirmar', en: 'Confirm' })}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {confirmed && (
                                        <p className="text-[10px] text-emerald-600 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {t({ es: 'Confirmada el', en: 'Confirmed at' })} {confirmed}</p>
                                    )}
                                </div>
                            )
                        })}
                        {SPECIALIST_ORDERS.filter(o => {
                            if (instructionFilter === 'pending') return !orderConfirms[o.id]
                            if (instructionFilter === 'confirmed') return !!orderConfirms[o.id]
                            if (instructionFilter === 'overdue') return !orderConfirms[o.id] && new Date(o.deadline) < new Date()
                            return false
                        }).length === 0 && instructionFilter !== 'all' && (
                            <div className="text-center py-6">
                                <BadgeCheck className="w-6 h-6 text-gray-300 mx-auto mb-2" />
                                <p className="text-xs text-brand-muted">{t({ es: 'Sin instrucciones en esta vista', en: 'No instructions in this view' })}</p>
                            </div>
                        )}
                    </div>
                </SectionCard>
            )}

            {/* ── MODALS ── */}
            {selectedIncident && (
                <Modal onClose={() => setSelectedIncident(null)}>
                    {selectedIncident.isReal ? (
                        <RealIncidentModal
                            incident={selectedIncident}
                            notes={incidentNotes[selectedIncident.id] || []}
                            onAddNote={(text) => addIncidentNote(selectedIncident.id, text)}
                            onClose={() => setSelectedIncident(null)}
                        />
                    ) : (
                        <IncidentDetailModal
                            incident={selectedIncident}
                            notes={incidentNotes[selectedIncident.id] || []}
                            onAddNote={(text) => addIncidentNote(selectedIncident.id, text)}
                            onClose={() => setSelectedIncident(null)}
                        />
                    )}
                </Modal>
            )}

            {selectedStaff && (
                <Modal onClose={() => setSelectedStaff(null)}>
                    <StaffDetailModal staff={selectedStaff} residents={ALL_RESIDENTS} onClose={() => setSelectedStaff(null)} />
                </Modal>
            )}

            {selectedVitalsResident && (
                <Modal onClose={() => setSelectedVitalsResident(null)}>
                    <VitalsDetailModal resident={selectedVitalsResident} vitals={VITALS_DATA[selectedVitalsResident.id]} onClose={() => setSelectedVitalsResident(null)} />
                </Modal>
            )}

            {/* SECTION: My Profile */}
            {activeSection === 'profile' && (
                <div className="space-y-6">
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
                                <button onClick={() => setEditingProfile(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn text-brand-dark">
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
                    <ProfileEditModal profile={profile} onClose={() => setEditingProfile(false)} onSave={(updated) => { setProfile(updated); saveProfile(updated); setEditingProfile(false) }} />
                </Modal>
            )}
        </DashboardShell>
    )
}

/* ================================================================
   SUB-COMPONENTS
   ================================================================ */

function SectionCard({ title, icon: Icon, subtitle, headerRight, children }) {
    return (
        <div className="glass-card overflow-hidden">
            <div className="px-5 py-4 border-b hairline flex items-center gap-3">
                <Icon className="w-5 h-5 text-brand-accent flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-brand-dark">{title}</h3>
                    {subtitle && <p className="text-[11px] text-brand-muted">{subtitle}</p>}
                </div>
                {headerRight}
            </div>
            <div className="p-5">{children}</div>
        </div>
    )
}

function Modal({ onClose, children }) {
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-brand-dark/30 backdrop-blur-sm" />
            <div className="relative glass-modal w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()} style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                {children}
            </div>
        </div>
    )
}

function NoteSection({ notes, onAddNote }) {
    const { t } = useLanguage()
    const [showForm, setShowForm] = useState(false)
    const [text, setText] = useState('')
    const [justSaved, setJustSaved] = useState(false)

    const handleSave = () => {
        if (!text.trim()) return
        onAddNote(text.trim())
        setText('')
        setShowForm(false)
        setJustSaved(true)
        setTimeout(() => setJustSaved(false), 2500)
    }

    return (
        <div>
            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">
                {t({ es: 'Notas de enfermería', en: 'Nursing Notes' })} {notes.length > 0 && <span className="text-brand-primary">({notes.length})</span>}
            </p>
            {notes.length > 0 && (
                <div className="space-y-2 mb-3">
                    {notes.map((note, i) => (
                        <div key={i} className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                            <div className="flex items-start gap-2">
                                <FileText className="w-3.5 h-3.5 text-blue-500 mt-0.5 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-brand-dark leading-relaxed">{note.text}</p>
                                    <p className="text-[10px] text-brand-muted mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {note.timestamp}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {notes.length === 0 && !showForm && (
                <div className="p-3 rounded-xl bg-white/40 border border-white/60 text-center mb-3">
                    <p className="text-xs text-brand-muted">{t({ es: 'Aún no se han agregado notas de enfermería', en: 'No nursing notes added yet' })}</p>
                </div>
            )}
            {showForm && (
                <div className="glass-panel p-3 space-y-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <textarea autoFocus rows={3} value={text} onChange={e => setText(e.target.value)}
                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                        placeholder={t({ es: 'Escribe una observación de enfermería, acción de seguimiento o nota de cuidado...', en: 'Enter nursing observation, follow-up action, or care note...' })} />
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => { setShowForm(false); setText('') }} className="px-3 py-1.5 text-xs font-medium text-brand-muted hover:text-brand-dark transition-colors rounded-xl">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                        <button onClick={handleSave} disabled={!text.trim()} className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors ${text.trim() ? 'btn-primary' : 'rounded-xl bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
                            <Send className="w-3 h-3" /> {t({ es: 'Guardar nota', en: 'Save Note' })}
                        </button>
                    </div>
                </div>
            )}
            {justSaved && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <p className="text-xs font-medium text-emerald-700">{t({ es: 'Nota de enfermería guardada correctamente', en: 'Nursing note saved successfully' })}</p>
                </div>
            )}
            <button onClick={() => setShowForm(true)} disabled={showForm} className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${showForm ? 'bg-white/40 text-gray-400 border border-white/60 cursor-default' : 'glass-btn text-brand-dark'}`}>
                <Plus className="w-3.5 h-3.5" /> {t({ es: 'Agregar nota de enfermería', en: 'Add Nursing Note' })}
            </button>
        </div>
    )
}

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

// Detail modal for a REAL (API) incident — renders only the fields we actually
// store, cleanly, instead of the rich sample-only layout below.
function RealIncidentModal({ incident, notes, onAddNote, onClose }) {
    const { t } = useLanguage()
    const isModerate = incident.severity === 'moderate' || incident.severity === 'major'
    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${isModerate ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3">
                    <AlertTriangle className={`w-5 h-5 ${isModerate ? 'text-amber-600' : 'text-gray-500'}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Incidente', en: 'Incident' })} {incident.id} -- {t(incident.type)}</h3>
                        <p className="text-[11px] text-brand-muted">{incident.resident} ({t({ es: 'Hab.', en: 'Rm' })} {incident.room}) -- {incident.date} {t({ es: 'a las', en: 'at' })} {incident.time}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                {/* Escalation pipeline (from status) */}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Estado de escalamiento', en: 'Escalation Status' })}</p>
                    <div className="flex items-center gap-1">
                        {ESCALATION_ORDER.map((stage, i) => {
                            const reached = ESCALATION_ORDER.indexOf(incident.escalation) >= i
                            return (
                                <div key={stage} className="flex items-center gap-1 flex-1">
                                    <div className={`flex-1 p-2 rounded-lg border text-center ${reached ? ESCALATION_PIPELINE[stage].color : 'bg-white/40 border-white/60 text-gray-400'}`}>
                                        <span className="text-[10px] font-bold uppercase">{t(ESCALATION_PIPELINE[stage].label)}</span>
                                    </div>
                                    {i < ESCALATION_ORDER.length - 1 && <ArrowRight className={`w-3 h-3 flex-shrink-0 ${reached ? 'text-brand-primary' : 'text-gray-300'}`} />}
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Descripción', en: 'Description' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{incident.description}</p>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Severidad', en: 'Severity' })}</p>
                        <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                            <p className="text-xs font-medium text-brand-dark">{t(INCIDENT_SEVERITY_LABEL[incident.severity] || incident.severity)}</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Estado', en: 'Status' })}</p>
                        <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                            <p className="text-xs font-medium text-brand-dark">{t(incident.statusLabel)}</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Lugar', en: 'Location' })}</p>
                        <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                            <p className="text-xs font-medium text-brand-dark">{incident.location || '—'}</p>
                        </div>
                    </div>
                </div>

                {incident.resolution && (
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Resolución', en: 'Resolution' })}</p>
                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                            <p className="text-sm text-emerald-800 leading-relaxed">{incident.resolution}</p>
                        </div>
                    </div>
                )}

                <NoteSection notes={notes} onAddNote={onAddNote} />
            </div>
        </div>
    )
}

function IncidentDetailModal({ incident, notes, onAddNote, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${incident.severity === 'moderate' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3">
                    <AlertTriangle className={`w-5 h-5 ${incident.severity === 'moderate' ? 'text-amber-600' : 'text-gray-500'}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Incidente', en: 'Incident' })} {incident.id} -- {t(incident.type)}</h3>
                        <p className="text-[11px] text-brand-muted">{incident.resident} ({t({ es: 'Hab.', en: 'Rm' })} {incident.room}) -- {incident.date} {t({ es: 'a las', en: 'at' })} {incident.time}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                {/* Escalation pipeline */}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Estado de escalamiento', en: 'Escalation Status' })}</p>
                    <div className="flex items-center gap-1">
                        {ESCALATION_ORDER.map((stage, i) => {
                            const reached = ESCALATION_ORDER.indexOf(incident.escalation) >= i
                            return (
                                <div key={stage} className="flex items-center gap-1 flex-1">
                                    <div className={`flex-1 p-2 rounded-lg border text-center ${reached ? ESCALATION_PIPELINE[stage].color : 'bg-white/40 border-white/60 text-gray-400'}`}>
                                        <span className="text-[10px] font-bold uppercase">{t(ESCALATION_PIPELINE[stage].label)}</span>
                                    </div>
                                    {i < ESCALATION_ORDER.length - 1 && <ArrowRight className={`w-3 h-3 flex-shrink-0 ${reached ? 'text-brand-primary' : 'text-gray-300'}`} />}
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Descripción', en: 'Description' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(incident.description)}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Valoración de lesiones', en: 'Injury Assessment' })}</p>
                        <div className={`p-3 rounded-xl border ${incident.noInjury ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'}`}>
                            <p className={`text-xs font-medium ${incident.noInjury ? 'text-emerald-700' : 'text-amber-700'}`}>{t(incident.injury)}</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Reportado por', en: 'Reported By' })}</p>
                        <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                            <p className="text-xs font-medium text-brand-dark">{incident.reportedBy}</p>
                        </div>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Respuesta inmediata', en: 'Immediate Response' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(incident.immediateResponse)}</p>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Acciones de seguimiento', en: 'Follow-Up Actions' })}</p>
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <p className="text-sm text-blue-800 leading-relaxed">{t(incident.followUp)}</p>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Factores del entorno', en: 'Environment Factors' })}</p>
                    <div className="flex flex-wrap gap-1.5">
                        {incident.environmentFactors.map((f, i) => (
                            <span key={i} className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-700">{t(f)}</span>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    <span className="text-[10px] text-brand-muted mr-1">{t({ es: 'Notificado a:', en: 'Notified:' })}</span>
                    {incident.notified.map((n, j) => (
                        <span key={j} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">{t(n)}</span>
                    ))}
                </div>

                <NoteSection notes={notes} onAddNote={onAddNote} />
            </div>
        </div>
    )
}

function StaffDetailModal({ staff, residents, onClose }) {
    const { t } = useLanguage()
    const assignedResidents = residents.filter(r => staff.rooms.includes(r.room))
    const staffShiftLabel = t(SHIFTS.find(s => s.id === staff.shift)?.label || staff.shift)
    return (
        <div>
            <div className="px-6 py-4 border-b bg-white/40 hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{staff.name}</h3>
                        <p className="text-[11px] text-brand-muted">{t(staff.role)} -- {t({ es: `Turno ${staffShiftLabel}`, en: `${staffShiftLabel} shift` })} -- {staff.phone}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                    <div className={`p-3 rounded-xl border text-center ${staff.status === 'on-duty' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/40 border-white/60'}`}>
                        <p className="text-[10px] uppercase font-semibold tracking-wider text-brand-muted">{t({ es: 'Estado', en: 'Status' })}</p>
                        <p className={`text-sm font-bold font-display mt-0.5 ${staff.status === 'on-duty' ? 'text-emerald-700' : 'text-gray-600'}`}>{t(STAFF_STATUS_LABEL[staff.status] || staff.status)}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-white/60 bg-white/40 text-center">
                        <p className="text-[10px] uppercase font-semibold tracking-wider text-brand-muted">{t({ es: 'Habitaciones', en: 'Rooms' })}</p>
                        <p className="text-sm font-bold font-display mt-0.5 text-brand-dark">{staff.rooms.length || '--'}</p>
                    </div>
                    {staff.tasksTotal > 0 && (
                        <div className="p-3 rounded-xl border border-white/60 bg-white/40 text-center">
                            <p className="text-[10px] uppercase font-semibold tracking-wider text-brand-muted">{t({ es: 'Tareas', en: 'Tasks' })}</p>
                            <p className="text-sm font-bold font-display mt-0.5 text-brand-dark">{staff.tasksCompleted}/{staff.tasksTotal}</p>
                        </div>
                    )}
                </div>

                {staff.specialNote && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                        <p className="text-xs text-amber-700 font-medium">{t(staff.specialNote)}</p>
                    </div>
                )}

                {assignedResidents.length > 0 && (
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Residentes asignados', en: 'Assigned Residents' })}</p>
                        <div className="space-y-1.5">
                            {assignedResidents.map(r => {
                                const st = STATUS_CONFIG[r.status]
                                return (
                                    <div key={r.id} className={`flex items-center gap-3 p-2.5 rounded-xl border ${r.status === 'critical' ? 'border-red-500/20 bg-red-500/5' : r.status === 'attention' ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/60 bg-white/40'}`}>
                                        <Circle className={`w-2.5 h-2.5 fill-current ${st.dot}`} />
                                        <div className="flex-1 min-w-0">
                                            <span className="text-xs font-semibold text-brand-dark">{r.name}</span>
                                            <p className="text-[10px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {r.room} -- {r.conditions.map(c => t(c)).join(', ')}</p>
                                        </div>
                                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${st.bg}`}>{t(st.label)}</span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

function VitalsDetailModal({ resident, vitals, onClose }) {
    const { t } = useLanguage()
    const vitalsList = [
        { key: 'bp', label: { es: 'Presión arterial', en: 'Blood Pressure' }, value: vitals.bp, prev: vitals.prevBp, icon: Heart, unit: 'mmHg', trend: vitals.bpTrend },
        { key: 'glucose', label: { es: 'Glucosa en sangre', en: 'Blood Glucose' }, value: vitals.glucose, prev: vitals.prevGlucose, icon: Droplets, unit: 'mg/dL', trend: vitals.glucoseTrend, status: vitalStatus('glucose', vitals.glucose) },
        { key: 'temp', label: { es: 'Temperatura', en: 'Temperature' }, value: vitals.temp, icon: Thermometer, unit: 'C', status: vitalStatus('temp', vitals.temp) },
        { key: 'spo2', label: { es: 'Saturación de oxígeno', en: 'Oxygen Saturation' }, value: vitals.spo2, icon: Wind, unit: '%', status: vitalStatus('spo2', vitals.spo2) },
        { key: 'hr', label: { es: 'Frecuencia cardiaca', en: 'Heart Rate' }, value: vitals.hr, icon: Activity, unit: 'bpm', status: vitalStatus('hr', vitals.hr) },
        { key: 'pain', label: { es: 'Nivel de dolor', en: 'Pain Level' }, value: vitals.pain, icon: CircleAlert, unit: '/10', status: vitalStatus('pain', vitals.pain) },
    ]

    return (
        <div>
            <div className="px-6 py-4 border-b bg-white/40 hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Heart className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Signos vitales', en: 'Vitals' })} -- {resident.name}</h3>
                        <p className="text-[11px] text-brand-muted">{t({ es: 'Hab.', en: 'Rm' })} {resident.room} -- {t({ es: 'Última actualización:', en: 'Last updated:' })} {vitals.lastUpdated}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-3">
                {vitalsList.map(v => {
                    const Icon = v.icon
                    const statusColors = { normal: 'border-emerald-500/20 bg-emerald-500/10', warning: 'border-amber-500/20 bg-amber-500/10', critical: 'border-red-500/20 bg-red-500/10' }
                    const textColors = { normal: 'text-emerald-700', warning: 'text-amber-700', critical: 'text-red-700' }
                    const st = v.status || (v.trend === 'up' ? 'warning' : 'normal')
                    return (
                        <div key={v.key} className={`flex items-center gap-3 p-3 rounded-xl border ${statusColors[st] || statusColors.normal}`}>
                            <Icon className={`w-5 h-5 flex-shrink-0 ${textColors[st] || textColors.normal}`} />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-brand-dark">{t(v.label)}</p>
                                {v.prev && <p className="text-[10px] text-brand-muted">{t({ es: 'Anterior:', en: 'Previous:' })} {v.prev}</p>}
                            </div>
                            <div className="text-right flex-shrink-0">
                                <p className={`text-lg font-bold font-display ${textColors[st] || textColors.normal}`}>{v.value}</p>
                                <p className="text-[10px] text-brand-muted">{v.unit}</p>
                            </div>
                            {v.trend && (
                                <div className="flex-shrink-0">
                                    {v.trend === 'up' ? <ArrowUpRight className="w-4 h-4 text-amber-500" /> : v.trend === 'down' ? <ArrowDownRight className="w-4 h-4 text-sky-500" /> : <Minus className="w-4 h-4 text-gray-400" />}
                                </div>
                            )}
                        </div>
                    )
                })}
                {vitals.notes && (
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Notas clínicas', en: 'Clinical Notes' })}</p>
                        <p className="text-sm text-brand-dark leading-relaxed">{t(vitals.notes)}</p>
                    </div>
                )}
            </div>
        </div>
    )
}

function ProfileField({ icon: Icon, label, value, valueColor }) {
    return (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white/40 border border-white/60">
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
    const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }))
    const fields = [
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' }, { key: 'title', label: { es: 'Puesto / Rol', en: 'Title / Role' }, type: 'text' },
        { key: 'license', label: { es: 'Número de licencia', en: 'License Number' }, type: 'text' }, { key: 'specialization', label: { es: 'Especialización', en: 'Specialization' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' }, { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'office', label: { es: 'Ubicación de oficina', en: 'Office Location' }, type: 'text' }, { key: 'institution', label: { es: 'Institución', en: 'Institution' }, type: 'text' },
        { key: 'education', label: { es: 'Formación', en: 'Education' }, type: 'text' }, { key: 'certifications', label: { es: 'Certificaciones', en: 'Certifications' }, type: 'text' },
        { key: 'shiftStart', label: { es: 'Inicio de turno', en: 'Shift Start' }, type: 'time' }, { key: 'shiftEnd', label: { es: 'Fin de turno', en: 'Shift End' }, type: 'time' },
    ]
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between bg-white/40">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div><h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar perfil', en: 'Edit Profile' })}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Actualiza tu información personal y profesional', en: 'Update your personal and professional information' })}</p></div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {fields.map(f => (
                        <div key={f.key}>
                            <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(f.label)}</label>
                            <input type={f.type} value={form[f.key] || ''} onChange={e => update(f.key, e.target.value)} className="w-full px-3 py-2 text-sm glass-input focus:outline-none text-brand-dark" />
                        </div>
                    ))}
                </div>
                <div>
                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Biografía', en: 'Bio' })}</label>
                    <textarea rows={3} value={form.bio || ''} onChange={e => update('bio', e.target.value)} className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark" />
                </div>
            </div>
            <div className="px-6 py-4 border-t hairline flex justify-end gap-2">
                <button onClick={onClose} className="px-4 py-2 text-sm font-medium glass-btn text-brand-dark">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                <button onClick={() => onSave(form)} className="btn-primary flex items-center gap-2 px-5 py-2 text-sm"><Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}</button>
            </div>
        </div>
    )
}
