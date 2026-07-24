import { useState, useEffect, useRef } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'
import {
    Sun, Coffee, Utensils, Moon, Cookie, Heart, Smile, Meh, Frown,
    Laugh, Angry, Clock, MapPin, CheckCircle2, Circle, Pill, Calendar,
    Star, MessageCircle, Send, ThumbsUp, ThumbsDown, Sparkles, Users,
    Music, Flower2, BookOpen, Dumbbell, Palette, HandHeart
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import { useResidents } from '../data/nursing'
import PatientSelfPanel from '../components/PatientSelfPanel'

// The logged-in resident (simulated). First person, warm.
const RESIDENT = { firstName: 'Elena', fullName: 'Elena Rodríguez', room: '101' }

// -- MOCK DATA (module scope; plain strings) --

// Today's schedule: meals, activities, therapy.
const TODAY_SCHEDULE = [
    { time: '08:30', kind: 'meal', title: { es: 'Desayuno', en: 'Breakfast' }, place: { es: 'Comedor principal', en: 'Main dining room' }, note: { es: 'Avena con frutas y té', en: 'Oatmeal with fruit and tea' }, icon: Coffee },
    { time: '10:00', kind: 'activity', title: { es: 'Gimnasia suave', en: 'Gentle exercise' }, place: { es: 'Sala de actividades', en: 'Activities room' }, note: { es: 'Ejercicios sentada, muy tranquilos', en: 'Seated exercises, very relaxed' }, icon: Dumbbell },
    { time: '11:30', kind: 'therapy', title: { es: 'Fisioterapia', en: 'Physiotherapy' }, place: { es: 'Sala de terapia 1', en: 'Therapy room 1' }, note: { es: 'Con Marta, ejercicios de equilibrio', en: 'With Marta, balance exercises' }, icon: HandHeart },
    { time: '13:30', kind: 'meal', title: { es: 'Comida', en: 'Lunch' }, place: { es: 'Comedor principal', en: 'Main dining room' }, note: { es: 'Crema de verduras y pescado', en: 'Vegetable soup and fish' }, icon: Utensils },
    { time: '16:30', kind: 'activity', title: { es: 'Taller de música', en: 'Music workshop' }, place: { es: 'Salón común', en: 'Common room' }, note: { es: 'Cantamos canciones de siempre', en: 'We sing old favorites' }, icon: Music },
    { time: '17:30', kind: 'meal', title: { es: 'Merienda', en: 'Afternoon snack' }, place: { es: 'Comedor principal', en: 'Main dining room' }, note: { es: 'Yogur y galletas', en: 'Yogurt and cookies' }, icon: Cookie },
    { time: '20:00', kind: 'meal', title: { es: 'Cena', en: 'Dinner' }, place: { es: 'Comedor principal', en: 'Main dining room' }, note: { es: 'Tortilla y ensalada suave', en: 'Omelette and a light salad' }, icon: Moon },
]

const NEXT_APPOINTMENT = {
    title: { es: 'Revisión con el Dr. Gómez', en: 'Check-up with Dr. Gómez' },
    date: { es: 'Mañana, 2 de julio', en: 'Tomorrow, July 2' },
    time: '10:30',
    place: { es: 'Consultorio médico', en: 'Medical office' },
    note: { es: 'Una revisión de rutina. No necesitas prepararte, solo acude tranquila.', en: 'A routine check-up. No need to prepare, just come along and relax.' },
}

// Medication reminders (large check cards).
const INITIAL_MEDS = [
    { id: 'm1', time: '08:30', name: 'Amlodipino', dose: '10 mg', note: { es: 'Con el desayuno', en: 'With breakfast' }, done: true },
    { id: 'm2', time: '13:30', name: 'Metformina', dose: '750 mg', note: { es: 'Con la comida', en: 'With lunch' }, done: false },
    { id: 'm3', time: '20:00', name: 'Metformina', dose: '750 mg', note: { es: 'Con la cena', en: 'With dinner' }, done: false },
    { id: 'm4', time: '21:00', name: 'Vitamina D', dose: { es: '1 comprimido', en: '1 tablet' }, note: { es: 'Antes de dormir', en: 'Before bed' }, done: false },
]

// Mood over the week (1 = triste ... 5 = muy bien).
const MOOD_WEEK = [
    { day: { es: 'Lun', en: 'Mon' }, mood: 4 },
    { day: { es: 'Mar', en: 'Tue' }, mood: 3 },
    { day: { es: 'Mié', en: 'Wed' }, mood: 4 },
    { day: { es: 'Jue', en: 'Thu' }, mood: 5 },
    { day: { es: 'Vie', en: 'Fri' }, mood: 4 },
    { day: { es: 'Sáb', en: 'Sat' }, mood: 5 },
    { day: { es: 'Dom', en: 'Sun' }, mood: 4 },
]

// Today's menu.
const MENU = [
    { id: 'desayuno', label: { es: 'Desayuno', en: 'Breakfast' }, time: '08:30', icon: Coffee, dish: { es: 'Avena caliente con plátano y miel', en: 'Warm oatmeal with banana and honey' }, note: { es: 'Con té de manzanilla', en: 'With chamomile tea' } },
    { id: 'comida', label: { es: 'Comida', en: 'Lunch' }, time: '13:30', icon: Utensils, dish: { es: 'Crema de calabaza y merluza al horno', en: 'Pumpkin soup and baked hake' }, note: { es: 'Guarnición de puré suave', en: 'With a side of soft mashed potato' } },
    { id: 'merienda', label: { es: 'Merienda', en: 'Afternoon snack' }, time: '17:30', icon: Cookie, dish: { es: 'Yogur natural con galletas de avena', en: 'Plain yogurt with oatmeal cookies' }, note: { es: 'Fruta de temporada', en: 'Seasonal fruit' } },
    { id: 'cena', label: { es: 'Cena', en: 'Dinner' }, time: '20:00', icon: Moon, dish: { es: 'Tortilla francesa y ensalada tierna', en: 'French omelette and a tender salad' }, note: { es: 'Pan blando y fruta', en: 'Soft bread and fruit' } },
]

// Available / upcoming activities.
const ACTIVITIES = [
    { id: 'a1', title: { es: 'Taller de música', en: 'Music workshop' }, time: { es: 'Hoy, 16:30', en: 'Today, 4:30 PM' }, place: { es: 'Salón común', en: 'Common room' }, desc: { es: 'Cantamos canciones conocidas, sin prisa.', en: 'We sing familiar songs, no rush.' }, icon: Music },
    { id: 'a2', title: { es: 'Jardinería suave', en: 'Gentle gardening' }, time: { es: 'Mañana, 11:00', en: 'Tomorrow, 11:00 AM' }, place: { es: 'Terraza', en: 'Terrace' }, desc: { es: 'Cuidamos las plantas y tomamos el sol.', en: 'We tend the plants and enjoy the sun.' }, icon: Flower2 },
    { id: 'a3', title: { es: 'Club de lectura', en: 'Book club' }, time: { es: 'Mañana, 17:00', en: 'Tomorrow, 5:00 PM' }, place: { es: 'Biblioteca', en: 'Library' }, desc: { es: 'Leemos en voz alta y charlamos.', en: 'We read aloud and chat together.' }, icon: BookOpen },
    { id: 'a4', title: { es: 'Taller de pintura', en: 'Painting workshop' }, time: { es: 'Jueves, 16:00', en: 'Thursday, 4:00 PM' }, place: { es: 'Sala de actividades', en: 'Activities room' }, desc: { es: 'Pintamos con acuarelas, muy relajante.', en: 'We paint with watercolors, very relaxing.' }, icon: Palette },
    { id: 'a5', title: { es: 'Paseo acompañado', en: 'Accompanied walk' }, time: { es: 'Viernes, 10:30', en: 'Friday, 10:30 AM' }, place: { es: 'Jardín', en: 'Garden' }, desc: { es: 'Un paseo tranquilo por el jardín.', en: 'A calm walk through the garden.' }, icon: Users },
]

// Messages storage.
const MESSAGES_STORAGE_KEY = 'patient_portal_messages'

const DEFAULT_MESSAGES = [
    { id: 1, from: 'family', author: { es: 'Sofía (tu hija)', en: 'Sofía (your daughter)' }, text: { es: '¡Hola mamá! ¿Cómo amaneciste hoy? Te quiero mucho.', en: 'Hi Mom! How are you feeling this morning? I love you very much.' }, time: '09:12' },
    { id: 2, from: 'me', author: { es: 'Tú', en: 'You' }, text: { es: 'Muy bien, cariño. Hoy tengo música por la tarde.', en: 'Very well, sweetheart. I have music this afternoon.' }, time: '09:30' },
    { id: 3, from: 'care', author: { es: 'Enf. García', en: 'Nurse García' }, text: { es: 'Buenos días Elena, recuerde su fisioterapia a las 11:30.', en: 'Good morning Elena, remember your physiotherapy at 11:30.' }, time: '09:45' },
]

function loadMessages() {
    try {
        const data = localStorage.getItem(MESSAGES_STORAGE_KEY)
        return data ? JSON.parse(data) : DEFAULT_MESSAGES
    } catch { return DEFAULT_MESSAGES }
}

function saveMessages(msgs) {
    try { localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(msgs)) } catch { /* ignore */ }
}

