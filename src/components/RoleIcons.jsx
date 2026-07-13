import {
    Stethoscope, HeartPulse, Brain, Dumbbell, Salad, ChefHat,
    Syringe, Briefcase, DollarSign, Users, Activity, Home,
    ClipboardList, CalendarDays, AlertTriangle, Microscope,
    MessageSquare, Bot, Construction, UserRound, Smile
} from 'lucide-react'

// Per-role icon colors — LongevAi identity palette (distinct per role, on-brand)
const ROLE_ICONS = {
    gerontologist: { icon: Stethoscope, color: '#8B3FD9' },   // violeta
    geriatrician: { icon: HeartPulse, color: '#0E8C7E' },     // turquesa profundo
    'family-doctor': { icon: Activity, color: '#5B8DE5' },    // azul
    psychologist: { icon: Brain, color: '#6E2CA5' },          // magenta
    physiotherapist: { icon: Dumbbell, color: '#7A2FC9' },    // violeta-txt
    nutritionist: { icon: Salad, color: '#3F72CC' },          // azul-txt
    chef: { icon: ChefHat, color: '#241452' },                // índigo
    nursing: { icon: Syringe, color: '#5B8DE5' },             // azul
    ceo: { icon: Briefcase, color: '#8B3FD9' },               // violeta
    finance: { icon: DollarSign, color: '#0E8C7E' },          // turquesa profundo
    family: { icon: Users, color: '#6E2CA5' },                // magenta
    'patient-360': { icon: UserRound, color: '#241452' },     // índigo — expediente clínico
    'patient-portal': { icon: Smile, color: '#0E8C7E' },      // turquesa — autoservicio
}

export function RoleIcon({ roleId, size = 24, className = '' }) {
    const config = ROLE_ICONS[roleId]
    if (!config) return null
    const Icon = config.icon
    return <Icon size={size} color={config.color} className={className} />
}

export { ROLE_ICONS }

export {
    ClipboardList, CalendarDays, AlertTriangle, Microscope,
    MessageSquare, Bot, Construction, Home
}
