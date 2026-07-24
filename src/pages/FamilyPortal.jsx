import { useState } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend
} from 'recharts'
import {
    Heart, Smile, Apple, Compass, Shield, Star, Camera, Calendar,
    Send, Clock, Bell, ChevronRight, X, MessageCircle, FileText,
    CheckCircle2, ChevronDown, User, Download, Filter, ArrowUpRight,
    ArrowDownRight, Minus, Eye, BookOpen, Activity, Sun, Moon,
    Utensils, Music, Palette, Flower2, Footprints, Phone, Mail,
    MapPin, Info, AlertCircle, ThumbsUp, Sparkles, CalendarDays,
    ClipboardList, Users, Stethoscope, Plus, Search,
    UserCircle, Briefcase, GraduationCap,
    Building2, Globe, Pencil, Save
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import { useResidents } from '../data/nursing'
import MessagesPanel from '../components/MessagesPanel'
import VisitsPanel from '../components/VisitsPanel'
import MomentsGalleryPanel from '../components/MomentsGalleryPanel'
import { useResidentWellness } from '../data/wellness'

/* ================================================================
   RESIDENT DATA -- families with multiple loved ones
   ================================================================ */

const RESIDENTS = [
    { id: 1, name: 'Eleanor', room: '104', age: 81, week: 12, conditions: ['Deterioro cognitivo leve', 'Hipertensión'], careTeam: { es: 'Equipo A', en: 'Team A' }, startDate: 'Jan 13, 2026' },
    { id: 2, name: 'Fernando', room: '108', age: 76, week: 8, conditions: ['Diabetes T2', 'Depresión'], careTeam: { es: 'Equipo B', en: 'Team B' }, startDate: 'Feb 10, 2026' },
]

/* ================================================================
   PER-RESIDENT DATA
   ================================================================ */

const RESIDENT_DATA = {
    1: {
        welcomeMessage: { es: 'Eleanor ha tenido una buena semana. Se ha mostrado activa, sociable y ha disfrutado sus comidas. El equipo de cuidado ha notado una mejora constante en su energía y estado de ánimo.', en: 'Eleanor is doing well this week. She has been active, social, and enjoying her meals. The care team has noticed steady improvement in her energy and mood.' },
        wellbeingRadar: [
            { dimension: { es: 'Físico', en: 'Physical' }, score: 82, prev: 75 },
            { dimension: { es: 'Emocional', en: 'Emotional' }, score: 88, prev: 80 },
            { dimension: { es: 'Nutrición', en: 'Nutrition' }, score: 90, prev: 85 },
            { dimension: { es: 'Participación', en: 'Engagement' }, score: 78, prev: 70 },
            { dimension: { es: 'Seguridad', en: 'Safety' }, score: 95, prev: 92 },
        ],
        wellbeingDimensions: [
            { name: { es: 'Vitalidad física', en: 'Physical Vitality' }, icon: 'Heart', status: 'thriving', color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', score: 82, desc: { es: 'Ha caminado más esta semana y sus niveles de energía son maravillosos. Su fisioterapeuta notó 20 metros más de distancia caminada que en la sesión anterior.', en: 'She has been walking more this week and her energy levels are wonderful. Her physiotherapist noted 20 meters more walking distance than the last session.' }, details: { es: 'Eleanor completó 4 de 5 sesiones de caminata programadas esta semana. Su fuerza de agarre mejoró a 18 kg (desde 14 kg al ingreso). Los ejercicios de equilibrio muestran efectos positivos: ahora puede mantener una postura en tándem durante 8 segundos.', en: 'Eleanor completed 4 out of 5 scheduled walking sessions this week. Her grip strength improved to 18 kg (up from 14 kg at intake). Balance exercises are showing positive effects -- she can now hold a tandem stand for 8 seconds.' } },
            { name: { es: 'Bienestar emocional', en: 'Emotional Joy' }, icon: 'Smile', status: 'thriving', color: 'text-purple-600', bg: 'bg-purple-500/10', border: 'border-purple-500/20', score: 88, desc: { es: 'Eleanor ha estado de muy buen ánimo, disfrutando especialmente las sesiones de música y haciendo nuevas amistades.', en: 'Eleanor has been in great spirits, especially enjoying the music sessions and making new friends.' }, details: { es: 'Su estado de ánimo se ha mantenido positivo de forma constante esta semana. Inició conversaciones con 3 residentes nuevos y participó en el canto grupal del martes con evidente entusiasmo. La psicóloga notó una mayor confianza social.', en: 'Her mood has been consistently positive this week. She initiated conversations with 3 new residents and participated in the sing-along on Tuesday with visible enthusiasm. The psychologist noted improved social confidence.' } },
            { name: { es: 'Nutrición y sabor', en: 'Nutrition & Flavor' }, icon: 'Apple', status: 'thriving', color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/20', score: 90, desc: { es: 'Le encantó la nueva receta de pescado esta semana y ha comido bien en cada comida.', en: 'She loved the new fish recipe this week and has been eating well at every meal.' }, details: { es: 'La ingesta calórica se ha mantenido constante en 1,800-2,000 kcal/día. Probó 3 platillos nuevos esta semana y terminó todos. La nutrióloga está satisfecha con su consumo de proteína (72 g/día en promedio). La hidratación mejoró a 6-7 vasos al día.', en: 'Caloric intake has been consistent at 1,800-2,000 kcal/day. She tried 3 new dishes this week and finished all of them. The nutritionist is pleased with her protein intake (72g/day average). Hydration has improved to 6-7 glasses per day.' } },
            { name: { es: 'Participación y propósito', en: 'Engagement & Purpose' }, icon: 'Compass', status: 'growing', color: 'text-blue-600', bg: 'bg-blue-500/10', border: 'border-blue-500/20', score: 78, desc: { es: 'Se unió al club de jardinería y ayer ayudó a plantar flores nuevas. Su participación en las actividades grupales va en aumento.', en: 'She joined the garden club and helped plant new flowers yesterday. Her involvement in group activities is increasing.' }, details: { es: 'Eleanor asistió a 6 de 8 actividades programadas esta semana. Mostró especial interés en el club de jardinería (asistió a ambas sesiones) y en el taller de arte. Declinó la noche de juegos de mesa, pero participó en todas las demás actividades.', en: 'Eleanor attended 6 out of 8 scheduled activities this week. She showed particular interest in the garden club (attended both sessions) and the art workshop. She declined the board game evening but participated in all other offerings.' } },
            { name: { es: 'Seguridad y paz', en: 'Safety & Peace' }, icon: 'Shield', status: 'thriving', color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/20', score: 95, desc: { es: 'Todo se mantiene estable y constante. Está cómoda, duerme bien y su entorno se ha optimizado para su seguridad.', en: 'Everything is stable and consistent. She is comfortable, sleeping well, and her environment has been optimized for safety.' }, details: { es: 'Sin incidentes esta semana. La calidad del sueño ha sido buena (6-7 horas por noche). Se ajustó el entorno de su habitación con mejor iluminación y se confirmó la colocación de tapetes antideslizantes. Refiere sentirse segura y cómoda.', en: 'No incidents this week. Sleep quality has been good (6-7 hours per night). Her room environment was adjusted with better lighting and non-slip mats were confirmed in place. She reports feeling safe and comfortable.' } },
        ],
        careTeamStatus: [
            { role: { es: 'Gerontólogo', en: 'Gerontologist' }, name: 'Dr. Gomez', lastVisit: 'Apr 3', nextVisit: 'Apr 17', status: { es: 'En horario', en: 'On schedule' } },
            { role: { es: 'Psicólogo', en: 'Psychologist' }, name: 'Dra. Rivera', lastVisit: 'Apr 1', nextVisit: 'Apr 8', status: { es: 'Visita mañana', en: 'Visit tomorrow' } },
            { role: { es: 'Nutriólogo', en: 'Nutritionist' }, name: 'Lic. Morales', lastVisit: 'Mar 28', nextVisit: 'Apr 11', status: { es: 'En horario', en: 'On schedule' } },
            { role: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, name: 'Lic. Vargas', lastVisit: 'Apr 5', nextVisit: 'May 5', status: { es: 'Ciclo mensual', en: 'Monthly cycle' } },
            { role: { es: 'Líder de Enfermería', en: 'Nursing Lead' }, name: 'Enf. Castillo', lastVisit: { es: 'Diario', en: 'Daily' }, nextVisit: { es: 'Diario', en: 'Daily' }, status: { es: 'Activo', en: 'Active' } },
        ],
        dailySnapshot: {
            sleep: { es: '6.5 h (bueno)', en: '6.5 hrs (good)' }, meals: { es: '3/3 completadas', en: '3/3 completed' }, mood: { es: 'Feliz y sociable', en: 'Happy & social' }, activity: { es: '4 actividades hoy', en: '4 activities today' }, vitals: { es: 'Todo normal', en: 'All normal' }, medication: { es: 'Todo administrado', en: 'All administered' },
        },
        weeklyHighlights: [
            { text: { es: 'Eleanor participó en la sesión de musicoterapia del martes y cantó sus canciones favoritas.', en: 'Eleanor participated in the music therapy session on Tuesday and was singing along to her favorite songs.' }, category: { es: 'Participación', en: 'Engagement' }, icon: 'Music', date: 'Apr 2' },
            { text: { es: '¡Probó el nuevo menú mediterráneo de la comida y pidió la receta! El chef quedó encantado.', en: 'She tried the new Mediterranean lunch menu and asked for the recipe! The chef was delighted.' }, category: { es: 'Nutrición', en: 'Nutrition' }, icon: 'Utensils', date: 'Apr 3' },
            { text: { es: 'Durante la fisioterapia, caminó 20 metros más que en la sesión anterior: una mejora maravillosa.', en: 'During physiotherapy, she walked 20 meters more than last session -- a wonderful improvement.' }, category: { es: 'Físico', en: 'Physical' }, icon: 'Footprints', date: 'Apr 5' },
            { text: { es: 'Hizo una nueva amistad en el taller de arte y han estado tomando té juntas.', en: 'She made a new friend in the art workshop and they have been having tea together.' }, category: { es: 'Social', en: 'Social' }, icon: 'Users', date: 'Apr 4' },
            { text: { es: 'La calidad de su sueño mejoró esta semana: promedió 6.5 horas con menos interrupciones.', en: 'Her sleep quality improved this week -- averaging 6.5 hours with fewer interruptions.' }, category: { es: 'Bienestar', en: 'Wellbeing' }, icon: 'Moon', date: 'Apr 6' },
        ],
        joyMoments: [
            { text: { es: 'Rió a carcajadas durante la proyección de comedia el miércoles por la noche.', en: 'Laughed out loud during the comedy screening on Wednesday night.' }, date: 'Apr 2' },
            { text: { es: 'Recibió una tarjeta hecha a mano de otro residente y la guardó en su mesa de noche.', en: 'Received a handmade card from a fellow resident and kept it on her nightstand.' }, date: 'Apr 4' },
            { text: { es: 'Tarareó su canción favorita mientras regaba las plantas del jardín.', en: 'Hummed her favorite song while watering plants in the garden.' }, date: 'Apr 5' },
        ],
        comparisonToLastWeek: { physical: 7, emotional: 8, nutrition: 5, engagement: 8, safety: 3 },
        monthlyReport: {
            narrative: { es: 'Este mes ha sido un capítulo maravilloso para Eleanor. Su vitalidad física sigue mejorando: cada semana camina más lejos e incluso ha comenzado a asistir al club de jardinería con genuino entusiasmo. En lo emocional, vemos a una mujer que redescubre las pequeñas alegrías: una canción, una comida, una conversación con una nueva amistad. Su cuidado nutricional ha transcurrido sin contratiempos y prueba platillos nuevos con curiosidad. El equipo de cuidado observa una mejora constante en las cinco dimensiones de bienestar, con un progreso particular en la participación y la resiliencia emocional. Somos optimistas respecto a las próximas semanas.', en: 'This month has been a wonderful chapter for Eleanor. Her physical vitality continues to improve -- she is walking further each week and has even started attending the garden club with genuine enthusiasm. Emotionally, we see a woman who is rediscovering small joys: a song, a meal, a conversation with a new friend. Her nutritional care has been smooth, and she is trying new dishes with curiosity. The care team notes consistent improvement across all five wellbeing dimensions, with particular progress in engagement and emotional resilience. We are optimistic about the coming weeks.' },
            author: { es: 'Dr. Gomez y equipo de cuidado, Amatista Life', en: 'Dr. Gomez & Care Team, Amatista Life' },
            date: { es: '1 de abril de 2026', en: 'April 1, 2026' },
            keyMetrics: [
                { label: { es: 'Bienestar general', en: 'Overall Wellbeing' }, value: '87%', change: '+6%', trend: 'up' },
                { label: { es: 'Participación en actividades', en: 'Activity Participation' }, value: '75%', change: '+12%', trend: 'up' },
                { label: { es: 'Ingesta completa', en: 'Full Meal Intake' }, value: '95%', change: '+3%', trend: 'up' },
                { label: { es: 'Calidad de sueño', en: 'Sleep Quality' }, value: { es: 'Buena', en: 'Good' }, change: { es: 'Mejoró', en: 'Improved' }, trend: 'up' },
                { label: { es: 'Interacciones sociales', en: 'Social Interactions' }, value: { es: '12/semana', en: '12/week' }, change: '+4', trend: 'up' },
                { label: { es: 'Adherencia al ejercicio', en: 'Exercise Adherence' }, value: '85%', change: '+8%', trend: 'up' },
            ],
            recommendations: [
                { es: 'Continuar el programa de ejercicio actual con el fisioterapeuta: muestra un progreso excelente.', en: 'Continue current exercise program with physiotherapist -- showing excellent progress.' },
                { es: 'Fomentar la participación en el club de jardinería: Eleanor lo encuentra muy gratificante.', en: 'Encourage participation in the garden club -- Eleanor finds it very rewarding.' },
                { es: 'Considerar agendar una videollamada familiar a media semana para mantener la conexión emocional.', en: 'Consider scheduling a family video call mid-week to maintain emotional connection.' },
                { es: 'La nutrióloga sugiere introducir más platillos estilo mediterráneo que Eleanor disfruta.', en: 'The nutritionist suggests introducing more Mediterranean-style dishes that Eleanor enjoys.' },
            ],
        },
        wellbeingTrend: [
            { month: 'Jan', physical: 60, emotional: 62, nutrition: 70, engagement: 48, safety: 88 },
            { month: 'Feb', physical: 68, emotional: 70, nutrition: 78, engagement: 58, safety: 90 },
            { month: 'Mar', physical: 75, emotional: 80, nutrition: 85, engagement: 70, safety: 92 },
            { month: 'Apr', physical: 82, emotional: 88, nutrition: 90, engagement: 78, safety: 95 },
        ],
        activityGallery: [
            { id: 1, title: { es: 'Club de jardinería', en: 'Garden Club' }, date: 'Apr 4', category: 'Nature', desc: { es: 'Plantando nuevas flores de primavera con el grupo de actividades. Eleanor plantó claveles y girasoles.', en: 'Planting new spring flowers with the activities group. Eleanor planted carnations and sunflowers.' } },
            { id: 2, title: { es: 'Musicoterapia', en: 'Music Therapy' }, date: 'Apr 2', category: 'Music', desc: { es: 'Cantando canciones familiares de su juventud. Hermosa participación y alegría visible durante toda la sesión.', en: 'Singing familiar songs from her youth. Beautiful participation and visible joy throughout the session.' } },
            { id: 3, title: { es: 'Taller de arte', en: 'Art Workshop' }, date: 'Mar 28', category: 'Art', desc: { es: 'Pintando acuarelas con otros residentes. Eleanor creó un hermoso paisaje.', en: 'Painting watercolors with other residents. Eleanor created a beautiful landscape.' } },
            { id: 4, title: { es: 'Celebración de cumpleaños', en: 'Birthday Celebration' }, date: 'Mar 25', category: 'Social', desc: { es: 'Fiesta de cumpleaños de Fernando. Eleanor ayudó a organizar decoraciones e hizo una tarjeta.', en: "Fernando's birthday party. Eleanor helped arrange decorations and made a card." } },
            { id: 5, title: { es: 'Clase de cocina', en: 'Cooking Class' }, date: 'Mar 22', category: 'Nutrición', desc: { es: 'Hizo empanadas con el chef. Eleanor estiró la masa y eligió el relleno.', en: 'Made empanadas with the chef. Eleanor rolled out the dough and chose the filling.' } },
            { id: 6, title: { es: 'Noche de cine', en: 'Movie Night' }, date: 'Mar 20', category: 'Entertainment', desc: { es: 'Vio una película clásica con palomitas. Rió y conversó con vecinos.', en: 'Watched a classic film with popcorn. Laughed and chatted with neighbors.' } },
            { id: 7, title: { es: 'Yoga en silla', en: 'Chair Yoga' }, date: 'Mar 18', category: 'Ejercicio', desc: { es: 'Estiramientos suaves y ejercicios de respiración. Eleanor reportó sentirse relajada después.', en: 'Gentle stretches and breathing exercises. Eleanor reported feeling relaxed afterward.' } },
            { id: 8, title: { es: 'Círculo de historias', en: 'Storytelling Circle' }, date: 'Mar 15', category: 'Social', desc: { es: 'Compartió recuerdos de su infancia. Otros residentes estaban fascinados con sus historias.', en: 'Shared memories from her childhood. Other residents were captivated by her stories.' } },
        ],
        activityCalendar: [
            { day: { es: 'Lun', en: 'Mon' }, activities: [{ es: 'Programa de caminata', en: 'Walking Program' }, { es: 'Club de jardinería', en: 'Garden Club' }] },
            { day: { es: 'Mar', en: 'Tue' }, activities: [{ es: 'Musicoterapia', en: 'Music Therapy' }, { es: 'Taller de arte', en: 'Art Workshop' }] },
            { day: { es: 'Mié', en: 'Wed' }, activities: [{ es: 'Yoga en silla', en: 'Chair Yoga' }, { es: 'Noche de cine', en: 'Movie Night' }] },
            { day: { es: 'Jue', en: 'Thu' }, activities: [{ es: 'Programa de caminata', en: 'Walking Program' }, { es: 'Clase de cocina', en: 'Cooking Class' }] },
            { day: { es: 'Vie', en: 'Fri' }, activities: [{ es: 'Club de jardinería', en: 'Garden Club' }, { es: 'Círculo de historias', en: 'Storytelling Circle' }] },
            { day: { es: 'Sáb', en: 'Sat' }, activities: [{ es: 'Tiempo libre', en: 'Free Time' }, { es: 'Hora social', en: 'Social Hour' }] },
            { day: { es: 'Dom', en: 'Sun' }, activities: [{ es: 'Visita familiar', en: 'Family Visit' }, { es: 'Descanso', en: 'Rest' }] },
        ],
        visitSlots: [
            { id: 1, date: 'Apr 8 (Tue)', time: '10:00 - 11:00', available: true },
            { id: 2, date: 'Apr 8 (Tue)', time: '15:00 - 16:00', available: true },
            { id: 3, date: 'Apr 9 (Wed)', time: '10:00 - 11:00', available: false },
            { id: 4, date: 'Apr 10 (Thu)', time: '14:00 - 15:00', available: true },
            { id: 5, date: 'Apr 11 (Fri)', time: '10:00 - 11:00', available: true },
            { id: 6, date: 'Apr 12 (Sat)', time: '10:00 - 12:00', available: true },
        ],
        visitHistory: [
            { date: 'Apr 1', time: '10:00 - 11:30', visitors: { es: 'María y Carlos (hija y yerno)', en: 'Maria & Carlos (daughter & son-in-law)' }, notes: { es: 'Trajo fotos de Pascua. Eleanor estaba muy feliz.', en: 'Brought Easter photos. Eleanor was very happy.' } },
            { date: 'Mar 25', time: '14:00 - 15:00', visitors: { es: 'María (hija)', en: 'Maria (daughter)' }, notes: { es: 'Celebraron el cumpleaños de Fernando juntos. Compartieron pastel.', en: "Celebrated Fernando's birthday together. They shared cake." } },
            { date: 'Mar 18', time: '10:00 - 11:00', visitors: { es: 'Lucía (nieta)', en: 'Lucia (granddaughter)' }, notes: { es: 'Videollamada desde el extranjero. Eleanor mostró su trabajo en el jardín.', en: 'Video call from abroad. Eleanor showed off her work in the garden.' } },
        ],
        visitGuidelines: [
            { es: 'Las visitas están disponibles todos los días de 9:00 a 17:00.', en: 'Visits are available daily between 9:00 AM and 5:00 PM.' },
            { es: 'Por favor llegue a recepción 10 minutos antes de su hora agendada.', en: 'Please arrive at reception 10 minutes before your scheduled time.' },
            { es: 'Se recomiendan las visitas al jardín cuando el clima lo permita.', en: 'Outdoor garden visits are encouraged when weather permits.' },
            { es: 'Si su ser querido está descansando, nuestro personal consultará con delicadeza si desea recibir la visita.', en: 'If your loved one is resting, our staff will gently check if she would like to visit.' },
            { es: 'Los obsequios pequeños y artículos personales son bienvenidos; por favor consulte primero con enfermería en el caso de alimentos.', en: 'Small gifts and personal items are welcome -- please check with nursing first for food items.' },
        ],
        conversationHistory: [
            { id: 1, from: 'family', text: { es: '¿Cómo ha dormido mamá esta semana? La última vez que la visitamos mencionó algunas dificultades.', en: 'How has Mom been sleeping this week? She mentioned some trouble last time we visited.' }, date: 'Apr 3, 10:15 AM', category: 'Question' },
            { id: 2, from: 'team', text: { es: '¡Hola, María! El sueño de Eleanor ha mejorado esta semana. Promedia 6.5 horas con menos despertares. Ajustamos su rutina nocturna (un té de hierbas tibio y música suave antes de dormir) y parece estar ayudando.', en: 'Hello Maria! Eleanor sleep has actually improved this week. She is averaging 6.5 hours with fewer wake-ups. We adjusted her evening routine -- a warm herbal tea and soft music before bed -- and it seems to be helping.' }, date: 'Apr 3, 2:30 PM', respondedBy: 'Enf. Castillo' },
            { id: 3, from: 'family', text: { es: '¡Qué maravilla escuchar eso! Muchas gracias por el cuidado. También notamos que se veía más feliz en nuestra última visita.', en: 'That is wonderful to hear! Thank you so much for the care. We noticed she seemed happier during our last visit too.' }, date: 'Apr 4, 9:00 AM', category: 'Gratitude' },
            { id: 4, from: 'team', text: { es: '¡Nos alegra mucho saberlo! En efecto, ha estado de muy buen ánimo. Las sesiones de musicoterapia son de lo que más disfruta. La mantendremos al tanto de su progreso.', en: 'We are so glad to hear that! She has indeed been in great spirits. The music therapy sessions are a highlight for her. We will keep you updated on her progress.' }, date: 'Apr 4, 11:45 AM', respondedBy: 'Dr. Gomez' },
        ],
        quickActions: [
            { label: { es: 'Preguntar por su semana', en: 'Ask about her week' }, template: { es: 'Hola, ¿podrían contarme cómo ha estado mi madre esta semana? ¿Algún momento destacado o alguna preocupación?', en: 'Hello, could you share how my mother has been doing this week? Any highlights or concerns?' } },
            { label: { es: 'Solicitar una foto reciente', en: 'Request a photo update' }, template: { es: 'Hola, ¿sería posible enviarme una foto reciente de mi madre durante alguna de sus actividades? ¡Gracias!', en: 'Hi, would it be possible to send me a recent photo of my mother during one of her activities? Thank you!' } },
            { label: { es: 'Compartir noticias familiares', en: 'Share family news' }, template: { es: 'Hola, quería compartir algunas noticias familiares con el equipo para que se las cuenten a mi madre: ', en: 'Hello, I wanted to share some family news with the team so you can tell my mother: ' } },
            { label: { es: 'Agendar una videollamada', en: 'Schedule a video call' }, template: { es: 'Hola, me gustaría agendar una videollamada con mi madre. ¿Qué horarios funcionan mejor esta semana?', en: 'Hi, I would like to schedule a video call with my mother. What times work best this week?' } },
        ],
    },
    2: {
        welcomeMessage: { es: 'Fernando ha tenido una semana con altibajos. El manejo de su diabetes va bien, pero notamos menos energía y cierto retraimiento de las actividades. El equipo está muy atento y ajustando su plan de cuidado.', en: 'Fernando has had a mixed week. His diabetes management is going well, but we noticed lower energy and some withdrawal from activities. The team is paying close attention and adjusting his care plan.' },
        wellbeingRadar: [
            { dimension: { es: 'Físico', en: 'Physical' }, score: 68, prev: 70 },
            { dimension: { es: 'Emocional', en: 'Emotional' }, score: 55, prev: 60 },
            { dimension: { es: 'Nutrición', en: 'Nutrition' }, score: 82, prev: 78 },
            { dimension: { es: 'Participación', en: 'Engagement' }, score: 50, prev: 55 },
            { dimension: { es: 'Seguridad', en: 'Safety' }, score: 90, prev: 90 },
        ],
        wellbeingDimensions: [
            { name: { es: 'Vitalidad física', en: 'Physical Vitality' }, icon: 'Heart', status: 'growing', color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', score: 68, desc: { es: 'Su diabetes está bien controlada, pero sus niveles de energía bajaron esta semana. Continúa con ejercicio suave.', en: 'His diabetes is well-managed but energy levels dipped this week. Gentle exercise continues.' }, details: { es: 'Los niveles de azúcar en sangre se han mantenido estables (en ayunas 110-125 mg/dL). Completó 3 de 5 sesiones de caminata, pero con menos entusiasmo. El fisioterapeuta ajustó la intensidad para adaptarse a su energía.', en: 'Blood sugar levels have been stable (fasting 110-125 mg/dL). He completed 3 of 5 walking sessions but with less enthusiasm. The physiotherapist adjusted intensity to match his energy.' } },
            { name: { es: 'Bienestar emocional', en: 'Emotional Joy' }, icon: 'Smile', status: 'needs-support', color: 'text-purple-600', bg: 'bg-purple-500/10', border: 'border-purple-500/20', score: 55, desc: { es: 'Fernando ha estado más callado de lo habitual. La psicóloga tuvo una sesión adicional con él esta semana.', en: 'Fernando has been quieter than usual. The psychologist had an extra session with him this week.' }, details: { es: 'Durante la sesión de psicología expresó que extraña a su difunta esposa. El equipo le brinda apoyo emocional y compañía adicionales. Se animó durante el club de ajedrez del jueves.', en: 'He expressed missing his late wife during the psychology session. The team is providing extra emotional support and companionship. He did brighten up during the chess club on Thursday.' } },
            { name: { es: 'Nutrición y sabor', en: 'Nutrition & Flavor' }, icon: 'Apple', status: 'thriving', color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/20', score: 82, desc: { es: 'Sus comidas aptas para diabéticos van bien. Esta semana disfrutó especialmente el pollo a la parrilla.', en: 'His diabetic-friendly meals are going well. He particularly enjoyed the grilled chicken this week.' }, details: { es: 'Ingesta calórica estable en 1,700 kcal/día. La respuesta de azúcar en sangre a las comidas está bien controlada. Disfrutó probar las nuevas opciones de postres aptos para diabéticos.', en: 'Caloric intake stable at 1,700 kcal/day. Blood sugar response to meals is well-controlled. He enjoyed trying the new diabetic-friendly dessert options.' } },
            { name: { es: 'Participación y propósito', en: 'Engagement & Purpose' }, icon: 'Compass', status: 'needs-support', color: 'text-blue-600', bg: 'bg-blue-500/10', border: 'border-blue-500/20', score: 50, desc: { es: 'Declinó varias actividades esta semana, aunque sí asistió al club de ajedrez. Lo animamos con delicadeza a participar.', en: 'He declined several activities this week but did attend chess club. We are gently encouraging participation.' }, details: { es: 'Asistió solo a 3 de 7 actividades programadas. Sin embargo, mostró un interés genuino en el ajedrez y pidió jugar con más frecuencia. El equipo de actividades busca más opciones de estimulación cognitiva.', en: 'Attended only 3 of 7 scheduled activities. However, he showed genuine interest in chess and asked to play more often. The activities team is looking for more cognitive engagement options.' } },
            { name: { es: 'Seguridad y paz', en: 'Safety & Peace' }, icon: 'Shield', status: 'thriving', color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/20', score: 90, desc: { es: 'Sin preocupaciones de seguridad. El sueño ha sido adecuado y su entorno es cómodo.', en: 'No safety concerns. Sleep has been adequate and his environment is comfortable.' }, details: { es: 'Sin incidentes. El sueño promedia 7 horas. La adherencia a la medicación es del 100%. El entorno de su habitación es cómodo y refiere sentirse seguro.', en: 'No incidents. Sleep averages 7 hours. Medication adherence is 100%. Room environment is comfortable and he reports feeling safe.' } },
        ],
        careTeamStatus: [
            { role: { es: 'Gerontólogo', en: 'Gerontologist' }, name: 'Dr. Gomez', lastVisit: 'Apr 2', nextVisit: 'Apr 16', status: { es: 'En horario', en: 'On schedule' } },
            { role: { es: 'Psicólogo', en: 'Psychologist' }, name: 'Dra. Rivera', lastVisit: 'Apr 5', nextVisit: 'Apr 8', status: { es: 'Sesión adicional agregada', en: 'Extra session added' } },
            { role: { es: 'Nutriólogo', en: 'Nutritionist' }, name: 'Lic. Morales', lastVisit: 'Mar 30', nextVisit: 'Apr 13', status: { es: 'En horario', en: 'On schedule' } },
            { role: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, name: 'Lic. Vargas', lastVisit: 'Apr 4', nextVisit: 'May 4', status: { es: 'Ciclo mensual', en: 'Monthly cycle' } },
            { role: { es: 'Líder de Enfermería', en: 'Nursing Lead' }, name: 'Enf. Delgado', lastVisit: { es: 'Diario', en: 'Daily' }, nextVisit: { es: 'Diario', en: 'Daily' }, status: { es: 'Activo', en: 'Active' } },
        ],
        dailySnapshot: {
            sleep: { es: '7 h (adecuado)', en: '7 hrs (adequate)' }, meals: { es: '3/3 completadas', en: '3/3 completed' }, mood: { es: 'Callado, reflexivo', en: 'Quiet, reflective' }, activity: { es: '2 actividades hoy', en: '2 activities today' }, vitals: { es: 'Todo normal', en: 'All normal' }, medication: { es: 'Todo administrado', en: 'All administered' },
        },
        weeklyHighlights: [
            { text: { es: 'Fernando ganó dos partidas de ajedrez el jueves y se mostró genuinamente orgulloso de sí mismo.', en: 'Fernando won two chess matches on Thursday and seemed genuinely proud of himself.' }, category: { es: 'Participación', en: 'Engagement' }, icon: 'Sparkles', date: 'Apr 3' },
            { text: { es: 'Sus niveles de azúcar en sangre han sido los más estables desde su ingreso.', en: 'His blood sugar levels have been the most stable they have been since admission.' }, category: { es: 'Salud', en: 'Health' }, icon: 'Activity', date: 'Apr 5' },
            { text: { es: 'Tuvo una conversación significativa con la Dra. Rivera sobre cómo sobrellevar la pérdida.', en: 'He had a meaningful conversation with Dr. Rivera about coping with loss.' }, category: { es: 'Emocional', en: 'Emotional' }, icon: 'Heart', date: 'Apr 5' },
        ],
        joyMoments: [
            { text: { es: 'Sonrió ampliamente cuando ganó su segunda partida de ajedrez.', en: 'Smiled broadly when he won his second chess match.' }, date: 'Apr 3' },
            { text: { es: 'Le pidió al chef la receta del pollo a la parrilla para compartirla con su hijo.', en: 'Asked the chef for the grilled chicken recipe to share with his son.' }, date: 'Apr 4' },
        ],
        comparisonToLastWeek: { physical: -2, emotional: -5, nutrition: 4, engagement: -5, safety: 0 },
        monthlyReport: {
            narrative: { es: 'Los primeros dos meses de Fernando en Amatista han sido un proceso de adaptación. Su salud física, en particular el manejo de la diabetes, ha sido todo un logro: sus niveles de azúcar en sangre están más estables que en años. En lo nutricional, come bien y disfruta el menú apto para diabéticos. El área que requiere nuestra atención es su bienestar emocional. La pérdida de su esposa hace seis meses sigue pesándole, y esto se manifiesta como retraimiento de las actividades. Sin embargo, vemos destellos del hombre que fue: su amor por el ajedrez, su orgullo ante las pequeñas victorias, su curiosidad por la comida. La psicóloga ha aumentado las sesiones y nos enfocamos en encontrar actividades que le den un propósito.', en: 'Fernando first two months at Amatista have been a journey of adjustment. His physical health, particularly diabetes management, has been a success story -- blood sugar levels are more stable than they have been in years. Nutritionally, he is eating well and enjoying the diabetic-friendly menu. The area that needs our attention is his emotional wellbeing. The loss of his wife six months ago continues to weigh on him, and this manifests as withdrawal from activities. However, we see glimmers of his former self -- his love of chess, his pride in small victories, his curiosity about food. The psychologist has increased sessions, and we are focusing on finding activities that give him purpose.' },
            author: { es: 'Dr. Gomez y equipo de cuidado, Amatista Life', en: 'Dr. Gomez & Care Team, Amatista Life' },
            date: { es: '1 de abril de 2026', en: 'April 1, 2026' },
            keyMetrics: [
                { label: { es: 'Bienestar general', en: 'Overall Wellbeing' }, value: '69%', change: '-3%', trend: 'down' },
                { label: { es: 'Participación en actividades', en: 'Activity Participation' }, value: '43%', change: '-12%', trend: 'down' },
                { label: { es: 'Ingesta completa', en: 'Full Meal Intake' }, value: '92%', change: '+5%', trend: 'up' },
                { label: { es: 'Calidad de sueño', en: 'Sleep Quality' }, value: { es: 'Adecuada', en: 'Adequate' }, change: { es: 'Estable', en: 'Stable' }, trend: 'neutral' },
                { label: { es: 'Interacciones sociales', en: 'Social Interactions' }, value: { es: '5/semana', en: '5/week' }, change: '-2', trend: 'down' },
                { label: { es: 'Estabilidad de azúcar en sangre', en: 'Blood Sugar Stability' }, value: { es: 'Excelente', en: 'Excellent' }, change: { es: 'Mejoró', en: 'Improved' }, trend: 'up' },
            ],
            recommendations: [
                { es: 'Continuar con el club de ajedrez: Fernando encuentra en él un disfrute y un propósito genuinos.', en: 'Continue the chess club -- Fernando finds genuine enjoyment and purpose in it.' },
                { es: 'Considerar introducir un grupo de lectura o de rompecabezas: la estimulación cognitiva podría resultarle atractiva.', en: 'Consider introducing a reading or puzzle group -- cognitive engagement may appeal to him.' },
                { es: 'Agendar pronto una visita familiar o videollamada: la conexión social ayuda a su estado de ánimo.', en: 'Schedule a family visit or video call soon -- social connection helps his mood.' },
                { es: 'La psicóloga continuará con sesiones dos veces por semana durante el próximo mes.', en: 'The psychologist will continue twice-weekly sessions for the next month.' },
            ],
        },
        wellbeingTrend: [
            { month: 'Feb', physical: 55, emotional: 45, nutrition: 65, engagement: 40, safety: 88 },
            { month: 'Mar', physical: 70, emotional: 60, nutrition: 78, engagement: 55, safety: 90 },
            { month: 'Apr', physical: 68, emotional: 55, nutrition: 82, engagement: 50, safety: 90 },
        ],
        activityGallery: [
            { id: 1, title: { es: 'Club de ajedrez', en: 'Chess Club' }, date: 'Apr 3', category: 'Cognitive', desc: { es: 'Ganó dos partidas contra otros residentes. Mostró un gran pensamiento estratégico.', en: 'Won two matches against fellow residents. Showed great strategic thinking.' } },
            { id: 2, title: { es: 'Paseo por el jardín', en: 'Garden Stroll' }, date: 'Apr 1', category: 'Nature', desc: { es: 'Paseo tranquilo por el jardín. Se detuvo a admirar las nuevas flores.', en: 'A calm stroll through the garden. He paused to admire the new flowers.' } },
            { id: 3, title: { es: 'Fiesta de cumpleaños', en: 'Birthday Party' }, date: 'Mar 25', category: 'Social', desc: { es: '¡Su propia celebración de cumpleaños! El equipo horneó un pastel especial apto para diabéticos.', en: 'His own birthday celebration! The team baked a special diabetic-friendly cake.' } },
            { id: 4, title: { es: 'Hora de lectura', en: 'Reading Time' }, date: 'Mar 20', category: 'Cognitive', desc: { es: 'Leyó un capítulo de su libro favorito en el rincón de la biblioteca.', en: 'Read a chapter of his favorite book in the library corner.' } },
        ],
        activityCalendar: [
            { day: { es: 'Lun', en: 'Mon' }, activities: [{ es: 'Programa de caminata', en: 'Walking Program' }, { es: 'Tiempo libre', en: 'Free Time' }] },
            { day: { es: 'Mar', en: 'Tue' }, activities: [{ es: 'Sesión de psicología', en: 'Psychology Session' }, { es: 'Club de ajedrez', en: 'Chess Club' }] },
            { day: { es: 'Mié', en: 'Wed' }, activities: [{ es: 'Programa de caminata', en: 'Walking Program' }, { es: 'Hora de lectura', en: 'Reading Time' }] },
            { day: { es: 'Jue', en: 'Thu' }, activities: [{ es: 'Club de ajedrez', en: 'Chess Club' }, { es: 'Hora social', en: 'Social Hour' }] },
            { day: { es: 'Vie', en: 'Fri' }, activities: [{ es: 'Sesión de psicología', en: 'Psychology Session' }, { es: 'Paseo por el jardín', en: 'Garden Stroll' }] },
            { day: { es: 'Sáb', en: 'Sat' }, activities: [{ es: 'Tiempo libre', en: 'Free Time' }, { es: 'Noche de cine', en: 'Movie Night' }] },
            { day: { es: 'Dom', en: 'Sun' }, activities: [{ es: 'Visita familiar', en: 'Family Visit' }, { es: 'Descanso', en: 'Rest' }] },
        ],
        visitSlots: [
            { id: 1, date: 'Apr 8 (Tue)', time: '10:00 - 11:00', available: true },
            { id: 2, date: 'Apr 9 (Wed)', time: '14:00 - 15:00', available: true },
            { id: 3, date: 'Apr 10 (Thu)', time: '10:00 - 11:00', available: true },
            { id: 4, date: 'Apr 11 (Fri)', time: '15:00 - 16:00', available: false },
        ],
        visitHistory: [
            { date: 'Mar 25', time: '14:00 - 16:00', visitors: { es: 'Carlos (hijo) y Ana (nuera)', en: 'Carlos (son) & Ana (daughter-in-law)' }, notes: { es: 'Celebración de cumpleaños. Fernando estaba emotivo pero feliz. Trajeron su libro favorito.', en: 'Birthday celebration. Fernando was emotional but happy. They brought his favorite book.' } },
            { date: 'Mar 15', time: '10:00 - 11:00', visitors: { es: 'Carlos (hijo)', en: 'Carlos (son)' }, notes: { es: 'Visita regular. Jugaron ajedrez juntos. Fernando parecía de buen ánimo.', en: 'Regular visit. They played chess together. Fernando seemed in good spirits.' } },
        ],
        visitGuidelines: [
            { es: 'Las visitas están disponibles todos los días de 9:00 a 17:00.', en: 'Visits are available daily between 9:00 AM and 5:00 PM.' },
            { es: 'Por favor llegue a recepción 10 minutos antes de su hora agendada.', en: 'Please arrive at reception 10 minutes before your scheduled time.' },
            { es: 'Se recomiendan las visitas al jardín cuando el clima lo permita.', en: 'Outdoor garden visits are encouraged when weather permits.' },
            { es: 'Fernando a veces prefiere compañía tranquila; sentarse juntos está perfectamente bien.', en: 'Fernando sometimes prefers quiet company -- sitting together is perfectly okay.' },
            { es: 'Por favor evite traer golosinas azucaradas. Las golosinas aptas para diabéticos son bienvenidas.', en: 'Please avoid bringing sugary treats. Diabetic-friendly treats are welcome.' },
        ],
        conversationHistory: [
            { id: 1, from: 'family', text: { es: 'Hola, ¿cómo se ha sentido papá emocionalmente esta semana? Se veía un poco decaído en nuestra última llamada.', en: 'Hi, how has Dad been feeling emotionally this week? He seemed a bit down during our last call.' }, date: 'Apr 2, 11:00 AM', category: 'Concern' },
            { id: 2, from: 'team', text: { es: 'Hola, Carlos. Gracias por comunicarse. Fernando ha tenido algunos días más callados esta semana. La Dra. Rivera tuvo una sesión adicional con él y se abrió sobre lo mucho que extraña a su madre. Se animó durante el club de ajedrez. Lo estamos observando de cerca y le brindamos compañía adicional.', en: 'Hello Carlos. Thank you for reaching out. Fernando has had some quieter days this week. Dr. Rivera had an extra session with him and he opened up about missing your mother. He did brighten up during chess club. We are keeping a close eye and providing extra companionship.' }, date: 'Apr 2, 3:15 PM', respondedBy: 'Enf. Delgado' },
            { id: 3, from: 'family', text: { es: 'Gracias por la atención adicional. ¿Ayudaría si lo visitáramos con más frecuencia?', en: 'Thank you for the extra attention. Would it help if we visited more often?' }, date: 'Apr 3, 9:30 AM', category: 'Question' },
            { id: 4, from: 'team', text: { es: 'Por supuesto, Carlos. Visitas más frecuentes serían muy beneficiosas. Incluso las visitas cortas hacen la diferencia. También sugerimos una videollamada a media semana. La Dra. Rivera podrá compartir sugerencias más específicas en su próxima visita.', en: 'Absolutely, Carlos. More frequent visits would be very beneficial. Even short visits make a difference. We also suggest a mid-week video call. Dr. Rivera can share more specific suggestions during your next visit.' }, date: 'Apr 3, 1:00 PM', respondedBy: 'Dr. Gomez' },
        ],
        quickActions: [
            { label: { es: 'Preguntar por su ánimo', en: 'Ask about his mood' }, template: { es: 'Hola, ¿podrían contarme cómo se ha sentido mi padre emocionalmente esta semana? ¿Alguna preocupación?', en: 'Hello, could you share how my father has been feeling emotionally this week? Any concerns?' } },
            { label: { es: 'Solicitar reporte de actividades', en: 'Request activity update' }, template: { es: 'Hola, ¿podrían indicarme en qué actividades participó mi padre esta semana? ¡Gracias!', en: 'Hi, could you let me know which activities my father participated in this week? Thank you!' } },
            { label: { es: 'Compartir noticias alentadoras', en: 'Share encouraging news' }, template: { es: 'Hola, quería compartir buenas noticias con el equipo para alegrarle el día a mi padre: ', en: 'Hello, I wanted to share some good news with the team to brighten my father day: ' } },
            { label: { es: 'Agendar visita adicional', en: 'Schedule extra visit' }, template: { es: 'Hola, me gustaría agendar una visita adicional esta semana. ¿Qué horarios están disponibles?', en: 'Hi, I would like to schedule an additional visit this week. What times are available?' } },
        ],
    },
}

/* ================================================================
   FAMILY PORTAL ALERTS (for notification dropdown)
   ================================================================ */

const FAMILY_ALERTS = [
    { id: 1, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: '¡Eleanor completó la semana 12! Su reporte de progreso ya está disponible.', en: 'Eleanor completed Week 12! Her progress report is now available.' }, time: { es: 'hace 2 d', en: '2d ago' } },
    { id: 2, severity: 'info', area: { es: 'Actividad', en: 'Activity' }, message: { es: '¡Eleanor probó una nueva actividad, el club de jardinería, y le encantó!', en: 'Eleanor tried a new activity -- Garden Club -- and loved it!' }, time: { es: 'hace 4 d', en: '4d ago' } },
    { id: 3, severity: 'warning', area: { es: 'Bienestar', en: 'Wellbeing' }, message: { es: 'Fernando: su puntaje de bienestar emocional bajó esta semana. Ya se implementó apoyo adicional.', en: 'Fernando: Emotional wellbeing score decreased this week. Extra support in place.' }, time: { es: 'hace 3 d', en: '3d ago' } },
    { id: 4, severity: 'info', area: { es: 'Visita', en: 'Visit' }, message: { es: 'Su próxima visita agendada es el 8 de abril a las 10:00.', en: 'Your next scheduled visit is Apr 8 at 10:00 AM.' }, time: { es: 'hace 1 d', en: '1d ago' } },
    { id: 5, severity: 'info', area: { es: 'Mensaje', en: 'Message' }, message: { es: 'Nueva respuesta del Dr. Gomez sobre su consulta reciente.', en: 'New response from Dr. Gomez regarding your recent inquiry.' }, time: { es: 'hace 5 d', en: '5d ago' } },
]

/* ================================================================
   STATUS + ICON CONFIG
   ================================================================ */

const STATUS_LABELS = {
    thriving: { label: { es: 'Prosperando', en: 'Thriving' }, bg: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' },
    growing: { label: { es: 'Creciendo', en: 'Growing' }, bg: 'bg-blue-500/10 text-blue-700 border border-blue-500/20' },
    'needs-support': { label: { es: 'Necesita apoyo', en: 'Needs Support' }, bg: 'bg-amber-500/10 text-amber-700 border border-amber-500/20' },
}

const ICON_MAP = {
    Heart, Smile, Apple, Compass, Shield, Music, Utensils, Footprints,
    Users, Moon, Activity, Sparkles,
}

const CATEGORY_COLORS = {
    Nature: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
    Music: 'bg-purple-500/10 text-purple-700 border-purple-500/20',
    Art: 'bg-pink-500/10 text-pink-700 border-pink-500/20',
    Social: 'bg-blue-500/10 text-blue-700 border-blue-500/20',
    Nutrition: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
    Entertainment: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/20',
    Exercise: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
    Cognitive: 'bg-cyan-500/10 text-cyan-700 border-cyan-500/20',
}

/* Display labels for activity categories (keys stay stable for logic + colors) */
const CATEGORY_LABELS = {
    All: { es: 'Todas', en: 'All' },
    Nature: { es: 'Naturaleza', en: 'Nature' },
    Music: { es: 'Música', en: 'Music' },
    Art: { es: 'Arte', en: 'Art' },
    Social: { es: 'Social', en: 'Social' },
    Nutrition: { es: 'Nutrición', en: 'Nutrition' },
    'Nutrición': { es: 'Nutrición', en: 'Nutrition' },
    Entertainment: { es: 'Entretenimiento', en: 'Entertainment' },
    Exercise: { es: 'Ejercicio', en: 'Exercise' },
    'Ejercicio': { es: 'Ejercicio', en: 'Exercise' },
    Cognitive: { es: 'Cognitivo', en: 'Cognitive' },
}

/* Display labels for message categories (keys stay stable for logic) */
const MSG_CATEGORY_LABELS = {
    Question: { es: 'Pregunta', en: 'Question' },
    Concern: { es: 'Inquietud', en: 'Concern' },
    Gratitude: { es: 'Agradecimiento', en: 'Gratitude' },
    Request: { es: 'Solicitud', en: 'Request' },
}

/* ================================================================
   PROFILE
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-family-profile'
const DEFAULT_PROFILE = {
    name: 'María Elena Rodríguez',
    title: 'Familiar -- Contacto Principal',
    license: '',
    specialization: '',
    email: 'm.rodriguez@email.com',
    phone: '+34 611 234 987',
    office: '',
    institution: 'Amatista Life -- Portal Familiar',
    education: '',
    certifications: '',
    bio: 'Contacto familiar principal de Eleanor Rodriguez (habitación 104). Participa en las decisiones de cuidado, las revisiones mensuales y la comunicación constante con el equipo de cuidado.',
    shiftStart: '',
    shiftEnd: '',
    yearsExperience: 0,
    residentsManaged: 1,
    relationship: 'Hija',
    emergencyContact: true,
    preferredContact: 'Correo y Teléfono',
}
/* Linked family members on this account (mock) */
const FAMILY_MEMBERS = [
    { name: 'María Elena Rodríguez', relationship: { es: 'Hija -- Contacto principal', en: 'Daughter -- Primary contact' }, primary: true },
    { name: 'Carlos Rodríguez', relationship: { es: 'Hijo', en: 'Son' }, primary: false },
    { name: 'Lucía Rodríguez', relationship: { es: 'Nieta', en: 'Granddaughter' }, primary: false },
]
function loadProfile() {
    try { const d = localStorage.getItem(PROFILE_STORAGE_KEY); return d ? { ...DEFAULT_PROFILE, ...JSON.parse(d) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

// Gentle, family-facing framing of the clinical risk level (never alarming).
const WELL_STATUS = {
    GREEN: { label: { es: 'Estable y bien', en: 'Stable and well' }, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    YELLOW: { label: { es: 'En seguimiento', en: 'Being monitored' }, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
    RED: { label: { es: 'Atención cercana del equipo', en: 'Close team attention' }, cls: 'text-red-700 bg-red-50 border-red-200' },
}
const WELL_VITAL = {
    GLUCOSE: { es: 'Glucosa', en: 'Glucose' },
    SPO2: { es: 'Oxígeno', en: 'Oxygen' },
    HEART_RATE: { es: 'Pulso', en: 'Pulse' },
    TEMPERATURE: { es: 'Temp', en: 'Temp' },
}

export default function FamilyPortal() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('overview')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS[0])

    /* Live data: the family user is scoped to their linked resident (Elena),
       so useResidents() returns just that one. We show the REAL loved one's
       name + a family-safe wellness summary; the warm mock elements stay. */
    const useLive = flags.api.residents && !flags.demoMode
    const { residents: liveResidents } = useResidents()
    const linkedResident = useLive ? (liveResidents[0] ?? null) : null
    const { wellness } = useResidentWellness(linkedResident?.id ?? null)
    const displayName = linkedResident ? linkedResident.name : selectedResident.name

    /* Modals */
    const [selectedDimension, setSelectedDimension] = useState(null)
    const [selectedActivity, setSelectedActivity] = useState(null)
    const [selectedVisitDetail, setSelectedVisitDetail] = useState(null)

    /* Profile */
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    /* Visit booking -- localStorage */
    const [bookedSlots, setBookedSlots] = useState(() => {
        try { return JSON.parse(localStorage.getItem('family_booked_slots') || '[]') } catch { return [] }
    })

    /* Favorites -- localStorage */
    const [favorites, setFavorites] = useState(() => {
        try { return JSON.parse(localStorage.getItem('family_favorites') || '{}') } catch { return {} }
    })

    /* Messages */
    const [message, setMessage] = useState('')
    const [messageCategory, setMessageCategory] = useState('Question')
    const [sentMessages, setSentMessages] = useState(() => {
        try { return JSON.parse(localStorage.getItem('family_sent_messages') || '[]') } catch { return [] }
    })

    /* Gallery filter */
    const [galleryFilter, setGalleryFilter] = useState('All')

    const data = RESIDENT_DATA[selectedResident.id]

    const persistBookedSlots = (next) => { setBookedSlots(next); localStorage.setItem('family_booked_slots', JSON.stringify(next)) }
    const persistFavorites = (next) => { setFavorites(next); localStorage.setItem('family_favorites', JSON.stringify(next)) }
    const persistSentMessages = (next) => { setSentMessages(next); localStorage.setItem('family_sent_messages', JSON.stringify(next)) }

    const handleBookSlot = (slotId) => {
        const key = selectedResident.id + ':' + slotId
        if (!bookedSlots.includes(key)) {
            persistBookedSlots([...bookedSlots, key])
        }
    }

    const handleToggleFavorite = (actId) => {
        const key = selectedResident.id + ':' + actId
        const next = { ...favorites, [key]: !favorites[key] }
        persistFavorites(next)
    }

    const handleSendMessage = () => {
        if (!message.trim()) return
        const msg = {
            id: Date.now(),
            from: 'family',
            text: message.trim(),
            date: new Date().toLocaleString(),
            category: messageCategory,
        }
        persistSentMessages([...sentMessages, msg])
        setMessage('')
    }

    const isFavorited = (actId) => favorites[selectedResident.id + ':' + actId] || false
    const isBooked = (slotId) => bookedSlots.includes(selectedResident.id + ':' + slotId)

    /* Filtered gallery */
    const galleryCategories = ['All', ...new Set(data.activityGallery.map(a => a.category))]
    const filteredGallery = galleryFilter === 'All' ? data.activityGallery : data.activityGallery.filter(a => a.category === galleryFilter)

    /* Overall wellbeing average */
    const avgWellbeing = Math.round(data.wellbeingRadar.reduce((s, d) => s + d.score, 0) / data.wellbeingRadar.length)

    /* Reactive, resolved copies of chart + notification data */
    const radarData = data.wellbeingRadar.map(d => ({ ...d, dimension: t(d.dimension) }))
    const localeTag = lang === 'es' ? 'es-MX' : 'en-US'
    const snapshotLabels = {
        sleep: { es: 'Sueño', en: 'Sleep' },
        meals: { es: 'Comidas', en: 'Meals' },
        mood: { es: 'Ánimo', en: 'Mood' },
        activity: { es: 'Actividad', en: 'Activity' },
        vitals: { es: 'Signos vitales', en: 'Vitals' },
        medication: { es: 'Medicación', en: 'Medication' },
    }
    const resolvedAlerts = FAMILY_ALERTS.map(a => ({ ...a, message: t(a.message), area: t(a.area), time: t(a.time) }))

    return (
        <DashboardShell
            roleId="family"
            roleTag={t({ es: 'Familiar -- Acceso mensual + notificaciones', en: 'Family -- Monthly access + notifications' })}
            title={t({ es: 'Portal de bienestar de su ser querido', en: "Your loved one's wellbeing portal" })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={resolvedAlerts}
        >
            {/* Date Bar + Profile Button */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(localeTag, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button onClick={() => setActiveSection('profile')} className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-full">
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* Family Account Context */}
            <div className="flex items-center gap-2 mb-3 px-1">
                <span className="glass-chip inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-brand-dark">
                    <Users className="w-3.5 h-3.5 text-brand-primary" />
                    {t({ es: 'Cuenta de familia', en: 'Family account' })} · <strong className="text-brand-primary">{profile.name.split(' ').slice(0, 2).join(' ')}</strong>
                </span>
                <span className="text-[11px] text-brand-muted hidden sm:inline">
                    {t({ es: 'Está viendo a sus seres queridos vinculados', en: 'Viewing your linked loved ones' })}
                </span>
            </div>

            {/* Resident Selector */}
            {RESIDENTS.length > 1 && (
                <div className="glass-card p-4 mb-6">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                            <User className="w-5 h-5 text-brand-accent" />
                            <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Mi ser querido:', en: 'My loved one:' })}</span>
                        </div>
                        {linkedResident ? (
                            <span className="glass-input px-4 py-2 text-sm font-medium text-brand-dark inline-block">
                                {displayName} ({t({ es: 'Habitación', en: 'Room' })} {linkedResident.room})
                            </span>
                        ) : (
                            <div className="relative">
                                <select
                                    value={selectedResident.id}
                                    onChange={e => setSelectedResident(RESIDENTS.find(r => r.id === Number(e.target.value)))}
                                    className="appearance-none glass-input px-4 py-2 pr-8 text-sm font-medium text-brand-dark focus:outline-none"
                                >
                                    {RESIDENTS.map(r => (
                                        <option key={r.id} value={r.id}>{r.name} ({t({ es: 'Habitación', en: 'Room' })} {r.room})</option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                            </div>
                        )}
                        <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                            <span>{t({ es: 'Edad:', en: 'Age:' })} <strong className="text-brand-dark">{linkedResident ? linkedResident.age : selectedResident.age}</strong></span>
                            <span>{t({ es: 'Semana:', en: 'Week:' })} <strong className="text-brand-dark">{selectedResident.week}/16</strong></span>
                            <span>{t({ es: 'Equipo:', en: 'Team:' })} <strong className="text-brand-dark">{t(selectedResident.careTeam)}</strong></span>
                        </div>
                        <div className="ml-auto">
                            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${avgWellbeing >= 75 ? 'bg-emerald-500/10 border-emerald-500/20' : avgWellbeing >= 60 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                                <Heart className={`w-3.5 h-3.5 ${avgWellbeing >= 75 ? 'text-emerald-600' : avgWellbeing >= 60 ? 'text-amber-600' : 'text-red-600'}`} />
                                <span className={`text-[10px] font-bold uppercase ${avgWellbeing >= 75 ? 'text-emerald-700' : avgWellbeing >= 60 ? 'text-amber-700' : 'text-red-700'}`}>{avgWellbeing}% {t({ es: 'Bienestar', en: 'Wellbeing' })}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ======== SECTION: WELLBEING OVERVIEW ======== */}
            {activeSection === 'overview' && (
                <div className="space-y-6">
                    {/* Welcome Card */}
                    <div className="glass-dark rounded-3xl p-6 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-brand-primary/10 rounded-full blur-[80px]" />
                        <div className="relative z-10">
                            <p className="text-brand-accent-light text-sm font-medium mb-1">{t({ es: 'Semana', en: 'Week' })} {selectedResident.week} {t({ es: 'de', en: 'of' })} 16</p>
                            <h2 className="text-2xl font-bold mb-2">{displayName} -- {t({ es: 'Actualización de la semana ' + selectedResident.week, en: 'Week ' + selectedResident.week + ' Update' })}</h2>
                            <p className="text-white/60 text-sm max-w-lg leading-relaxed">{t(data.welcomeMessage)}</p>
                        </div>
                    </div>

                    {/* Real wellbeing summary (live data) — the family sees their
                        actual loved one's status, framed gently. */}
                    {useLive && wellness && (
                        <div className="glass-card p-5">
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div>
                                    <h3 className="text-sm font-bold text-brand-dark uppercase tracking-wide flex items-center gap-2">
                                        <Heart className="w-4 h-4 text-brand-accent" /> {t({ es: 'Bienestar de ', en: 'Wellbeing of ' })}{displayName}
                                    </h3>
                                    <p className="text-xs text-brand-muted mt-0.5">
                                        {t({ es: 'Habitación', en: 'Room' })} {linkedResident.room} · {linkedResident.age} {t({ es: 'años', en: 'years' })} · {t({ es: 'información en tiempo real', en: 'live information' })}
                                    </p>
                                </div>
                                <span className={`px-3 py-1 rounded-full border text-xs font-semibold flex-shrink-0 ${(WELL_STATUS[wellness.status] ?? WELL_STATUS.GREEN).cls}`}>
                                    {t((WELL_STATUS[wellness.status] ?? WELL_STATUS.GREEN).label)}
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {wellness.vitals.filter(v => WELL_VITAL[v.type]).map(v => (
                                    <div key={v.type} className="p-2.5 rounded-xl bg-white/50 border border-white/60 text-center">
                                        <p className="text-[10px] text-brand-muted uppercase">{t(WELL_VITAL[v.type])}</p>
                                        <p className="text-base font-bold text-brand-dark">{v.value} <span className="text-[10px] font-normal text-brand-muted">{v.unit}</span></p>
                                    </div>
                                ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-3 text-xs text-brand-muted">
                                {wellness.mealAveragePct != null && (
                                    <span>{t({ es: 'Alimentación reciente', en: 'Recent nutrition' })}: <b className="text-brand-dark">{wellness.mealAveragePct}%</b></span>
                                )}
                                <span>{t({ es: 'El equipo de cuidado está atendiendo', en: 'The care team is attending to' })} <b className="text-brand-dark">{wellness.careItems}</b> {t({ es: 'punto(s)', en: 'item(s)' })}</span>
                            </div>
                        </div>
                    )}

                    {/* Radar + Daily Snapshot */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <SectionCard title={t({ es: 'Radar de bienestar', en: 'Wellbeing Radar' })} icon={Heart} subtitle={t({ es: 'Cinco dimensiones del cuidado', en: 'Five dimensions of care' })}>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart data={radarData}>
                                        <PolarGrid stroke="rgba(36,20,82,0.08)" />
                                        <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#6b7280' }} />
                                        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
                                        <Radar name={t({ es: 'Esta semana', en: 'This Week' })} dataKey="score" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.25} strokeWidth={2} />
                                        <Radar name={t({ es: 'Semana pasada', en: 'Last Week' })} dataKey="prev" stroke="#9ca3af" fill="#9ca3af" fillOpacity={0.1} strokeWidth={1} strokeDasharray="4 4" />
                                        <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </SectionCard>

                        <div className="space-y-6">
                            <SectionCard title={t({ es: 'Resumen de hoy', en: "Today's Summary" })} icon={Sun} subtitle={new Date().toLocaleDateString(localeTag, { weekday: 'long', month: 'long', day: 'numeric' })}>
                                <div className="grid grid-cols-2 gap-2.5">
                                    {Object.entries(data.dailySnapshot).map(([key, val]) => {
                                        const icons = { sleep: Moon, meals: Utensils, mood: Smile, activity: Activity, vitals: Heart, medication: ClipboardList }
                                        const Ic = icons[key] || Info
                                        return (
                                            <div key={key} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/40 border border-white/60">
                                                <Ic className="w-4 h-4 text-brand-accent flex-shrink-0" />
                                                <div className="min-w-0">
                                                    <p className="text-[10px] text-brand-muted uppercase tracking-wider">{t(snapshotLabels[key] || key)}</p>
                                                    <p className="text-xs font-medium text-brand-dark truncate">{t(val)}</p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </SectionCard>

                            <SectionCard title={t({ es: 'Estado del equipo de cuidado', en: 'Care Team Status' })} icon={Stethoscope} subtitle={t({ es: 'Agenda de especialistas', en: 'Specialist schedule' })}>
                                <div className="space-y-1.5">
                                    {data.careTeamStatus.map((ct, i) => (
                                        <div key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/50 transition-colors">
                                            <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                                                <Stethoscope className="w-3.5 h-3.5 text-brand-primary" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-semibold text-brand-dark">{ct.name}</p>
                                                <p className="text-[10px] text-brand-muted">{t(ct.role)}</p>
                                            </div>
                                            <div className="text-right flex-shrink-0">
                                                <p className="text-[10px] text-brand-muted">{t({ es: 'Próxima:', en: 'Next:' })} {t(ct.nextVisit)}</p>
                                                <p className="text-[10px] text-brand-accent font-medium">{t(ct.status)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </SectionCard>
                        </div>
                    </div>

                    {/* 5 Wellbeing Dimension Cards */}
                    <SectionCard title={t({ es: 'Dimensiones de bienestar', en: 'Wellbeing Dimensions' })} icon={Sparkles} subtitle={t({ es: 'Toque cualquier dimensión para ver detalles', en: 'Click any dimension for details' })}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                            {data.wellbeingDimensions.map((dim, i) => {
                                const DimIcon = ICON_MAP[dim.icon] || Heart
                                const st = STATUS_LABELS[dim.status]
                                return (
                                    <div
                                        key={i}
                                        onClick={() => setSelectedDimension(dim)}
                                        className={`rounded-2xl border p-4 cursor-pointer glass-hover ${dim.border} ${dim.bg}`}
                                    >
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white/70">
                                                <DimIcon className={`w-4 h-4 ${dim.color}`} />
                                            </div>
                                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${st.bg}`}>{t(st.label)}</span>
                                        </div>
                                        <h4 className="text-xs font-semibold text-brand-dark mb-1">{t(dim.name)}</h4>
                                        <p className="text-[11px] text-brand-muted leading-relaxed line-clamp-3">{t(dim.desc)}</p>
                                        <div className="mt-2 flex items-center justify-between">
                                            <span className="text-lg font-bold font-display text-brand-dark">{dim.score}%</span>
                                            <ChevronRight className="w-4 h-4 text-gray-300" />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    {/* 16-Week Journey Progress */}
                    <div className="glass-card p-5">
                        <div className="flex items-center gap-3 mb-4">
                            <Clock className="w-5 h-5 text-brand-accent" />
                            <h3 className="text-sm font-semibold text-brand-dark">{t({ es: 'Progreso del recorrido de 16 semanas', en: '16-Week Journey Progress' })}</h3>
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                            <div className="flex-1 bg-black/[0.06] rounded-full h-3">
                                <div
                                    className="bg-lv-gradient h-3 rounded-full transition-all"
                                    style={{ width: ((selectedResident.week / 16) * 100) + '%' }}
                                />
                            </div>
                            <span className="text-sm font-bold font-display text-brand-primary">{t({ es: 'Semana', en: 'Week' })} {selectedResident.week}/16</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                                { label: t({ es: 'Próxima visita de especialista', en: 'Next specialist visit' }), value: t({ es: '8 de abril -- Psicóloga', en: 'Apr 8 -- Psychologist' }) },
                                { label: t({ es: 'Próxima evaluación', en: 'Next evaluation' }), value: t({ es: '15 de abril -- Revisión semana 14', en: 'Apr 15 -- Week 14 check' }) },
                                { label: t({ es: 'Próximo reporte', en: 'Next report' }), value: t({ es: '22 de abril -- Reporte mensual', en: 'Apr 22 -- Monthly report' }) },
                                { label: t({ es: 'Fin del ciclo', en: 'Cycle completion' }), value: t({ es: '6 de mayo -- Semana 16', en: 'May 6 -- Week 16' }) },
                            ].map((m, i) => (
                                <div key={i} className="p-2.5 rounded-xl bg-white/40 border border-white/60">
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-0.5">{m.label}</p>
                                    <p className="text-xs font-medium text-brand-dark">{m.value}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ======== SECTION: WEEKLY HIGHLIGHTS ======== */}
            {activeSection === 'highlights' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Destacados de esta semana', en: "This Week's Highlights" })} icon={Star} subtitle={selectedResident.name + ' -- ' + t({ es: 'Semana ' + selectedResident.week, en: 'Week ' + selectedResident.week })}>
                        <div className="space-y-3">
                            {data.weeklyHighlights.map((h, i) => {
                                const HIcon = ICON_MAP[h.icon] || Star
                                return (
                                    <div key={i} className="flex gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 hover:shadow-glass-sm transition-all">
                                        <div className="w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                                            <HIcon className="w-5 h-5 text-amber-600" />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-full">{t(h.category)}</span>
                                                <span className="text-[10px] text-brand-muted">{h.date}</span>
                                            </div>
                                            <p className="text-sm text-brand-dark leading-relaxed">{t(h.text)}</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Momentos de alegría', en: 'Joy Moments' })} icon={Sparkles} subtitle={t({ es: 'Pequeños momentos de felicidad de esta semana', en: 'Small moments of happiness this week' })}>
                        <div className="space-y-2">
                            {data.joyMoments.map((j, i) => (
                                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                                    <Sparkles className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
                                    <div className="flex-1">
                                        <p className="text-sm text-brand-dark leading-relaxed">{t(j.text)}</p>
                                        <p className="text-[10px] text-brand-muted mt-1">{j.date}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Comparado con la semana pasada', en: 'Compared to Last Week' })} icon={Activity} subtitle={t({ es: 'Cambios en las dimensiones de bienestar', en: 'Change in wellbeing dimensions' })}>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                            {Object.entries(data.comparisonToLastWeek).map(([key, val]) => {
                                const labels = { physical: { es: 'Físico', en: 'Physical' }, emotional: { es: 'Emocional', en: 'Emotional' }, nutrition: { es: 'Nutrición', en: 'Nutrition' }, engagement: { es: 'Participación', en: 'Engagement' }, safety: { es: 'Seguridad', en: 'Safety' } }
                                return (
                                    <div key={key} className="p-3 glass-panel text-center">
                                        <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(labels[key])}</p>
                                        <div className="flex items-center justify-center gap-1">
                                            {val > 0 ? <ArrowUpRight className="w-4 h-4 text-emerald-500" /> : val < 0 ? <ArrowDownRight className="w-4 h-4 text-amber-500" /> : <Minus className="w-4 h-4 text-gray-400" />}
                                            <span className={`text-lg font-bold font-display ${val > 0 ? 'text-emerald-600' : val < 0 ? 'text-amber-600' : 'text-gray-500'}`}>
                                                {val > 0 ? '+' : ''}{val}%
                                            </span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Horario semanal de actividades', en: 'Weekly Activity Schedule' })} icon={CalendarDays} subtitle={selectedResident.name + ' -- ' + t({ es: 'horario habitual', en: 'regular schedule' })}>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                            {data.activityCalendar.map((day, i) => (
                                <div key={i} className="p-2.5 glass-panel text-center">
                                    <p className="text-xs font-bold text-brand-dark mb-2">{t(day.day)}</p>
                                    <div className="space-y-1">
                                        {day.activities.map((act, j) => (
                                            <p key={j} className="text-[10px] text-brand-muted bg-white/60 rounded-lg px-1.5 py-1 border border-white/70">{t(act)}</p>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ======== SECTION: MONTHLY REPORT ======== */}
            {activeSection === 'report' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Reporte narrativo mensual', en: 'Monthly Narrative Report' })} icon={BookOpen} subtitle={t({ es: 'Preparado el ', en: 'Prepared ' }) + t(data.monthlyReport.date)}>
                        <div className="p-5 rounded-2xl bg-purple-500/10 border border-purple-500/20 mb-4">
                            <p className="text-sm text-brand-dark leading-relaxed italic">
                                "{t(data.monthlyReport.narrative)}"
                            </p>
                            <p className="text-xs text-brand-muted mt-4">-- {t(data.monthlyReport.author)}</p>
                        </div>
                        <button onClick={() => window.print()} className="glass-btn w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-brand-primary">
                            <Download className="w-4 h-4" /> {t({ es: 'Descargar reporte completo (PDF)', en: 'Download Full Report (PDF)' })}
                        </button>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Métricas clave de este mes', en: 'Key Metrics This Month' })} icon={Activity} subtitle={t({ es: 'Vista simplificada del progreso', en: 'Simplified view of progress' })}>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {data.monthlyReport.keyMetrics.map((m, i) => (
                                <div key={i} className="p-4 glass-panel text-center">
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t(m.label)}</p>
                                    <p className="text-xl font-bold font-display text-brand-dark">{t(m.value)}</p>
                                    <div className="flex items-center justify-center gap-1 mt-1">
                                        {m.trend === 'up' ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : m.trend === 'down' ? <ArrowDownRight className="w-3 h-3 text-amber-500" /> : <Minus className="w-3 h-3 text-gray-400" />}
                                        <span className={`text-[11px] font-medium ${m.trend === 'up' ? 'text-emerald-600' : m.trend === 'down' ? 'text-amber-600' : 'text-gray-500'}`}>{t(m.change)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Tendencia de bienestar', en: 'Wellbeing Trend' })} icon={Heart} subtitle={t({ es: 'Progreso a lo largo de los meses', en: 'Progress across months' })}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.wellbeingTrend} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Line type="monotone" dataKey="physical" stroke="#059669" strokeWidth={2} name={t({ es: 'Físico', en: 'Physical' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="emotional" stroke="#7c3aed" strokeWidth={2} name={t({ es: 'Emocional', en: 'Emotional' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="nutrition" stroke="#d97706" strokeWidth={2} name={t({ es: 'Nutrición', en: 'Nutrition' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="engagement" stroke="#2563eb" strokeWidth={2} name={t({ es: 'Participación', en: 'Engagement' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="safety" stroke="#e11d48" strokeWidth={2} name={t({ es: 'Seguridad', en: 'Safety' })} dot={{ r: 3 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Recomendaciones del equipo de cuidado', en: 'Care Team Recommendations' })} icon={Stethoscope} subtitle={t({ es: 'Sugerencias para las próximas semanas', en: 'Suggestions for the coming weeks' })}>
                        <div className="space-y-2">
                            {data.monthlyReport.recommendations.map((rec, i) => (
                                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                    <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <span className="text-xs font-bold text-blue-600">{i + 1}</span>
                                    </div>
                                    <p className="text-sm text-brand-dark leading-relaxed">{t(rec)}</p>
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ======== SECTION: MOMENTS GALLERY ======== */}
            {activeSection === 'gallery' && useLive && linkedResident && (
                <MomentsGalleryPanel residentId={linkedResident.id} />
            )}
            {activeSection === 'gallery' && !(useLive && linkedResident) && (
                <div className="space-y-6">
                    <div className="glass-card p-4">
                        <div className="flex items-center gap-3 flex-wrap">
                            <Filter className="w-4 h-4 text-brand-accent" />
                            <span className="text-xs font-semibold text-brand-dark">{t({ es: 'Filtrar por:', en: 'Filter by:' })}</span>
                            {galleryCategories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setGalleryFilter(cat)}
                                    className={`text-[11px] font-medium px-2.5 py-1 rounded-full transition-colors ${galleryFilter === cat ? 'bg-brand-primary text-white border border-brand-primary' : 'glass-chip text-brand-muted hover:text-brand-dark'}`}
                                >
                                    {t(CATEGORY_LABELS[cat] || cat)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <SectionCard title={t({ es: 'Galería de momentos', en: 'Moments Gallery' })} icon={Camera} subtitle={selectedResident.name + ' -- ' + t({ es: 'actividades y experiencias', en: 'activities and experiences' })}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredGallery.map(act => {
                                const fav = isFavorited(act.id)
                                const catStyle = CATEGORY_COLORS[act.category] || 'bg-gray-500/10 text-gray-700 border-gray-500/20'
                                return (
                                    <div
                                        key={act.id}
                                        className="glass-card glass-hover overflow-hidden cursor-pointer group"
                                        onClick={() => setSelectedActivity(act)}
                                    >
                                        <div className="h-32 bg-gradient-to-br from-brand-light to-brand-accent/10 flex items-center justify-center relative">
                                            <Camera className="w-10 h-10 text-brand-muted/20" />
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleToggleFavorite(act.id) }}
                                                className={`absolute top-2 right-2 p-1.5 rounded-full transition-all ${fav ? 'bg-red-500/15 text-red-500' : 'bg-white/80 text-gray-400 hover:text-red-400'}`}
                                            >
                                                <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                                            </button>
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center justify-between mb-1">
                                                <p className="text-sm font-semibold text-brand-dark">{t(act.title)}</p>
                                                <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${catStyle}`}>{t(CATEGORY_LABELS[act.category] || act.category)}</span>
                                            </div>
                                            <p className="text-[10px] text-brand-muted mb-1">{act.date}</p>
                                            <p className="text-[11px] text-brand-muted line-clamp-2">{t(act.desc)}</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        {filteredGallery.length === 0 && (
                            <div className="text-center py-8">
                                <Camera className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                                <p className="text-sm text-brand-muted">{t({ es: 'No se encontraron actividades en esta categoría.', en: 'No activities found in this category.' })}</p>
                            </div>
                        )}
                    </SectionCard>

                    <SectionCard title={t({ es: 'Horario semanal de actividades', en: 'Weekly Activity Schedule' })} icon={CalendarDays} subtitle={t({ es: 'Actividades habituales de la semana', en: 'Regular activities for the week' })}>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                            {data.activityCalendar.map((day, i) => (
                                <div key={i} className="p-2.5 glass-panel text-center">
                                    <p className="text-xs font-bold text-brand-dark mb-2">{t(day.day)}</p>
                                    <div className="space-y-1">
                                        {day.activities.map((act, j) => (
                                            <p key={j} className="text-[10px] text-brand-muted bg-white/60 rounded-lg px-1.5 py-1 border border-white/70">{t(act)}</p>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ======== SECTION: VISIT SCHEDULER ======== */}
            {activeSection === 'visits' && useLive && linkedResident && (
                <VisitsPanel residentId={linkedResident.id} />
            )}
            {activeSection === 'visits' && !(useLive && linkedResident) && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Reservar una visita', en: 'Book a Visit' })} icon={Calendar} subtitle={t({ es: 'Seleccione un horario disponible para solicitar una visita', en: 'Select an available time slot to request a visit' })}>
                        <div className="space-y-2">
                            {data.visitSlots.map(slot => {
                                const booked = isBooked(slot.id)
                                return (
                                    <div
                                        key={slot.id}
                                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${booked ? 'border-emerald-500/20 bg-emerald-500/10' : slot.available ? 'border-white/60 bg-white/40 hover:border-brand-accent/40 hover:shadow-glass-sm cursor-pointer' : 'border-white/40 bg-white/20 opacity-50'}`}
                                    >
                                        <Calendar className={`w-5 h-5 flex-shrink-0 ${booked ? 'text-emerald-600' : slot.available ? 'text-brand-accent' : 'text-gray-400'}`} />
                                        <div className="flex-1">
                                            <span className="text-sm font-medium text-brand-dark">{slot.date}</span>
                                            <span className="text-xs text-brand-muted ml-2">{slot.time}</span>
                                        </div>
                                        {booked ? (
                                            <div className="flex items-center gap-1.5 text-emerald-700">
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span className="text-[11px] font-semibold">{t({ es: 'Solicitada', en: 'Requested' })}</span>
                                            </div>
                                        ) : slot.available ? (
                                            <button
                                                onClick={() => handleBookSlot(slot.id)}
                                                className="text-[11px] font-semibold text-brand-primary bg-brand-primary/10 px-3 py-1.5 rounded-xl hover:bg-brand-primary/20 transition-colors"
                                            >
                                                {t({ es: 'Solicitar visita', en: 'Request Visit' })}
                                            </button>
                                        ) : (
                                            <span className="text-[10px] text-brand-muted">{t({ es: 'No disponible', en: 'Unavailable' })}</span>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <SectionCard title={t({ es: 'Historial de visitas', en: 'Visit History' })} icon={Clock} subtitle={t({ es: 'Visitas anteriores', en: 'Previous visits' })}>
                            <div className="space-y-2">
                                {data.visitHistory.map((visit, i) => (
                                    <div
                                        key={i}
                                        onClick={() => setSelectedVisitDetail(visit)}
                                        className="p-3 glass-panel glass-hover cursor-pointer"
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-sm font-semibold text-brand-dark">{visit.date}</span>
                                            <span className="text-[10px] text-brand-muted">{visit.time}</span>
                                        </div>
                                        <p className="text-xs text-brand-muted">{t(visit.visitors)}</p>
                                        <p className="text-[11px] text-brand-dark mt-1 line-clamp-2">{t(visit.notes)}</p>
                                    </div>
                                ))}
                            </div>
                        </SectionCard>

                        <SectionCard title={t({ es: 'Guías de visita', en: 'Visit Guidelines' })} icon={Info} subtitle={t({ es: 'Información importante para visitantes', en: 'Important information for visitors' })}>
                            <div className="space-y-2">
                                {data.visitGuidelines.map((g, i) => (
                                    <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                        <div className="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                            <span className="text-[10px] font-bold text-blue-600">{i + 1}</span>
                                        </div>
                                        <p className="text-sm text-brand-dark leading-relaxed">{t(g)}</p>
                                    </div>
                                ))}
                            </div>
                        </SectionCard>
                    </div>
                </div>
            )}

            {/* ======== SECTION: MESSAGE TEAM ======== */}
            {activeSection === 'message' && useLive && linkedResident && (
                <MessagesPanel residentId={linkedResident.id} />
            )}
            {activeSection === 'message' && !(useLive && linkedResident) && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Historial de conversación', en: 'Conversation History' })} icon={MessageCircle} subtitle={t({ es: 'Sus mensajes con el equipo de cuidado', en: 'Your messages with the care team' })}>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {data.conversationHistory.map((msg, i) => (
                                <div
                                    key={msg.id || i}
                                    className={`flex gap-3 ${msg.from === 'family' ? 'flex-row-reverse' : ''}`}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.from === 'family' ? 'bg-brand-primary/10' : 'bg-emerald-500/10'}`}>
                                        {msg.from === 'family' ? <User className="w-4 h-4 text-brand-primary" /> : <Stethoscope className="w-4 h-4 text-emerald-600" />}
                                    </div>
                                    <div className={`max-w-[75%] p-3 rounded-xl ${msg.from === 'family' ? 'bg-brand-primary/5 border border-brand-primary/10' : 'bg-white/40 border border-white/60'}`}>
                                        {msg.category && (
                                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full mb-1 inline-block ${msg.category === 'Concern' ? 'bg-amber-500/10 text-amber-700 border border-amber-500/20' : msg.category === 'Gratitude' ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' : 'bg-blue-500/10 text-blue-700 border border-blue-500/20'}`}>
                                                {t(MSG_CATEGORY_LABELS[msg.category] || msg.category)}
                                            </span>
                                        )}
                                        <p className="text-sm text-brand-dark leading-relaxed">{t(msg.text)}</p>
                                        <div className="flex items-center justify-between mt-1.5">
                                            <p className="text-[10px] text-brand-muted">{msg.date}</p>
                                            {msg.respondedBy && (
                                                <p className="text-[10px] text-emerald-600 font-medium">{msg.respondedBy}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {sentMessages.map((msg, i) => (
                                <div
                                    key={'sent-' + i}
                                    className="flex gap-3 flex-row-reverse"
                                >
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-brand-primary/10">
                                        <User className="w-4 h-4 text-brand-primary" />
                                    </div>
                                    <div className="max-w-[75%] p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10">
                                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full mb-1 inline-block bg-blue-500/10 text-blue-700 border border-blue-500/20">
                                            {t(MSG_CATEGORY_LABELS[msg.category] || msg.category)}
                                        </span>
                                        <p className="text-sm text-brand-dark leading-relaxed">{msg.text}</p>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <p className="text-[10px] text-brand-muted">{msg.date}</p>
                                            <span className="text-[10px] text-amber-600 font-medium">{t({ es: 'En espera de respuesta', en: 'Awaiting response' })}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <SectionCard title={t({ es: 'Enviar un mensaje', en: 'Send a Message' })} icon={Send} subtitle={t({ es: 'Respuesta en un plazo de 48 horas', en: 'Response within 48 hours' })}>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Categoría', en: 'Category' })}</label>
                                    <div className="relative">
                                        <select
                                            value={messageCategory}
                                            onChange={e => setMessageCategory(e.target.value)}
                                            className="w-full appearance-none px-3 py-2 text-sm glass-input focus:outline-none text-brand-dark pr-8"
                                        >
                                            <option value="Question">{t({ es: 'Pregunta', en: 'Question' })}</option>
                                            <option value="Concern">{t({ es: 'Inquietud', en: 'Concern' })}</option>
                                            <option value="Gratitude">{t({ es: 'Agradecimiento', en: 'Gratitude' })}</option>
                                            <option value="Request">{t({ es: 'Solicitud', en: 'Request' })}</option>
                                        </select>
                                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Su mensaje', en: 'Your Message' })}</label>
                                    <textarea
                                        rows={4}
                                        value={message}
                                        onChange={e => setMessage(e.target.value)}
                                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                                        placeholder={t({ es: 'Escriba su mensaje aquí...', en: 'Write your message here...' })}
                                    />
                                </div>
                                <button
                                    onClick={handleSendMessage}
                                    disabled={!message.trim()}
                                    className={`flex items-center justify-center gap-2 w-full py-2.5 text-sm font-semibold transition-colors ${message.trim() ? 'btn-primary' : 'rounded-xl bg-black/[0.06] text-gray-400 cursor-not-allowed'}`}
                                >
                                    <Send className="w-4 h-4" /> {t({ es: 'Enviar mensaje', en: 'Send Message' })}
                                </button>
                            </div>
                        </SectionCard>

                        <SectionCard title={t({ es: 'Mensajes rápidos', en: 'Quick Messages' })} icon={Sparkles} subtitle={t({ es: 'Plantillas de mensajes predefinidas', en: 'Pre-written message templates' })}>
                            <div className="space-y-2">
                                {data.quickActions.map((qa, i) => (
                                    <button
                                        key={i}
                                        onClick={() => { setMessage(t(qa.template)); setMessageCategory('Question') }}
                                        className="w-full flex items-center gap-3 p-3 glass-panel glass-hover text-left"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                                            <Send className="w-3.5 h-3.5 text-brand-primary" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-brand-dark">{t(qa.label)}</p>
                                            <p className="text-[10px] text-brand-muted line-clamp-1">{t(qa.template)}</p>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                    </button>
                                ))}
                            </div>
                        </SectionCard>
                    </div>
                </div>
            )}

            {/* ======== MODALS ======== */}
            {selectedDimension && (
                <Modal onClose={() => setSelectedDimension(null)}>
                    <DimensionDetailModal dimension={selectedDimension} resident={selectedResident.name} onClose={() => setSelectedDimension(null)} />
                </Modal>
            )}

            {selectedActivity && (
                <Modal onClose={() => setSelectedActivity(null)}>
                    <ActivityDetailModal
                        activity={selectedActivity}
                        resident={selectedResident.name}
                        isFavorited={isFavorited(selectedActivity.id)}
                        onToggleFavorite={() => handleToggleFavorite(selectedActivity.id)}
                        onClose={() => setSelectedActivity(null)}
                    />
                </Modal>
            )}

            {selectedVisitDetail && (
                <Modal onClose={() => setSelectedVisitDetail(null)}>
                    <VisitDetailModal visit={selectedVisitDetail} resident={selectedResident.name} onClose={() => setSelectedVisitDetail(null)} />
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
                                        {profile.relationship && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20">{profile.relationship}</span>}
                                        {profile.emergencyContact && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 border border-red-500/20">{t({ es: 'Contacto de emergencia', en: 'Emergency Contact' })}</span>}
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Users className="w-3 h-3" /> {profile.residentsManaged} {profile.residentsManaged > 1 ? t({ es: 'seres queridos', en: 'loved ones' }) : t({ es: 'ser querido', en: 'loved one' })}</span>
                                    </div>
                                </div>
                                <button onClick={() => setEditingProfile(true)} className="glass-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-brand-dark">
                                    <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar perfil', en: 'Edit Profile' })}
                                </button>
                            </div>
                        </div>
                        <div className="p-6">
                            <p className="text-sm text-brand-dark leading-relaxed mb-5">{profile.bio}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <ProfileField icon={Mail} label={t({ es: 'Correo', en: 'Email' })} value={profile.email} />
                                <ProfileField icon={Phone} label={t({ es: 'Teléfono', en: 'Phone' })} value={profile.phone} />
                                <ProfileField icon={Heart} label={t({ es: 'Parentesco', en: 'Relationship' })} value={profile.relationship || t({ es: 'No especificado', en: 'Not specified' })} />
                                <ProfileField icon={Bell} label={t({ es: 'Contacto preferido', en: 'Preferred Contact' })} value={profile.preferredContact || t({ es: 'No especificado', en: 'Not specified' })} />
                                <ProfileField icon={Shield} label={t({ es: 'Contacto de emergencia', en: 'Emergency Contact' })} value={profile.emergencyContact ? t({ es: 'Sí', en: 'Yes' }) : t({ es: 'No', en: 'No' })} valueColor={profile.emergencyContact ? 'text-emerald-600' : 'text-brand-dark'} />
                                <ProfileField icon={Activity} label={t({ es: 'Estado del portal', en: 'Portal Status' })} value={t({ es: 'Activo', en: 'Active' })} valueColor="text-emerald-600" />
                            </div>
                        </div>
                    </div>

                    {/* Linked family members on this account */}
                    <SectionCard title={t({ es: 'Miembros de la familia', en: 'Family members' })} icon={Users} subtitle={t({ es: 'Familiares vinculados a esta cuenta', en: 'Relatives linked to this account' })}>
                        <div className="space-y-2">
                            {FAMILY_MEMBERS.map((m, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 glass-panel">
                                    <div className="w-9 h-9 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                                        <UserCircle className="w-4 h-4 text-brand-primary" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-semibold text-brand-dark">{m.name}</p>
                                        <p className="text-[10px] text-brand-muted">{t(m.relationship)}</p>
                                    </div>
                                    {m.primary && (
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex-shrink-0">
                                            {t({ es: 'Principal', en: 'Primary' })}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </SectionCard>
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
            <div className="p-5">{children}</div>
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

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function DimensionDetailModal({ dimension, resident, onClose }) {
    const { t } = useLanguage()
    const DimIcon = ICON_MAP[dimension.icon] || Heart
    const st = STATUS_LABELS[dimension.status]

    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${dimension.bg} ${dimension.border}`}>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/70 flex items-center justify-center">
                        <DimIcon className={`w-5 h-5 ${dimension.color}`} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(dimension.name)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {t({ es: 'Dimensión de bienestar', en: 'Wellbeing Dimension' })}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-black/[0.05] transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${st.bg}`}>{t(st.label)}</span>
                    <span className="text-2xl font-bold font-display text-brand-dark">{dimension.score}%</span>
                </div>

                <div className="w-full bg-black/[0.06] rounded-full h-3">
                    <div
                        className={`h-3 rounded-full transition-all ${dimension.score >= 80 ? 'bg-emerald-500' : dimension.score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                        style={{ width: dimension.score + '%' }}
                    />
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Resumen', en: 'Summary' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(dimension.desc)}</p>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas detalladas', en: 'Detailed Notes' })}</p>
                    <div className={`p-3 rounded-xl border ${dimension.bg} ${dimension.border}`}>
                        <p className="text-sm text-brand-dark leading-relaxed">{t(dimension.details)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function ActivityDetailModal({ activity, resident, isFavorited: fav, onToggleFavorite, onClose }) {
    const { t } = useLanguage()
    const catStyle = CATEGORY_COLORS[activity.category] || 'bg-gray-500/10 text-gray-700 border-gray-500/20'

    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Camera className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(activity.title)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {activity.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-black/[0.05] transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="h-48 bg-gradient-to-br from-brand-light to-brand-accent/10 rounded-xl flex items-center justify-center">
                    <Camera className="w-12 h-12 text-brand-muted/20" />
                </div>

                <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${catStyle}`}>{t(CATEGORY_LABELS[activity.category] || activity.category)}</span>
                    <button
                        onClick={onToggleFavorite}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${fav ? 'bg-red-500/10 text-red-600 border border-red-500/20' : 'glass-btn text-gray-500 hover:text-red-500'}`}
                    >
                        <Heart className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
                        {fav ? t({ es: 'En favoritos', en: 'Favorited' }) : t({ es: 'Agregar a favoritos', en: 'Add to Favorites' })}
                    </button>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Sobre este momento', en: 'About this moment' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(activity.desc)}</p>
                    </div>
                </div>

                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                    <p className="text-xs text-purple-700">
                        {t({ es: 'Las fotos y videos de las actividades están disponibles a solicitud. Contacte al equipo de actividades para más material de este evento.', en: 'Photos and videos from activities are available upon request. Contact the activities team for more media from this event.' })}
                    </p>
                </div>
            </div>
        </div>
    )
}

function VisitDetailModal({ visit, resident, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Visita', en: 'Visit' })} -- {visit.date}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {visit.time}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-black/[0.05] transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <Calendar className="w-3.5 h-3.5 text-brand-muted flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[10px] text-brand-muted uppercase tracking-wider">{t({ es: 'Fecha', en: 'Date' })}</p>
                            <p className="text-xs font-medium text-brand-dark">{visit.date}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border border-white/60">
                        <Clock className="w-3.5 h-3.5 text-brand-muted flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[10px] text-brand-muted uppercase tracking-wider">{t({ es: 'Hora', en: 'Time' })}</p>
                            <p className="text-xs font-medium text-brand-dark">{visit.time}</p>
                        </div>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Visitantes', en: 'Visitors' })}</p>
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-600" />
                        <p className="text-sm text-brand-dark">{t(visit.visitors)}</p>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de la visita', en: 'Visit Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(visit.notes)}</p>
                    </div>
                </div>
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
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' }, { key: 'relationship', label: { es: 'Parentesco', en: 'Relationship' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' }, { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'preferredContact', label: { es: 'Método de contacto preferido', en: 'Preferred Contact Method' }, type: 'text' },
    ]
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between bg-white/40">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div><h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar perfil', en: 'Edit Profile' })}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Actualice su información de contacto y personal', en: 'Update your contact and personal information' })}</p></div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-black/[0.05] transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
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
                    <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Acerca de', en: 'About' })}</label>
                    <textarea rows={3} value={form.bio || ''} onChange={e => update('bio', e.target.value)} className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark" />
                </div>
                <div className="flex items-center gap-3">
                    <label className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider">{t({ es: 'Contacto de emergencia', en: 'Emergency Contact' })}</label>
                    <button onClick={() => update('emergencyContact', !form.emergencyContact)} className={`px-3 py-1 text-xs font-medium rounded-xl border transition-colors ${form.emergencyContact ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700' : 'bg-white/40 border-white/60 text-gray-500'}`}>
                        {form.emergencyContact ? t({ es: 'Sí', en: 'Yes' }) : t({ es: 'No', en: 'No' })}
                    </button>
                </div>
            </div>
            <div className="px-6 py-4 border-t hairline flex justify-end gap-2">
                <button onClick={onClose} className="glass-btn px-4 py-2 text-sm font-medium text-brand-dark">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                <button onClick={() => onSave(form)} className="btn-primary flex items-center gap-2 px-5 py-2 text-sm font-semibold"><Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}</button>
            </div>
        </div>
    )
}