// Mood check-in options (lucide face icons, no emojis).
const MOOD_OPTIONS = [
    { id: 5, icon: Laugh, label: { es: 'Muy bien', en: 'Great' }, color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
    { id: 4, icon: Smile, label: { es: 'Bien', en: 'Good' }, color: 'text-turquesa-txt', bg: 'bg-turquesa/10', border: 'border-turquesa/30' },
    { id: 3, icon: Meh, label: { es: 'Regular', en: 'Okay' }, color: 'text-azul-txt', bg: 'bg-azul/10', border: 'border-azul/30' },
    { id: 2, icon: Frown, label: { es: 'Un poco triste', en: 'A little sad' }, color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
    { id: 1, icon: Angry, label: { es: 'Mal', en: 'Not good' }, color: 'text-red-600', bg: 'bg-red-500/10', border: 'border-red-500/30' },
]

const KIND_CONFIG = {
    meal: { label: { es: 'Comida', en: 'Meal' }, bg: 'bg-turquesa/10', border: 'border-turquesa/25', text: 'text-turquesa-txt' },
    activity: { label: { es: 'Actividad', en: 'Activity' }, bg: 'bg-violeta/10', border: 'border-violeta/25', text: 'text-violeta-txt' },
    therapy: { label: { es: 'Terapia', en: 'Therapy' }, bg: 'bg-azul/10', border: 'border-azul/25', text: 'text-azul-txt' },
}

// -- MAIN COMPONENT --
export default function PatientPortal() {
    const { t, lang } = useLanguage()
    // Self-scoping: for a RESIDENT token useResidents() returns only themselves.
    const useLive = flags.api.residents && !flags.demoMode
    const { residents } = useResidents()
    const me = useLive ? (residents[0] ?? null) : null
    const [activeSection, setActiveSection] = useState('today')
    const [meds, setMeds] = useState(INITIAL_MEDS)
    const [todayMood, setTodayMood] = useState(null)
    const [mealFeedback, setMealFeedback] = useState({})
    const [joinedActivities, setJoinedActivities] = useState([])
    const [messages, setMessages] = useState(() => loadMessages())
    const [draft, setDraft] = useState('')

    useEffect(() => {
        saveMessages(messages)
    }, [messages])

    const today = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    const pendingMeds = meds.filter(m => !m.done).length

    const toggleMed = (id) => {
        setMeds(prev => prev.map(m => m.id === id ? { ...m, done: !m.done } : m))
    }

    const setFeedback = (mealId, value) => {
        setMealFeedback(prev => ({ ...prev, [mealId]: prev[mealId] === value ? null : value }))
    }

    const toggleJoin = (id) => {
        setJoinedActivities(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id])
    }

    const sendMessage = () => {
        const text = draft.trim()
        if (!text) return
        const entry = {
            id: Date.now(),
            from: 'me',
            author: t({ es: 'Tú', en: 'You' }),
            text,
            time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages(prev => [...prev, entry])
        setDraft('')
    }

    return (
        <DashboardShell
            roleId="patient-portal"
            roleTag={t({ es: 'Portal del paciente', en: 'Patient Portal' })}
            title={t({ es: 'Mi espacio', en: 'My space' })}
            tagline={t({ es: 'Tu día, a tu ritmo', en: 'Your day, at your pace' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={[]}
        >
            {activeSection === 'today' && (
                <TodaySection
                    t={t}
                    today={today}
                    meds={meds}
                    pendingMeds={pendingMeds}
                    toggleMed={toggleMed}
                    firstName={me?.firstName}
                />
            )}

            {activeSection === 'wellbeing' && (
                <>
                    {useLive && <PatientSelfPanel />}
                    <WellbeingSection
                        t={t}
                        todayMood={todayMood}
                        setTodayMood={setTodayMood}
                        firstName={me?.firstName}
                    />
                </>
            )}

            {activeSection === 'meals' && (
                <MealsSection
                    t={t}
                    mealFeedback={mealFeedback}
                    setFeedback={setFeedback}
                />
            )}

            {activeSection === 'activities' && (
                <ActivitiesSection
                    t={t}
                    joinedActivities={joinedActivities}
                    toggleJoin={toggleJoin}
                />
            )}

            {activeSection === 'messages' && (
                <MessagesSection
                    t={t}
                    messages={messages}
                    draft={draft}
                    setDraft={setDraft}
                    sendMessage={sendMessage}
                />
            )}
        </DashboardShell>
    )
}

// -- SECTION: TODAY --
function TodaySection({ t, today, meds, pendingMeds, toggleMed, firstName }) {
    return (
        <div className="space-y-6">
            {/* Warm greeting */}
            <div className="glass-card relative overflow-hidden p-6 sm:p-8">
                <div className="lv-aura lv-aura--turquesa" style={{ width: 260, height: 260, top: '-40%', right: '-10%' }} />
                <div className="lv-aura lv-aura--violeta" style={{ width: 220, height: 220, bottom: '-50%', left: '-5%' }} />
                <div className="relative flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/60 border border-white/70 flex items-center justify-center flex-shrink-0">
                        <Sun className="w-8 h-8 text-turquesa-txt" />
                    </div>
                    <div>
                        <h2 className="text-3xl sm:text-4xl font-display font-semibold text-brand-dark">
                            {t({ es: 'Hola', en: 'Hello' })}, {firstName || RESIDENT.firstName}
                        </h2>
                        <p className="text-lg text-brand-muted mt-1 capitalize">{today}</p>
                        <p className="text-lg text-brand-dark mt-3 max-w-xl">
                            {t({
                                es: 'Que tengas un día tranquilo y bonito. Aquí puedes ver tu agenda, tus medicinas y saludar a tu familia.',
                                en: 'Have a calm and lovely day. Here you can see your schedule, your medicines and greet your family.'
                            })}
                        </p>
                    </div>
                </div>
            </div>

            {/* Medication reminders */}
            <div className="glass-card overflow-hidden">
                <div className="px-6 py-4 border-b hairline flex items-center gap-3">
                    <Pill className="w-6 h-6 text-violeta-txt" />
                    <div className="flex-1">
                        <h3 className="text-xl font-display font-semibold text-brand-dark">{t({ es: 'Mis medicinas de hoy', en: 'My medicines today' })}</h3>
                        <p className="text-base text-brand-muted">
                            {pendingMeds === 0
                                ? t({ es: 'Ya tomaste todas. ¡Muy bien!', en: 'You took them all. Well done!' })
                                : t({ es: `Te quedan ${pendingMeds} por tomar`, en: `You have ${pendingMeds} left to take` })}
                        </p>
                    </div>
                </div>
                <div className="p-5 space-y-3">
                    {meds.map(m => (
                        <button
                            key={m.id}
                            onClick={() => toggleMed(m.id)}
                            className={'w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all glass-hover ' +
                                (m.done
                                    ? 'bg-emerald-500/10 border-emerald-500/25'
                                    : 'glass-panel')}
                        >
                            <div className="flex-shrink-0">
                                {m.done
                                    ? <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                                    : <Circle className="w-9 h-9 text-brand-muted/50" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <span className={'text-lg font-semibold ' + (m.done ? 'text-emerald-700 line-through' : 'text-brand-dark')}>{m.name}</span>
                                    <span className="text-base text-brand-muted">{t(m.dose)}</span>
                                </div>
                                <p className="text-base text-brand-muted">{t(m.note)}</p>
                            </div>
                            <div className="flex flex-col items-end flex-shrink-0">
                                <span className="text-lg font-display font-semibold text-brand-dark">{m.time}</span>
                                <span className="text-sm text-brand-muted">
                                    {m.done ? t({ es: 'Tomada', en: 'Taken' }) : t({ es: 'Pendiente', en: 'Pending' })}
                                </span>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Next appointment */}
            <div className="glass-card overflow-hidden">
                <div className="px-6 py-4 border-b hairline flex items-center gap-3">
                    <Calendar className="w-6 h-6 text-azul-txt" />
                    <h3 className="text-xl font-display font-semibold text-brand-dark">{t({ es: 'Tu próxima cita', en: 'Your next appointment' })}</h3>
                </div>
                <div className="p-5">
                    <div className="rounded-2xl bg-azul/10 border border-azul/25 p-5">
                        <p className="text-xl font-semibold text-brand-dark">{t(NEXT_APPOINTMENT.title)}</p>
                        <div className="flex items-center gap-4 mt-3 flex-wrap">
                            <span className="flex items-center gap-2 text-lg text-brand-dark">
                                <Calendar className="w-5 h-5 text-azul-txt" /> {t(NEXT_APPOINTMENT.date)}
                            </span>
                            <span className="flex items-center gap-2 text-lg text-brand-dark">
                                <Clock className="w-5 h-5 text-azul-txt" /> {NEXT_APPOINTMENT.time}
                            </span>
                            <span className="flex items-center gap-2 text-lg text-brand-dark">
                                <MapPin className="w-5 h-5 text-azul-txt" /> {t(NEXT_APPOINTMENT.place)}
                            </span>
                        </div>
                        <p className="text-base text-brand-muted mt-3">{t(NEXT_APPOINTMENT.note)}</p>
                    </div>
                </div>
            </div>

            {/* Today's schedule */}
            <div className="glass-card overflow-hidden">
                <div className="px-6 py-4 border-b hairline flex items-center gap-3">
                    <Clock className="w-6 h-6 text-turquesa-txt" />
                    <h3 className="text-xl font-display font-semibold text-brand-dark">{t({ es: 'Tu día de hoy', en: 'Your day today' })}</h3>
                </div>
                <div className="p-5 space-y-3">
                    {TODAY_SCHEDULE.map((item, i) => {
                        const cfg = KIND_CONFIG[item.kind]
                        const Icon = item.icon
                        return (
                            <div key={i} className={'flex items-center gap-4 p-4 rounded-2xl border ' + cfg.bg + ' ' + cfg.border}>
                                <span className="text-xl font-display font-semibold text-brand-dark w-16 flex-shrink-0">{item.time}</span>
                                <div className={'w-11 h-11 rounded-xl bg-white/60 border border-white/70 flex items-center justify-center flex-shrink-0'}>
                                    <Icon className={'w-6 h-6 ' + cfg.text} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-lg font-semibold text-brand-dark">{t(item.title)}</span>
                                        <span className={'text-sm font-medium px-2.5 py-0.5 rounded-full ' + cfg.bg + ' ' + cfg.text}>{t(cfg.label)}</span>
                                    </div>
                                    <p className="text-base text-brand-muted">{t(item.place)} · {t(item.note)}</p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

// -- SECTION: WELLBEING --
function WellbeingSection({ t, todayMood, setTodayMood, firstName }) {
    // A simple, encouraging score (0-100).
    const score = 82
    const selectedOption = MOOD_OPTIONS.find(o => o.id === todayMood)
    // Resolve the weekday labels reactively so the chart axis follows the language.
    const moodData = MOOD_WEEK.map(d => ({ day: t(d.day), mood: d.mood }))

    return (
        <div className="space-y-6">
            {/* Encouraging summary + gauge */}
            <div className="glass-card relative overflow-hidden p-6 sm:p-8">
                <div className="lv-aura lv-aura--turquesa" style={{ width: 240, height: 240, top: '-45%', left: '-10%' }} />
                <div className="relative flex flex-col sm:flex-row items-center gap-6">
                    <WellbeingGauge score={score} t={t} />
                    <div className="text-center sm:text-left">
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                            <Sparkles className="w-6 h-6 text-turquesa-txt" />
                            <h2 className="text-2xl font-display font-semibold text-brand-dark">{t({ es: `Vas muy bien, ${firstName || RESIDENT.firstName}`, en: `You are doing great, ${firstName || RESIDENT.firstName}` })}</h2>
                        </div>
                        <p className="text-lg text-brand-dark mt-3 max-w-md">
                            {t({
                                es: 'Tu bienestar de esta semana es muy bueno. Sigues tus rutinas, participas en actividades y descansas bien. ¡Sigue así!',
                                en: 'Your wellbeing this week is very good. You follow your routines, join activities and rest well. Keep it up!'
                            })}
                        </p>
                    </div>
                </div>
            </div>

            {/* Mood over the week */}
            <div className="glass-card overflow-hidden">
                <div className="px-6 py-4 border-b hairline flex items-center gap-3">
                    <Heart className="w-6 h-6 text-violeta-txt" />
                    <div>
                        <h3 className="text-xl font-display font-semibold text-brand-dark">{t({ es: 'Cómo te has sentido esta semana', en: 'How you have felt this week' })}</h3>
                        <p className="text-base text-brand-muted">{t({ es: 'Cuanto más alto, mejor día', en: 'The higher, the better the day' })}</p>
                    </div>
                </div>
                <div className="p-5">
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={moodData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#8B3FD9" stopOpacity={0.35} />
                                        <stop offset="100%" stopColor="#2FD4C6" stopOpacity={0.05} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                <XAxis dataKey="day" tick={{ fontSize: 14 }} stroke="#9ca3af" />
                                <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 14 }} stroke="#9ca3af" />
                                <Tooltip contentStyle={{ fontSize: 14, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                <ReferenceLine y={3} stroke="rgba(36,20,82,0.15)" strokeDasharray="4 4" />
                                <Area type="monotone" dataKey="mood" stroke="#8B3FD9" strokeWidth={3} fill="url(#moodFill)" dot={{ r: 5, fill: '#8B3FD9', stroke: '#fff', strokeWidth: 2 }} name={t({ es: 'Ánimo', en: 'Mood' })} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Mood check-in */}
            <div className="glass-card overflow-hidden">
                <div className="px-6 py-4 border-b hairline flex items-center gap-3">
                    <Smile className="w-6 h-6 text-turquesa-txt" />
                    <h3 className="text-xl font-display font-semibold text-brand-dark">{t({ es: '¿Cómo te sientes hoy?', en: 'How do you feel today?' })}</h3>
                </div>
                <div className="p-6">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {MOOD_OPTIONS.map(opt => {
                            const Icon = opt.icon
                            const active = todayMood === opt.id
                            return (
                                <button
                                    key={opt.id}
                                    onClick={() => setTodayMood(opt.id)}
                                    className={'flex flex-col items-center gap-2 p-5 rounded-2xl border transition-all ' +
                                        (active
                                            ? opt.bg + ' ' + opt.border + ' shadow-glass scale-[1.03]'
                                            : 'glass-panel glass-hover')}
                                >
                                    <Icon className={'w-12 h-12 ' + opt.color} />
                                    <span className={'text-base font-medium text-center ' + (active ? opt.color : 'text-brand-dark')}>
                                        {t(opt.label)}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                    {selectedOption && (
                        <div className="mt-5 p-4 rounded-2xl bg-turquesa/10 border border-turquesa/25 flex items-center gap-3">
                            <HandHeart className="w-6 h-6 text-turquesa-txt flex-shrink-0" />
                            <p className="text-lg text-brand-dark">
                                {t({
                                    es: 'Gracias por contarnos. Tu equipo de cuidado lo tendrá en cuenta hoy.',
                                    en: 'Thank you for sharing. Your care team will keep it in mind today.'
                                })}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

function WellbeingGauge({ score, t }) {
    const r = 52
    const c = 2 * Math.PI * r
    const offset = c - (score / 100) * c
    return (
        <div className="relative w-40 h-40 flex-shrink-0">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(36,20,82,0.08)" strokeWidth="12" />
                <circle
                    cx="60" cy="60" r={r} fill="none"
                    stroke="#2FD4C6" strokeWidth="12" strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={offset}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-display font-semibold text-turquesa-txt">{score}</span>
                <span className="text-sm text-brand-muted">{t({ es: 'de 100', en: 'of 100' })}</span>
            </div>
        </div>
    )
}

// -- SECTION: MEALS --
function MealsSection({ t, mealFeedback, setFeedback }) {
    return (
        <div className="space-y-6">
            <div className="glass-card relative overflow-hidden p-6">
                <div className="lv-aura lv-aura--turquesa" style={{ width: 220, height: 220, top: '-50%', right: '-5%' }} />
                <div className="relative flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/60 border border-white/70 flex items-center justify-center flex-shrink-0">
                        <Utensils className="w-8 h-8 text-turquesa-txt" />
                    </div>
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-display font-semibold text-brand-dark">{t({ es: 'El menú de hoy', en: "Today's menu" })}</h2>
                        <p className="text-lg text-brand-muted mt-1">{t({ es: 'Cuéntanos si te gustó cada comida', en: 'Tell us if you liked each meal' })}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MENU.map(meal => {
                    const Icon = meal.icon
                    const fb = mealFeedback[meal.id]
                    return (
                        <div key={meal.id} className="glass-card p-5">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-12 h-12 rounded-xl bg-turquesa/10 border border-turquesa/25 flex items-center justify-center flex-shrink-0">
                                    <Icon className="w-6 h-6 text-turquesa-txt" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-display font-semibold text-brand-dark">{t(meal.label)}</h3>
                                    <p className="text-base text-brand-muted flex items-center gap-1.5">
                                        <Clock className="w-4 h-4" /> {meal.time}
                                    </p>
                                </div>
                            </div>
                            <p className="text-lg text-brand-dark">{t(meal.dish)}</p>
                            <p className="text-base text-brand-muted mt-1">{t(meal.note)}</p>
                            <div className="flex items-center gap-3 mt-4">
                                <button
                                    onClick={() => setFeedback(meal.id, 'liked')}
                                    className={'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border text-lg font-medium transition-all ' +
                                        (fb === 'liked'
                                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700'
                                            : 'glass-panel glass-hover text-brand-dark')}
                                >
                                    <ThumbsUp className="w-6 h-6" /> {t({ es: 'Me gustó', en: 'I liked it' })}
                                </button>
                                <button
                                    onClick={() => setFeedback(meal.id, 'disliked')}
                                    className={'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border text-lg font-medium transition-all ' +
                                        (fb === 'disliked'
                                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-700'
                                            : 'glass-panel glass-hover text-brand-dark')}
                                >
                                    <ThumbsDown className="w-6 h-6" /> {t({ es: 'No me gustó', en: 'Not for me' })}
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// -- SECTION: ACTIVITIES --
function ActivitiesSection({ t, joinedActivities, toggleJoin }) {
    return (
        <div className="space-y-6">
            <div className="glass-card relative overflow-hidden p-6">
                <div className="lv-aura lv-aura--violeta" style={{ width: 220, height: 220, top: '-50%', left: '-5%' }} />
                <div className="relative flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/60 border border-white/70 flex items-center justify-center flex-shrink-0">
                        <Star className="w-8 h-8 text-violeta-txt" />
                    </div>
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-display font-semibold text-brand-dark">{t({ es: 'Actividades para ti', en: 'Activities for you' })}</h2>
                        <p className="text-lg text-brand-muted mt-1">{t({ es: 'Únete a las que más te apetezcan', en: 'Join the ones you like best' })}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ACTIVITIES.map(act => {
                    const Icon = act.icon
                    const joined = joinedActivities.includes(act.id)
                    return (
                        <div key={act.id} className="glass-card p-5 flex flex-col">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-12 h-12 rounded-xl bg-violeta/10 border border-violeta/25 flex items-center justify-center flex-shrink-0">
                                    <Icon className="w-6 h-6 text-violeta-txt" />
                                </div>
                                <h3 className="text-xl font-display font-semibold text-brand-dark">{t(act.title)}</h3>
                            </div>
                            <div className="flex items-center gap-4 flex-wrap mb-2">
                                <span className="flex items-center gap-1.5 text-base text-brand-dark">
                                    <Clock className="w-5 h-5 text-violeta-txt" /> {t(act.time)}
                                </span>
                                <span className="flex items-center gap-1.5 text-base text-brand-dark">
                                    <MapPin className="w-5 h-5 text-violeta-txt" /> {t(act.place)}
                                </span>
                            </div>
                            <p className="text-base text-brand-muted flex-1">{t(act.desc)}</p>
                            <button
                                onClick={() => toggleJoin(act.id)}
                                className={joined
                                    ? 'mt-4 w-full flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border bg-emerald-500/15 border-emerald-500/30 text-emerald-700 text-lg font-semibold'
                                    : 'mt-4 w-full btn-primary flex items-center justify-center gap-2 px-5 py-3 text-lg font-semibold'}
                            >
                                {joined
                                    ? <><CheckCircle2 className="w-6 h-6" /> {t({ es: 'Apuntada', en: 'Joined' })}</>
                                    : <><Star className="w-6 h-6" /> {t({ es: 'Unirme', en: 'Join' })}</>}
                            </button>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// -- SECTION: MESSAGES --
function MessagesSection({ t, messages, draft, setDraft, sendMessage }) {
    const endRef = useRef(null)

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            sendMessage()
        }
    }

    return (
        <div className="space-y-6">
            <div className="glass-card relative overflow-hidden p-6">
                <div className="lv-aura lv-aura--azul" style={{ width: 220, height: 220, top: '-50%', right: '-5%' }} />
                <div className="relative flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/60 border border-white/70 flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="w-8 h-8 text-azul-txt" />
                    </div>
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-display font-semibold text-brand-dark">{t({ es: 'Mensajes', en: 'Messages' })}</h2>
                        <p className="text-lg text-brand-muted mt-1">{t({ es: 'Con tu familia y tu equipo de cuidado', en: 'With your family and care team' })}</p>
                    </div>
                </div>
            </div>

            <div className="glass-card overflow-hidden flex flex-col">
                <div className="p-5 space-y-4 max-h-[52vh] overflow-y-auto">
                    {messages.map(msg => {
                        const mine = msg.from === 'me'
                        return (
                            <div key={msg.id} className={'flex ' + (mine ? 'justify-end' : 'justify-start')}>
                                <div className={'max-w-[80%] ' + (mine ? 'items-end' : 'items-start')}>
                                    <p className={'text-sm text-brand-muted mb-1 ' + (mine ? 'text-right' : 'text-left')}>{t(msg.author)} · {msg.time}</p>
                                    <div className={mine
                                        ? 'rounded-2xl rounded-tr-md px-5 py-3 bg-violeta/12 border border-violeta/25'
                                        : (msg.from === 'care'
                                            ? 'rounded-2xl rounded-tl-md px-5 py-3 bg-azul/10 border border-azul/25'
                                            : 'rounded-2xl rounded-tl-md px-5 py-3 glass-panel')}>
                                        <p className="text-lg text-brand-dark leading-relaxed">{t(msg.text)}</p>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                    <div ref={endRef} />
                </div>

                {/* Compose box */}
                <div className="p-4 border-t hairline">
                    <div className="flex items-end gap-3">
                        <textarea
                            rows={2}
                            value={draft}
                            onChange={e => setDraft(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={t({ es: 'Escribe un mensaje...', en: 'Write a message...' })}
                            className="flex-1 px-4 py-3 text-lg glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/60"
                        />
                        <button
                            onClick={sendMessage}
                            disabled={!draft.trim()}
                            className="btn-primary flex items-center gap-2 px-6 py-3 text-lg font-semibold disabled:opacity-50 flex-shrink-0"
                        >
                            <Send className="w-5 h-5" /> {t({ es: 'Enviar', en: 'Send' })}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
