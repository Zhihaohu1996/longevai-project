import { useState } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
    Brain, TrendingDown, Flower2, ShieldCheck, BookOpen, Flame, Calendar,
    ChevronDown, Circle, Clock, AlertTriangle, X, ChevronRight,
    CheckCircle2, Send, Plus, FileText,
    Heart, MessageCircle, Activity, ShieldAlert,
    CalendarDays, UserCircle, Pencil, GraduationCap, Briefcase, Building2, Globe, Phone, Mail, Save
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import AssessmentPanel from '../components/AssessmentPanel'
import { useAlertNotifications } from '../data/notifications'
import CapturePanel from '../components/forms/CapturePanel'
import { F03 } from '../forms/f03-psicologia'


/* ================================================================
   PROFILE DATA
   ================================================================ */

const PROFILE_STORAGE_KEY = 'longevai-psychologist-profile'

const DEFAULT_PROFILE = {
    name: 'Dr. Alejandra Vidal',
    title: 'Psicóloga Clínica -- Especialista en Tanatología',
    license: 'PSY-5521-MX',
    specialization: 'Gerontopsicología, Duelo y Consejería de Fin de Vida',
    email: 'a.vidal@longevai.care',
    phone: '+52 55 8421 0093',
    office: 'Consultorio de Psicología -- Edificio A, Habitación 110',
    institution: 'LongevAi Cuidado Residencial',
    education: 'Doctorado en Psicología Clínica, UNAM; Maestría en Tanatología, ITESM',
    certifications: 'Gerontopsicóloga Certificada, Tanatóloga Certificada (ALAF)',
    shiftStart: '09:00',
    shiftEnd: '17:00',
    bio: 'Especialista en bienestar emocional para adultos mayores. Áreas de enfoque: procesamiento del duelo, consejería de fin de vida, manejo de depresión y optimización de calidad de vida en entornos de cuidado residencial.',
}

function loadProfile() {
    try { const s = localStorage.getItem(PROFILE_STORAGE_KEY); return s ? { ...DEFAULT_PROFILE, ...JSON.parse(s) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   PER-RESIDENT DATA
   ================================================================ */

const RESIDENTS_LIST = [
    { id: 1, name: 'Elena Rodriguez', room: '101', age: 78, week: 12, conditions: ['Hipertensión', 'Diabetes T2'], referredBy: 'Dr. Gomez', intakeDate: 'Dec 15, 2025' },
    { id: 2, name: 'Carlos Mendez', room: '102', age: 82, week: 8, conditions: ['Osteoartritis', 'Deterioro cognitivo leve'], referredBy: 'Dr. Gomez', intakeDate: 'Jan 5, 2026' },
    { id: 3, name: 'María Silva', room: '103', age: 85, week: 15, conditions: ['Depresión', 'Dolor crónico'], referredBy: 'Dr. Torres', intakeDate: 'Nov 20, 2025' },
    { id: 4, name: 'Roberto Díaz', room: '106', age: 77, week: 3, conditions: ['Hipertensión', 'Obesidad'], referredBy: 'Dr. Gomez', intakeDate: 'Mar 1, 2026' },
]

const RESIDENT_DATA = {
    1: {
        risk: {
            level: 'monitor',
            gds: 7,
            whoqol: 62,
            sleepQuality: 'Fair',
            socialEngagement: 'Increasing',
            appetiteStatus: 'Good',
            observation: { es: 'Tendencia de mejoría, pero el GDS sigue por encima del punto de corte clínico (>=5). La participación social va en aumento. Se observa ansiedad vespertina, manejable con técnicas de relajación.', en: 'Improving trend, but GDS still above clinical cutoff (>=5). Social engagement increasing. Evening anxiety noted but manageable with relaxation techniques.' },
            consecutiveRed: 0,
            lastAssessment: 'Mar 25, 2026',
            recommendations: [
                { es: 'Continuar sesiones de TCC cada dos semanas', en: 'Continue bi-weekly CBT sessions' },
                { es: 'Vigilar los patrones de ansiedad vespertina', en: 'Monitor evening anxiety patterns' },
                { es: 'Fomentar la participación en actividades grupales', en: 'Encourage group activity participation' },
                { es: 'Coordinar con fisioterapia el vínculo entre estado de ánimo y movilidad', en: 'Coordinate with physiotherapist on mood-mobility link' },
            ],
        },
        gdsHistory: [
            { visit: 'Intake', score: 12, event: '', date: 'Dec 15, 2025', notes: { es: 'Tamizaje inicial. Puntaje elevado, consistente con trastorno de adaptación.', en: 'Initial screening. Elevated score consistent with adjustment disorder.' } },
            { visit: 'V2 (W3)', score: 11, event: '', date: 'Jan 5, 2026', notes: { es: 'Ligera mejoría. Comienza a adaptarse a la residencia.', en: 'Slight improvement. Beginning to adjust to facility.' } },
            { visit: 'V3 (W6)', score: 10, event: { es: 'Visita familiar', en: 'Family visit' }, date: 'Jan 26, 2026', notes: { es: 'Respuesta positiva a la visita de su hija. Estado de ánimo elevado brevemente.', en: 'Positive response to daughter visit. Mood briefly elevated.' } },
            { visit: 'V4 (W9)', score: 9, event: '', date: 'Feb 16, 2026', notes: { es: 'La mejoría gradual continúa. Comenzó a participar en actividades de jardinería.', en: 'Gradual improvement continuing. Started participating in garden activities.' } },
            { visit: 'V5 (W12)', score: 8, event: { es: 'Hospitalización por IVU', en: 'UTI hospitalization' }, date: 'Mar 8, 2026', notes: { es: 'Breve retroceso por la hospitalización. Recuperó el ánimo a los pocos días de regresar.', en: 'Brief setback due to hospitalization. Recovered mood within days of return.' } },
            { visit: 'V6 (W12)', score: 7, event: { es: 'Inicio de musicoterapia', en: 'Music therapy started' }, date: 'Mar 25, 2026', notes: { es: 'La musicoterapia tiene un impacto positivo notable. Su mejor puntaje hasta ahora.', en: 'Music therapy having noticeable positive impact. Best score yet.' } },
        ],
        whoqol: [
            { domain: 'Físico', baseline: 45, current: 62, ideal: 75 },
            { domain: 'Psicológico', baseline: 35, current: 55, ideal: 70 },
            { domain: 'Social', baseline: 40, current: 60, ideal: 70 },
            { domain: 'Ambiental', baseline: 55, current: 70, ideal: 80 },
        ],
        sessions: [
            { id: 1, date: 'Mar 25, 2026', session: 6, type: { es: 'TCC', en: 'CBT' }, duration: '45 min', observations: { es: 'Elena mostró mayor participación durante la sesión. Se habló de la reciente visita familiar y su impacto emocional positivo. Expresó interés en actividades grupales.', en: 'Elena showed increased engagement during session. Discussed recent family visit and its positive emotional impact. Expressed interest in group activities.' }, interventions: { es: 'Técnicas cognitivo-conductuales para manejar la ansiedad vespertina. Se le animó a participar en musicoterapia.', en: 'Cognitive behavioral techniques for managing evening anxiety. Encouraged participation in music therapy.' }, response: { es: 'Positiva. Abierta a nuevas sugerencias. Mantuvo contacto visual durante toda la sesión.', en: 'Positive. Open to new suggestions. Made eye contact throughout.' }, flagged: false, mood: { es: 'Estable-mejorando', en: 'Stable-Improving' }, nextSteps: { es: 'Continuar el enfoque de TCC en las rutinas vespertinas. Evaluar la participación en actividades grupales en la próxima sesión.', en: 'Continue CBT focus on evening routines. Assess group activity engagement at next session.' } },
            { id: 2, date: 'Mar 4, 2026', session: 5, type: { es: 'De apoyo', en: 'Supportive' }, duration: '40 min', observations: { es: 'Se observa cierto retraimiento tras la hospitalización. Menos comunicativa de lo habitual. Refiere mala calidad del sueño.', en: 'Some withdrawal noted after hospitalization. Less verbal than usual. Sleep quality reported as poor.' }, interventions: { es: 'Escucha de apoyo. Ejercicio de respiración para relajación. Se recomendaron a enfermería ajustes de higiene del sueño.', en: 'Supportive listening. Relaxation breathing exercise. Recommended sleep hygiene adjustments to nursing.' }, response: { es: 'Al inicio reservada, pero se abrió en los últimos 15 minutos. Aceptó probar la técnica de relajación.', en: 'Initially guarded but opened up in last 15 minutes. Agreed to try relaxation technique.' }, flagged: true, mood: { es: 'Bajo', en: 'Low' }, nextSteps: { es: 'Dar seguimiento a la calidad del sueño. Vigilar depresión posterior a la hospitalización. Coordinar con enfermería el protocolo de higiene del sueño.', en: 'Follow up on sleep quality. Monitor for post-hospitalization depression. Coordinate with nursing on sleep hygiene protocol.' } },
            { id: 3, date: 'Feb 11, 2026', session: 4, type: { es: 'TCC', en: 'CBT' }, duration: '45 min', observations: { es: 'Ánimo estable. Habló de sus visitas al jardín. Expresó gratitud por su avance en fisioterapia.', en: 'Stable mood. Talked about garden visits. Expressed gratitude for physiotherapy progress.' }, interventions: { es: 'Se reforzaron las experiencias positivas. Se exploró el sentido de propósito y la satisfacción con la rutina diaria.', en: 'Reinforced positive experiences. Explored sense of purpose and daily routine satisfaction.' }, response: { es: 'Buena participación. Sonrió con frecuencia. Pidió fotos de sus visitas al jardín.', en: 'Good engagement. Smiled frequently. Requested photos from garden visits.' }, flagged: false, mood: { es: 'Estable', en: 'Stable' }, nextSteps: { es: 'Continuar con el enfoque de reforzamiento positivo. Explorar su interés por actividades creativas.', en: 'Continue positive reinforcement approach. Explore creative activities interest.' } },
            { id: 4, date: 'Jan 21, 2026', session: 3, type: { es: 'TCC', en: 'CBT' }, duration: '45 min', observations: { es: 'Se abordan dificultades de adaptación. Extraña su hogar. Cierto llanto.', en: 'Discussing adjustment difficulties. Missing home environment. Some tearfulness.' }, interventions: { es: 'Validación de emociones. Reestructuración cognitiva en torno al marco de "pérdida vs. ganancia". Colocación de fotos familiares en su habitación.', en: 'Validation of feelings. Cognitive restructuring around "loss vs. gain" framing. Family photo placement in room.' }, response: { es: 'Llorosa al principio, pero más tranquila al final. Reconoció que se están formando nuevas amistades.', en: 'Tearful initially but calmer by end. Agreed that new friendships are forming.' }, flagged: false, mood: { es: 'Moderado', en: 'Moderate' }, nextSteps: { es: 'Continuar el apoyo en la adaptación. Facilitar vínculos sociales con residentes afines.', en: 'Continue adjustment support. Facilitate social connections with compatible residents.' } },
            { id: 5, date: 'Jan 7, 2026', session: 2, type: { es: 'Evaluación', en: 'Assessment' }, duration: '50 min', observations: { es: 'Evaluación psicológica integral. Ansiedad elevada ante el nuevo entorno. Alteración del sueño.', en: 'Comprehensive psychological assessment. Elevated anxiety about new environment. Sleep disruption.' }, interventions: { es: 'Aplicación completa de GDS y WHOQOL. Se estableció rapport terapéutico. Psicoeducación sobre el proceso de adaptación.', en: 'Full GDS and WHOQOL administration. Established therapeutic rapport. Psychoeducation about adjustment process.' }, response: { es: 'Cooperativa pero reservada. Respondió todas las preguntas de la evaluación. Expresó esperanza de mejorar.', en: 'Cooperative but reserved. Answered all assessment questions. Expressed hope for improvement.' }, flagged: false, mood: { es: 'Bajo-moderado', en: 'Low-Moderate' }, nextSteps: { es: 'Iniciar un programa estructurado de TCC. Se recomiendan sesiones cada dos semanas.', en: 'Begin structured CBT program. Bi-weekly sessions recommended.' } },
            { id: 6, date: 'Dec 18, 2025', session: 1, type: { es: 'Ingreso', en: 'Intake' }, duration: '60 min', observations: { es: 'Sesión inicial de ingreso. Antecedente de depresión leve, tratada previamente con Sertralina. Actualmente sin antidepresivos. La adaptación al cuidado residencial le genera malestar.', en: 'Initial intake session. History of mild depression, managed with Sertraline previously. Currently not on antidepressants. Adjustment to residential care causing distress.' }, interventions: { es: 'Evaluación de ingreso, construcción de rapport, planeación del tratamiento. GDS basal de 12 (depresión moderada). Se aplicó WHOQOL.', en: 'Intake assessment, rapport building, treatment planning. Baseline GDS 12 (moderate depression). WHOQOL administered.' }, response: { es: 'Dispuesta a participar en terapia. Cierta resistencia hacia las actividades grupales. Prefiere sesiones individuales al inicio.', en: 'Willing to engage in therapy. Some reluctance about group activities. Prefers individual sessions initially.' }, flagged: false, mood: { es: 'Bajo', en: 'Low' }, nextSteps: { es: 'Establecer sesiones individuales de TCC cada dos semanas. Introducir de forma gradual a las actividades grupales.', en: 'Establish bi-weekly individual CBT sessions. Gradually introduce to group activities.' } },
        ],
        thanatology: null,
        calendar: [
            { date: 'Apr 8, 2026', time: '10:00', type: { es: 'TCC individual', en: 'Individual CBT' }, status: 'scheduled', notes: { es: 'Enfoque en el manejo de la ansiedad vespertina', en: 'Focus on evening anxiety management' } },
            { date: 'Apr 22, 2026', time: '10:00', type: { es: 'TCC individual', en: 'Individual CBT' }, status: 'scheduled', notes: { es: 'Evaluación S14 -- readministración de GDS + WHOQOL', en: 'W14 assessment -- GDS + WHOQOL readministration' } },
            { date: 'Mar 25, 2026', time: '10:00', type: { es: 'TCC individual', en: 'Individual CBT' }, status: 'completed', notes: { es: 'Sesión 6 -- participación positiva', en: 'Session 6 -- positive engagement' } },
            { date: 'Mar 4, 2026', time: '10:00', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'completed', notes: { es: 'Seguimiento posterior a la hospitalización', en: 'Post-hospitalization follow-up' } },
            { date: 'Feb 11, 2026', time: '10:00', type: { es: 'TCC individual', en: 'Individual CBT' }, status: 'completed', notes: { es: 'Sesión 4 -- ánimo estable', en: 'Session 4 -- stable mood' } },
        ],
    },
    2: {
        risk: {
            level: 'monitor',
            gds: 8,
            whoqol: 55,
            sleepQuality: 'Good',
            socialEngagement: 'Limited',
            appetiteStatus: 'Good',
            observation: { es: 'GDS estable en 8 (depresión leve). Frustración por las limitaciones de movilidad que afectan su ánimo. Expresa inquietudes existenciales sobre la dependencia y el legado. Se vigila el estado cognitivo junto con el emocional.', en: 'GDS stable at 8 (mild depression). Frustration about mobility limitations affecting mood. Expressing existential concerns about dependency and legacy. Cognitive status monitored alongside emotional state.' },
            consecutiveRed: 0,
            lastAssessment: 'Mar 22, 2026',
            recommendations: [
                { es: 'Continuar sesiones de apoyo cada dos semanas', en: 'Continue bi-weekly supportive sessions' },
                { es: 'Abordar la frustración por la movilidad mediante reencuadre cognitivo', en: 'Address mobility frustration through cognitive reframing' },
                { es: 'Vigilar depresión secundaria al deterioro funcional', en: 'Monitor for depression secondary to functional decline' },
                { es: 'Coordinar con fisioterapia metas alcanzables', en: 'Coordinate with physiotherapist on achievable goals' },
            ],
        },
        gdsHistory: [
            { visit: 'Intake', score: 10, event: '', date: 'Jan 5, 2026', notes: { es: 'Síntomas depresivos moderados al ingreso. Relacionados con el reciente deterioro de la movilidad y la pérdida de independencia.', en: 'Moderate depressive symptoms at intake. Related to recent mobility decline and loss of independence.' } },
            { visit: 'V2 (W3)', score: 9, event: '', date: 'Jan 26, 2026', notes: { es: 'Ligera mejoría conforme se adapta a la rutina de cuidados.', en: 'Slight improvement as he adjusts to care routine.' } },
            { visit: 'V3 (W5)', score: 9, event: { es: 'Incidente de casi caída', en: 'Near-fall incident' }, date: 'Feb 9, 2026', notes: { es: 'La casi caída provocó un pico de ansiedad. GDS estable, pero ánimo frágil.', en: 'Near-fall caused anxiety spike. GDS stable but mood fragile.' } },
            { visit: 'V4 (W8)', score: 8, event: '', date: 'Mar 22, 2026', notes: { es: 'Mejoría gradual. Participa en hidroterapia, que disfruta.', en: 'Gradual improvement. Engaging in aquatherapy which he enjoys.' } },
        ],
        whoqol: [
            { domain: 'Físico', baseline: 38, current: 42, ideal: 65 },
            { domain: 'Psicológico', baseline: 42, current: 50, ideal: 70 },
            { domain: 'Social', baseline: 45, current: 48, ideal: 65 },
            { domain: 'Ambiental', baseline: 60, current: 65, ideal: 80 },
        ],
        sessions: [
            { id: 1, date: 'Mar 22, 2026', session: 4, type: { es: 'De apoyo', en: 'Supportive' }, duration: '45 min', observations: { es: 'Carlos expresó frustración por su movilidad limitada y la dependencia del andador. Se hablaron sus sentimientos sobre el envejecimiento y el legado.', en: 'Carlos expressed frustration about limited mobility and dependence on walking aid. Discussed feelings about aging and legacy.' }, interventions: { es: 'Escucha de apoyo. Reencuadre cognitivo en torno a "lo que aún puedo hacer". Exploración existencial: construcción de sentido a través de las relaciones familiares y las experiencias de vida.', en: 'Supportive listening. Cognitive reframing around "what I can still do." Existential exploration -- meaning-making through family relationships and life experiences.' }, response: { es: 'Participó profundamente. Compartió anécdotas de su carrera como arquitecto. Su ánimo mejoró al hablar de proyectos que dejan legado.', en: 'Engaged deeply. Shared stories about his career as an architect. Mood lifted when discussing legacy projects.' }, flagged: false, mood: { es: 'Moderado', en: 'Moderate' }, nextSteps: { es: 'Continuar el enfoque de revisión de vida. Considerar un proyecto de legado (p. ej., memorias, álbum de fotos). Explorar técnicas de manejo de la frustración.', en: 'Continue life review approach. Consider legacy project (e.g., memoir, photo album). Explore frustration management techniques.' } },
            { id: 2, date: 'Mar 8, 2026', session: 3, type: { es: 'De apoyo', en: 'Supportive' }, duration: '40 min', observations: { es: 'Ansioso tras el incidente de casi caída. Expresó miedo a perder más independencia. El sueño se alteró al principio, pero se normalizó.', en: 'Anxious after near-fall incident. Expressed fear of losing more independence. Sleep initially disrupted but normalized.' }, interventions: { es: 'Técnicas de manejo de la ansiedad. Se normalizó la respuesta de miedo. Se coordinaron con fisioterapia ejercicios para recuperar la confianza.', en: 'Anxiety management techniques. Normalized fear response. Coordinated with physiotherapy on confidence-building exercises.' }, response: { es: 'Al inicio agitado, pero se tranquilizó con ejercicios de respiración. Agradeció el enfoque práctico.', en: 'Initially agitated but calmed with breathing exercises. Appreciated practical approach.' }, flagged: true, mood: { es: 'Bajo-moderado', en: 'Low-Moderate' }, nextSteps: { es: 'Vigilar los niveles de ansiedad. Dar seguimiento a la calidad del sueño. Reforzar la tranquilidad respecto a la prevención de caídas.', en: 'Monitor anxiety levels. Follow up on sleep quality. Reinforce fall prevention reassurance.' } },
            { id: 3, date: 'Feb 15, 2026', session: 2, type: { es: 'TCC', en: 'CBT' }, duration: '45 min', observations: { es: 'Se habló de la adaptación al cuidado residencial. Extraña su taller en casa. La estimulación intelectual es importante para él.', en: 'Discussed adjustment to residential care. Misses his home workshop. Intellectual engagement is important to him.' }, interventions: { es: 'Reestructuración cognitiva en torno a la pérdida. Se exploraron actividades que sustituyeran su taller. Se sugirieron actividades de rompecabezas y diseño.', en: 'Cognitive restructuring around loss. Explored activities that could replace workshop engagement. Suggested puzzle and design activities.' }, response: { es: 'Receptivo a las sugerencias. Preguntó por revistas de arquitectura y materiales de dibujo.', en: 'Receptive to suggestions. Asked about architecture magazines and drawing materials.' }, flagged: false, mood: { es: 'Moderado', en: 'Moderate' }, nextSteps: { es: 'Facilitar el acceso a actividades de diseño y arquitectura. Evaluar la tendencia del MMSE con el geriatra.', en: 'Facilitate access to design/architecture activities. Assess MMSE trends with geriatrician.' } },
        ],
        thanatology: { protocol: 'Monitoreo', type: { es: 'Reflexión existencial', en: 'Existential reflection' }, sessions: 2, notes: { es: 'Expresa inquietudes sobre el sentido y el legado. Exploración cuidadosa en curso. Sin malestar agudo. Se integra el enfoque de revisión de vida en las sesiones habituales.', en: 'Expressing concerns about meaning and legacy. Gentle exploration in progress. No acute distress. Integrating life review approach into regular sessions.' }, startDate: 'Feb 15, 2026', lastSession: 'Mar 22, 2026', keyThemes: [
            { es: 'Dependencia y pérdida de autonomía', en: 'Dependency and autonomy loss' },
            { es: 'Legado y ser recordado', en: 'Legacy and being remembered' },
            { es: 'Relación con los hijos adultos', en: 'Relationship with adult children' },
        ] },
        calendar: [
            { date: 'Apr 8, 2026', time: '11:30', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'scheduled', notes: { es: 'Enfoque en la planeación del proyecto de legado', en: 'Focus on legacy project planning' } },
            { date: 'Apr 22, 2026', time: '11:30', type: { es: 'TCC individual', en: 'Individual CBT' }, status: 'scheduled', notes: { es: 'Seguimiento de rutina', en: 'Routine follow-up' } },
            { date: 'Mar 22, 2026', time: '11:30', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'completed', notes: { es: 'Sesión 4 -- temas existenciales', en: 'Session 4 -- existential themes' } },
            { date: 'Mar 11, 2026', time: '10:00', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'missed', notes: { es: 'Carlos indispuesto -- reagendada', en: 'Carlos unwell -- rescheduled' } },
            { date: 'Mar 8, 2026', time: '11:30', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'completed', notes: { es: 'Ansiedad posterior a la casi caída', en: 'Post-near-fall anxiety' } },
        ],
    },
    3: {
        risk: {
            level: 'at-risk',
            gds: 12,
            whoqol: 42,
            sleepQuality: 'Poor',
            socialEngagement: 'Withdrawn',
            appetiteStatus: 'En declive',
            observation: { es: 'El GDS empeoró de 10 a 12 en las últimas 3 semanas. María se ha aislado de las actividades grupales y refiere sentirse sola. Duerme en promedio 4-5 horas. Disminución del apetito: 3 rechazos consecutivos del desayuno. Procesamiento activo del duelo por la pérdida de su cónyuge. Requiere revisión urgente de medicación y mayor frecuencia de sesiones.', en: 'GDS worsened from 10 to 12 over past 3 weeks. Maria has withdrawn from group activities, reports feeling isolated. Sleep averaging 4-5 hours. Appetite decreased -- 3 consecutive breakfast refusals. Active grief processing for spouse loss. Requires urgent medication review and increased session frequency.' },
            consecutiveRed: 2,
            lastAssessment: 'Mar 25, 2026',
            recommendations: [
                { es: 'URGENTE: Aumentar sesiones a 3 veces por semana', en: 'URGENT: Increase sessions to 3x/week' },
                { es: 'Coordinar con el médico familiar el aumento de la dosis de Sertralina', en: 'Coordinate with family doctor on Sertraline dose increase' },
                { es: 'Monitoreo diario del estado de ánimo por parte de enfermería', en: 'Daily mood monitoring by nursing staff' },
                { es: 'Reintroducir actividades sociales suaves con acompañamiento 1 a 1', en: 'Reintroduce gentle social activities with 1:1 support' },
                { es: 'Vigilar ideación suicida: sin indicadores actuales, pero se requiere vigilancia', en: 'Monitor suicidal ideation -- no current indicators but vigilance needed' },
                { es: 'Coordinación con nutrición para apoyar el apetito', en: 'Nutritionist coordination for appetite support' },
            ],
        },
        gdsHistory: [
            { visit: 'Intake', score: 14, event: '', date: 'Nov 20, 2025', notes: { es: 'Depresión severa al ingreso. Pérdida reciente del cónyuge (4 meses antes). Duelo agravado por dolor crónico.', en: 'Severe depression at intake. Recent spouse loss (4 months prior). Grief compounded by chronic pain.' } },
            { visit: 'V2 (W3)', score: 13, event: '', date: 'Dec 11, 2025', notes: { es: 'Mejoría mínima. Predomina el duelo. Reticente a participar.', en: 'Minimal improvement. Grief dominant. Reluctant to engage.' } },
            { visit: 'V3 (W6)', score: 12, event: { es: 'Visita de la hija', en: 'Daughter visit' }, date: 'Jan 1, 2026', notes: { es: 'Ligera mejoría tras la visita de su hija. Alivio emocional breve.', en: 'Slight improvement after daughter visit. Brief emotional relief.' } },
            { visit: 'V4 (W9)', score: 11, event: '', date: 'Jan 22, 2026', notes: { es: 'Mejoría lenta pero constante. Participa en terapia individual.', en: 'Slow but steady improvement. Engaging in individual therapy.' } },
            { visit: 'V5 (W12)', score: 10, event: { es: 'Inicio de musicoterapia', en: 'Started music therapy' }, date: 'Feb 12, 2026', notes: { es: 'La musicoterapia tuvo un efecto positivo inicial. El GDS pasó al rango leve.', en: 'Music therapy had initial positive effect. GDS crossed into mild range.' } },
            { visit: 'V6 (W14)', score: 11, event: { es: 'Aniversario del fallecimiento del cónyuge', en: 'Anniversary of spouse death' }, date: 'Mar 5, 2026', notes: { es: 'El aniversario desencadenó un retroceso. Mayor llanto y retraimiento.', en: 'Anniversary triggered regression. Increased tearfulness and withdrawal.' } },
            { visit: 'V7 (W15)', score: 12, event: '', date: 'Mar 25, 2026', notes: { es: 'El empeoramiento continúa. Pérdida de apetito y aislamiento social. Se requiere revisión URGENTE.', en: 'Worsening continues. Appetite loss and social withdrawal. URGENT review needed.' } },
        ],
        whoqol: [
            { domain: 'Físico', baseline: 32, current: 35, ideal: 60 },
            { domain: 'Psicológico', baseline: 22, current: 28, ideal: 65 },
            { domain: 'Social', baseline: 25, current: 30, ideal: 60 },
            { domain: 'Ambiental', baseline: 50, current: 55, ideal: 75 },
        ],
        sessions: [
            { id: 1, date: 'Mar 25, 2026', session: 8, type: { es: 'Terapia de duelo', en: 'Grief Therapy' }, duration: '50 min', observations: { es: 'María refirió sentirse cada vez más aislada. Se ha retirado de actividades grupales a las que antes asistía. Duerme 4-5 horas. Apetito notablemente disminuido. Expresó la sensación de que "nada ayuda".', en: 'Maria reported feeling increasingly isolated. Has withdrawn from group activities she previously attended. Sleep 4-5 hours. Appetite significantly decreased. Expressed feeling that "nothing helps."' }, interventions: { es: 'Escucha activa. Se validó el retroceso del duelo como algo normal cerca de los aniversarios. Confrontación suave con la realidad de las cogniciones de desesperanza. Se completó la valoración de seguridad: sin ideación suicida.', en: 'Active listening. Validated grief regression as normal around anniversaries. Gentle reality testing on hopelessness cognitions. Safety assessment completed -- no suicidal ideation.' }, response: { es: 'Llorosa durante toda la sesión. Contacto visual mínimo. Reconoció que la visita de su hija ayudó brevemente. Reticente a comprometerse con actividades grupales.', en: 'Tearful throughout. Minimal eye contact. Did acknowledge that daughter visit helped briefly. Reluctant to commit to group activities.' }, flagged: true, mood: { es: 'Bajo', en: 'Low' }, nextSteps: { es: 'URGENTE: Recomendar al médico familiar aumentar la dosis de Sertralina. Aumentar la frecuencia de sesiones a 3 veces por semana. Revisión diaria del ánimo por enfermería. Reintroducción social suave 1 a 1.', en: 'URGENT: Recommend Sertraline dose increase to family doctor. Increase session frequency to 3x/week. Daily nursing mood check. Gentle 1:1 social reintroduction.' } },
            { id: 2, date: 'Mar 15, 2026', session: 7, type: { es: 'Terapia de duelo', en: 'Grief Therapy' }, duration: '45 min', observations: { es: 'El aniversario del fallecimiento de su esposo (10 de marzo) desencadenó un retroceso significativo. Llanto frecuente. Duerme mal. Omite comidas.', en: 'Anniversary of husband death (Mar 10) triggered significant regression. Crying frequently. Not sleeping well. Missing meals.' }, interventions: { es: 'Procesamiento del duelo. Trabajo con recuerdos: revisión de fotos de su esposo. Se exploró el significado de la relación. Se brindó psicoeducación sobre las reacciones de aniversario.', en: 'Grief processing. Memory work -- looking at photos of husband. Explored meaning of relationship. Provided psychoeducation about anniversary reactions.' }, response: { es: 'Muy emotiva. Compartió recuerdos de su esposo. Dijo sentirse "dejada atrás". Aceptó el consuelo, pero permanece muy triste.', en: 'Deeply emotional. Shared memories of husband. Said she feels "left behind." Accepted comfort but remains very sad.' }, flagged: true, mood: { es: 'Muy bajo', en: 'Very Low' }, nextSteps: { es: 'Vigilar de cerca por posible mayor deterioro. Considerar ajuste de medicación. Planear estrategias de apoyo para futuras fechas de aniversario.', en: 'Monitor closely for further decline. Consider medication adjustment. Plan anniversary support strategies for future dates.' } },
            { id: 3, date: 'Feb 25, 2026', session: 6, type: { es: 'TCC + duelo', en: 'CBT + Grief' }, duration: '45 min', observations: { es: 'Sesión mixta. Algunos momentos positivos al hablar de la musicoterapia, pero persiste una tristeza de fondo.', en: 'Mixed session. Some positive moments when discussing music therapy. But underlying sadness persistent.' }, interventions: { es: 'Se combinó el cuestionamiento de pensamientos de la TCC con el trabajo de duelo. Se usó la música como puente emocional. Se introdujo un diario de gratitud como práctica diaria.', en: 'Combined CBT thought challenging with grief work. Used music as emotional bridge. Introduced gratitude journaling as daily practice.' }, response: { es: 'Se involucró en la conversación sobre la música. Probó el ejercicio de gratitud con reticencia. Dijo que "intentaría encontrar una cosa".', en: 'Engaged with music discussion. Tried gratitude exercise reluctantly. Said she would "try to find one thing."' }, flagged: false, mood: { es: 'Bajo-moderado', en: 'Low-Moderate' }, nextSteps: { es: 'Dar seguimiento a la adherencia al diario de gratitud. Continuar la coordinación de musicoterapia. Vigilar posibles retrocesos.', en: 'Follow up on gratitude journaling adherence. Continue music therapy coordination. Monitor for regression.' } },
        ],
        thanatology: { protocol: 'Activo', type: { es: 'Duelo (pérdida del cónyuge)', en: 'Grief (spouse loss)' }, sessions: 6, notes: { es: 'Procesa la pérdida de su esposo Eduardo (fallecido en septiembre de 2025). Estuvieron casados 58 años. Actualmente presenta un patrón de duelo complicado: el aniversario desencadenó un retroceso significativo. Transita entre las fases de enojo, negociación y depresión. El trabajo de aceptación continúa, pero es frágil.', en: 'Processing loss of husband Eduardo (died Sep 2025). Married 58 years. Currently in complicated grief pattern -- anniversary triggered significant regression. Moving between anger, bargaining, and depression phases. Acceptance work ongoing but fragile.' }, startDate: 'Nov 25, 2025', lastSession: 'Mar 25, 2026', keyThemes: [
            { es: 'Soledad y sensación de haber quedado atrás', en: 'Loneliness and feeling "left behind"' },
            { es: 'Pérdida de identidad como esposa/compañera', en: 'Loss of identity as wife/partner' },
            { es: 'Miedo a morir sola', en: 'Fear of dying alone' },
            { es: 'Culpa por los momentos de felicidad', en: 'Guilt about moments of happiness' },
        ] },
        calendar: [
            { date: 'Apr 7, 2026', time: '10:00', type: { es: 'Terapia de duelo', en: 'Grief Therapy' }, status: 'scheduled', notes: { es: 'URGENTE -- sesión de frecuencia aumentada', en: 'URGENT -- increased frequency session' } },
            { date: 'Apr 9, 2026', time: '10:00', type: { es: 'Terapia de duelo', en: 'Grief Therapy' }, status: 'scheduled', notes: { es: 'Seguimiento del ajuste de medicación', en: 'Follow-up on medication adjustment' } },
            { date: 'Apr 11, 2026', time: '10:00', type: { es: 'De apoyo', en: 'Supportive' }, status: 'scheduled', notes: { es: 'Esquema de 3 veces por semana -- seguimiento', en: '3x/week schedule -- check-in' } },
            { date: 'Mar 25, 2026', time: '10:00', type: { es: 'Terapia de duelo', en: 'Grief Therapy' }, status: 'completed', notes: { es: 'Sesión 8 -- se observa empeoramiento', en: 'Session 8 -- worsening noted' } },
            { date: 'Mar 15, 2026', time: '10:00', type: { es: 'Terapia de duelo', en: 'Grief Therapy' }, status: 'completed', notes: { es: 'Procesamiento del aniversario', en: 'Anniversary processing' } },
        ],
    },
    4: {
        risk: {
            level: 'stable',
            gds: 5,
            whoqol: 68,
            sleepQuality: 'Good',
            socialEngagement: 'Activo',
            appetiteStatus: 'Good (monitoring portions)',
            observation: { es: 'Roberto se está adaptando bien al cuidado residencial. GDS 5 (limítrofe normal). Motivado para el cambio de estilo de vida. Buena participación social con otros residentes. Enfoque psicológico principal: apoyo en la adaptación y mantenimiento de la motivación para el programa de manejo de peso.', en: 'Roberto is adjusting well to residential care. GDS 5 (borderline normal). Motivated for lifestyle change. Good social engagement with other residents. Main psychological focus: adjustment support and motivation maintenance for weight management program.' },
            consecutiveRed: 0,
            lastAssessment: 'Mar 20, 2026',
            recommendations: [
                { es: 'Bastan sesiones de seguimiento mensuales', en: 'Monthly check-in sessions sufficient' },
                { es: 'Apoyar la motivación para el programa de dieta y ejercicio', en: 'Support motivation for dietary and exercise program' },
                { es: 'Vigilar dificultades de adaptación', en: 'Monitor for adjustment difficulties' },
                { es: 'Enfoque de reforzamiento positivo', en: 'Positive reinforcement approach' },
            ],
        },
        gdsHistory: [
            { visit: 'Intake', score: 6, event: '', date: 'Mar 1, 2026', notes: { es: 'Síntomas depresivos leves al ingreso. Relacionados con la preocupación por el cambio de estilo de vida y estar lejos de casa.', en: 'Mild depressive symptoms at intake. Related to lifestyle change concerns and being away from home.' } },
            { visit: 'V2 (W2)', score: 5, event: '', date: 'Mar 15, 2026', notes: { es: 'Adaptación rápida. Se relaciona socialmente. Motivado por sus metas de mejora en salud.', en: 'Quick adjustment. Engaging socially. Motivated by health improvement goals.' } },
            { visit: 'V3 (W3)', score: 5, event: '', date: 'Mar 20, 2026', notes: { es: 'Estable. Disfruta las actividades. Positivo respecto a su avance en el manejo de peso.', en: 'Stable. Enjoying activities. Positive about weight management progress.' } },
        ],
        whoqol: [
            { domain: 'Físico', baseline: 55, current: 60, ideal: 75 },
            { domain: 'Psicológico', baseline: 62, current: 68, ideal: 80 },
            { domain: 'Social', baseline: 65, current: 72, ideal: 80 },
            { domain: 'Ambiental', baseline: 60, current: 68, ideal: 80 },
        ],
        sessions: [
            { id: 1, date: 'Mar 20, 2026', session: 2, type: { es: 'De apoyo', en: 'Supportive' }, duration: '30 min', observations: { es: 'Roberto se adapta bien. Activo en las actividades sociales. Entusiasmado con el programa de ejercicio. Su principal preocupación es extrañar a su esposa en casa.', en: 'Roberto is adjusting well. Active in social activities. Enthusiastic about exercise program. Main concern is missing his wife at home.' }, interventions: { es: 'Escucha de apoyo. Entrevista motivacional para el cambio de conductas de salud. Se hablaron estrategias de comunicación con su esposa para el contacto diario.', en: 'Supportive listening. Motivational interviewing for health behavior change. Discussed communication strategies with wife for daily check-ins.' }, response: { es: 'Muy participativo. Conversador y positivo. Tiene metas de salud claras. Aprecia el entorno estructurado.', en: 'Very engaged. Talkative and positive. Has clear health goals. Appreciates structured environment.' }, flagged: false, mood: { es: 'Estable-bueno', en: 'Stable-Good' }, nextSteps: { es: 'Seguimientos mensuales. Enfocarse en sostener la motivación. No se requiere intervención intensiva.', en: 'Monthly check-ins. Focus on sustaining motivation. No intensive intervention needed.' } },
            { id: 2, date: 'Mar 5, 2026', session: 1, type: { es: 'Ingreso', en: 'Intake' }, duration: '45 min', observations: { es: 'Evaluación inicial. Roberto se presenta motivado y orientado a metas. Ansiedad leve por estar lejos de su esposa. Sin rasgos depresivos significativos más allá de la adaptación.', en: 'Initial assessment. Roberto presents as motivated and goal-oriented. Mild anxiety about being away from wife. No significant depressive features beyond adjustment.' }, interventions: { es: 'Evaluación de ingreso. GDS 6, se aplicó WHOQOL. Plan de tratamiento: sesiones de apoyo mensuales. Psicoeducación sobre el proceso de adaptación.', en: 'Intake assessment. GDS 6, WHOQOL administered. Treatment plan: supportive monthly sessions. Psychoeducation about adjustment process.' }, response: { es: 'Cooperativo y abierto. Hizo preguntas sobre el programa. Ya está estableciendo vínculos sociales.', en: 'Cooperative and open. Asked questions about the program. Already making social connections.' }, flagged: false, mood: { es: 'Moderado-bueno', en: 'Moderate-Good' }, nextSteps: { es: 'Sesiones de apoyo mensuales. Vigilar la adaptación. Reforzar la participación social.', en: 'Monthly supportive sessions. Monitor adjustment. Reinforce social engagement.' } },
        ],
        thanatology: null,
        calendar: [
            { date: 'Apr 15, 2026', time: '14:00', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'scheduled', notes: { es: 'Seguimiento mensual', en: 'Monthly check-in' } },
            { date: 'Mar 20, 2026', time: '14:00', type: { es: 'Apoyo individual', en: 'Individual Supportive' }, status: 'completed', notes: { es: 'Sesión 2 -- adaptación positiva', en: 'Session 2 -- positive adjustment' } },
            { date: 'Mar 5, 2026', time: '14:00', type: { es: 'Evaluación de ingreso', en: 'Intake Assessment' }, status: 'completed', notes: { es: 'Ingreso inicial', en: 'Initial intake' } },
        ],
    },
}

/* ================================================================
   PSYCHOLOGIST ALERTS
   ================================================================ */

const PSY_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Maria Silva: el GDS empeoró a 12 -- se requiere revisión urgente de medicación', en: 'Maria Silva: GDS worsened to 12 -- urgent medication review needed' }, time: { es: 'hace 2 h', en: '2h ago' }, resident: 'María Silva' },
    { id: 2, severity: 'critical', area: { es: 'Conductual', en: 'Behavioral' }, message: { es: 'Maria Silva: aumenta el aislamiento social -- faltó a 3 actividades grupales', en: 'Maria Silva: Social withdrawal increasing -- missed 3 group activities' }, time: { es: 'hace 1 d', en: '1d ago' }, resident: 'María Silva' },
    { id: 3, severity: 'warning', area: { es: 'Nutrición', en: 'Nutrition' }, message: { es: 'Maria Silva: disminución del apetito -- 3 rechazos consecutivos del desayuno', en: 'Maria Silva: Appetite decline -- 3 consecutive breakfast refusals' }, time: { es: 'hace 1 d', en: '1d ago' }, resident: 'María Silva' },
    { id: 4, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Carlos Mendez: faltó a la sesión del 11 de marzo -- requiere reagendar', en: 'Carlos Mendez: Missed session Mar 11 -- needs rescheduling' }, time: { es: 'hace 3 d', en: '3d ago' }, resident: 'Carlos Mendez' },
    { id: 5, severity: 'info', area: { es: 'Progreso', en: 'Progress' }, message: { es: 'Elena Rodriguez: el GDS mejoró a 7 -- mejor puntaje desde el ingreso', en: 'Elena Rodriguez: GDS improved to 7 -- best score since intake' }, time: { es: 'hace 2 d', en: '2d ago' }, resident: 'Elena Rodriguez' },
    { id: 6, severity: 'info', area: { es: 'Logro', en: 'Milestone' }, message: { es: 'Roberto Diaz: la adaptación avanza bien -- GDS estable en 5', en: 'Roberto Diaz: Adjustment proceeding well -- GDS stable at 5' }, time: { es: 'hace 3 d', en: '3d ago' }, resident: 'Roberto Díaz' },
]

/* ================================================================
   STYLE CONFIGS
   ================================================================ */

const RISK_LEVELS = {
    stable: { label: { es: 'Estable', en: 'Stable' }, color: 'bg-emerald-500', textColor: 'text-emerald-700', bgColor: 'bg-emerald-500/10', borderColor: 'border-emerald-500/20', dotColor: '#059669' },
    monitor: { label: { es: 'Monitoreo', en: 'Monitor' }, color: 'bg-amber-500', textColor: 'text-amber-700', bgColor: 'bg-amber-500/10', borderColor: 'border-amber-500/20', dotColor: '#d97706' },
    'at-risk': { label: { es: 'En riesgo', en: 'At Risk' }, color: 'bg-red-500', textColor: 'text-red-700', bgColor: 'bg-red-500/10', borderColor: 'border-red-500/20', dotColor: '#dc2626' },
}

const GDS_BANDS = [
    { label: { es: 'Normal (0-4)', en: 'Normal (0-4)' }, color: '#059669', min: 0, max: 4 },
    { label: { es: 'Leve (5-8)', en: 'Mild (5-8)' }, color: '#d97706', min: 5, max: 8 },
    { label: { es: 'Moderada (9-11)', en: 'Moderate (9-11)' }, color: '#ea580c', min: 9, max: 11 },
    { label: { es: 'Severa (12-15)', en: 'Severe (12-15)' }, color: '#dc2626', min: 12, max: 15 },
]

const SESSION_STATUS_STYLE = {
    scheduled: { dot: 'bg-brand-primary', bg: 'bg-brand-primary/5', border: 'border-brand-primary/20', text: 'text-brand-primary' },
    completed: { dot: 'bg-emerald-500', bg: 'bg-white/40', border: 'hairline', text: 'text-emerald-600' },
    missed: { dot: 'bg-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-600' },
}

/* Display labels for values that also drive logic (kept as stable keys) */
const DOMAIN_LABELS = {
    'Físico': { es: 'Físico', en: 'Physical' },
    'Psicológico': { es: 'Psicológico', en: 'Psychological' },
    'Social': { es: 'Social', en: 'Social' },
    'Ambiental': { es: 'Ambiental', en: 'Environmental' },
}

const SLEEP_LABELS = {
    'Good': { es: 'Bueno', en: 'Good' },
    'Fair': { es: 'Regular', en: 'Fair' },
    'Poor': { es: 'Deficiente', en: 'Poor' },
}

const SOCIAL_LABELS = {
    'Increasing': { es: 'En aumento', en: 'Increasing' },
    'Limited': { es: 'Limitada', en: 'Limited' },
    'Withdrawn': { es: 'Retraída', en: 'Withdrawn' },
    'Activo': { es: 'Activa', en: 'Active' },
}

const PROTOCOL_LABELS = {
    'Activo': { es: 'Activo', en: 'Active' },
    'Monitoreo': { es: 'Monitoreo', en: 'Monitoring' },
}

const CAL_STATUS_LABELS = {
    scheduled: { es: 'Programada', en: 'Scheduled' },
    completed: { es: 'Completada', en: 'Completed' },
    missed: { es: 'Perdida', en: 'Missed' },
}

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

export default function PsychologistDashboard() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('risk')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS_LIST[0])
    const [selectedSession, setSelectedSession] = useState(null)
    const [selectedGdsPoint, setSelectedGdsPoint] = useState(null)
    const [profile, setProfile] = useState(loadProfile)
    const [editingProfile, setEditingProfile] = useState(false)

    /* Clinical notes — persisted in localStorage, keyed by residentId:sessionId */
    const [clinicalNotes, setClinicalNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('psy_clinical_notes') || '{}') } catch { return {} }
    })
    const [acknowledgedSessions, setAcknowledgedSessions] = useState(() => {
        try { return JSON.parse(localStorage.getItem('psy_ack_sessions') || '{}') } catch { return {} }
    })

    const persistNotes = (next) => { setClinicalNotes(next); localStorage.setItem('psy_clinical_notes', JSON.stringify(next)) }
    const persistAck = (next) => { setAcknowledgedSessions(next); localStorage.setItem('psy_ack_sessions', JSON.stringify(next)) }

    const handleAddNote = (residentId, sessionId, text) => {
        const key = residentId + ':' + sessionId
        const existing = clinicalNotes[key] || []
        const next = { ...clinicalNotes, [key]: [...existing, { text, timestamp: new Date().toLocaleString() }] }
        persistNotes(next)
    }
    const handleAcknowledge = (residentId, sessionId) => {
        const key = residentId + ':' + sessionId
        const next = { ...acknowledgedSessions, [key]: new Date().toLocaleString() }
        persistAck(next)
    }

    const data = RESIDENT_DATA[selectedResident.id]
    const riskCfg = RISK_LEVELS[data.risk.level]
    const dateLocale = lang === 'es' ? 'es-MX' : 'en-US'
    const whoqolChartData = data.whoqol.map(d => ({ ...d, domain: t(DOMAIN_LABELS[d.domain] || { es: d.domain, en: d.domain }) }))

    /* Live layer (same gating convention as the other migrated dashboards):
       real assessment charts + the bell showing real coordination alerts. */
    const useLive = flags.api.alerts && !flags.demoMode
    const alertNotifs = useAlertNotifications(useLive)

    return (
        <DashboardShell
            roleId="psychologist"
            roleTag={t({ es: 'Psicólogo -- Especialista en Tanatología', en: 'Psychologist -- Thanatology Specialist' })}
            title={t({ es: 'Monitoreo Emocional y Progreso Terapéutico', en: 'Emotional Monitoring & Therapeutic Progress' })}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={useLive ? alertNotifs : PSY_ALERTS.map(a => ({ ...a, area: t(a.area), message: t(a.message), time: t(a.time) }))}
        >
            {/* Date bar */}
            <div className="flex items-center justify-between glass-card px-5 py-3 mb-6">
                <div className="flex items-center gap-3">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(dateLocale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <button onClick={() => { setActiveSection('profile') }} className="flex items-center gap-2 px-3 py-1.5 glass-btn text-xs font-medium text-brand-dark">
                    <UserCircle className="w-4 h-4 text-brand-accent" /> {t({ es: 'Mi Perfil', en: 'My Profile' })}
                </button>
            </div>
            {/* Resident Selector */}
            <div className="glass-card p-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Brain className="w-5 h-5 text-brand-accent" />
                        <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Paciente:', en: 'Patient:' })}</span>
                    </div>
                    <div className="relative">
                        <select
                            value={selectedResident.id}
                            onChange={e => setSelectedResident(RESIDENTS_LIST.find(r => r.id === Number(e.target.value)))}
                            className="appearance-none glass-input px-4 py-2 pr-8 text-sm font-medium text-brand-dark focus:outline-none"
                        >
                            {RESIDENTS_LIST.map(r => (
                                <option key={r.id} value={r.id}>{r.name} ({t({ es: 'Hab', en: 'Rm' })} {r.room})</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                        <span>{t({ es: 'Edad:', en: 'Age:' })} <strong className="text-brand-dark">{selectedResident.age}</strong></span>
                        <span>{t({ es: 'Semana:', en: 'Week:' })} <strong className="text-brand-dark">{selectedResident.week}/16</strong></span>
                        <span>{t({ es: 'Referido por:', en: 'Referred by:' })} <strong className="text-brand-dark">{selectedResident.referredBy}</strong></span>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${riskCfg.bgColor} ${riskCfg.borderColor} border`}>
                            <Circle className={`w-2.5 h-2.5 fill-current ${riskCfg.color} ${riskCfg.textColor}`} />
                            <span className={`text-[10px] font-bold uppercase ${riskCfg.textColor}`}>{t(riskCfg.label)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION: RISK STATUS ── */}
            {/* ── SECTION: REGISTRAR DATOS (Módulo 3 · F-03) ── */}
            {activeSection === 'captura' && <CapturePanel form={F03} />}

            {activeSection === 'risk' && (
                <div className="space-y-6">
                    {/* Risk traffic light card */}
                    <div className={`glass-card ${riskCfg.borderColor} ${riskCfg.bgColor} p-5`}>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-4">
                            <div className="flex items-center gap-3">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${riskCfg.bgColor}`}>
                                    <ShieldAlert className={`w-8 h-8 ${riskCfg.textColor}`} />
                                </div>
                                <div>
                                    <span className={`text-lg font-bold ${riskCfg.textColor}`}>{t(riskCfg.label)}</span>
                                    <div className="flex items-center gap-3 text-xs text-brand-muted mt-0.5">
                                        <span>GDS: <strong className="text-brand-dark">{data.risk.gds}</strong></span>
                                        <span>WHOQOL: <strong className="text-brand-dark">{data.risk.whoqol}</strong></span>
                                        <span>{t({ es: 'Evaluado:', en: 'Assessed:' })} <strong className="text-brand-dark">{data.risk.lastAssessment}</strong></span>
                                    </div>
                                </div>
                            </div>
                            {data.risk.consecutiveRed > 0 && (
                                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-full">
                                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                                    <span className="text-[10px] font-bold text-red-700">{data.risk.consecutiveRed} {t({ es: 'evaluaciones consecutivas en riesgo', en: 'consecutive at-risk assessments' })}</span>
                                </div>
                            )}
                        </div>
                        <p className="text-sm text-brand-dark leading-relaxed mb-4">{t(data.risk.observation)}</p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                            <RiskMetric icon={TrendingDown} label={t({ es: 'Puntaje GDS', en: 'GDS Score' })} value={data.risk.gds + '/15'} status={data.risk.gds <= 4 ? 'good' : data.risk.gds <= 8 ? 'warn' : 'bad'} />
                            <RiskMetric icon={Flower2} label="WHOQOL" value={data.risk.whoqol + '/100'} status={data.risk.whoqol >= 60 ? 'good' : data.risk.whoqol >= 45 ? 'warn' : 'bad'} />
                            <RiskMetric icon={Heart} label={t({ es: 'Sueño', en: 'Sleep' })} value={t(SLEEP_LABELS[data.risk.sleepQuality] || { es: data.risk.sleepQuality, en: data.risk.sleepQuality })} status={data.risk.sleepQuality === 'Good' ? 'good' : data.risk.sleepQuality === 'Fair' ? 'warn' : 'bad'} />
                            <RiskMetric icon={MessageCircle} label={t({ es: 'Social', en: 'Social' })} value={t(SOCIAL_LABELS[data.risk.socialEngagement] || { es: data.risk.socialEngagement, en: data.risk.socialEngagement })} status={data.risk.socialEngagement === 'Activo' || data.risk.socialEngagement === 'Increasing' ? 'good' : data.risk.socialEngagement === 'Limited' ? 'warn' : 'bad'} />
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Recomendaciones clínicas', en: 'Clinical Recommendations' })}</p>
                            <div className="space-y-1">
                                {data.risk.recommendations.map((rec, i) => {
                                    const recText = t(rec)
                                    const urgent = recText.startsWith('URGENT')
                                    return (
                                        <div key={i} className="flex items-start gap-2 p-2 rounded-xl bg-white/40 border border-white/60">
                                            <ChevronRight className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${urgent ? 'text-red-500' : 'text-brand-accent'}`} />
                                            <p className={`text-xs ${urgent ? 'text-red-700 font-semibold' : 'text-brand-dark'}`}>{recText}</p>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── SECTION: GDS TRAJECTORY ── */}
            {activeSection === 'gds' && (
                <div className="space-y-6">
                    {/* REAL data first: the DB series (same one the copilot reads). */}
                    {useLive && <AssessmentPanel show="gds" />}
                    <SectionCard title={t({ es: 'Trayectoria del puntaje GDS', en: 'GDS Score Trajectory' })} icon={TrendingDown} subtitle={selectedResident.name + ' -- ' + data.gdsHistory.length + ' ' + t({ es: 'evaluaciones', en: 'assessments' })}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.gdsHistory} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="visit" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[0, 15]} reversed />
                                    <Tooltip
                                        contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }}
                                        formatter={(value) => [value, t({ es: 'Puntaje GDS', en: 'GDS Score' })]}
                                        labelFormatter={(label, payload) => {
                                            const item = payload?.[0]?.payload
                                            let result = label
                                            if (item?.date) result += ' | ' + item.date
                                            if (item?.event) result += ' | ' + t(item.event)
                                            return result
                                        }}
                                    />
                                    <Line type="monotone" dataKey="score" stroke="#8B3FD9" strokeWidth={2.5} name={t({ es: 'Puntaje GDS', en: 'GDS Score' })} dot={{ r: 5, fill: '#8B3FD9', cursor: 'pointer' }} activeDot={{ r: 7 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex gap-3 mt-3 flex-wrap text-[10px] text-brand-muted">
                            {GDS_BANDS.map(b => (
                                <span key={b.min} className="px-2 py-0.5 rounded-full border" style={{ backgroundColor: b.color + '10', borderColor: b.color + '30', color: b.color }}>{t(b.label)}</span>
                            ))}
                        </div>
                    </SectionCard>

                    {/* GDS assessment details */}
                    <SectionCard title={t({ es: 'Detalle de evaluaciones', en: 'Assessment Details' })} icon={FileText} subtitle={t({ es: 'Toca una evaluación para ver las notas', en: 'Click any assessment to view notes' })}>
                        <div className="space-y-2">
                            {data.gdsHistory.map((g, i) => {
                                const band = GDS_BANDS.find(b => g.score >= b.min && g.score <= b.max)
                                return (
                                    <div
                                        key={i}
                                        onClick={() => setSelectedGdsPoint(g)}
                                        className="flex items-center gap-3 p-3 glass-panel glass-hover cursor-pointer group"
                                    >
                                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-display font-bold text-sm" style={{ backgroundColor: band?.color || '#8B3FD9' }}>
                                            {g.score}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-brand-dark">{g.visit}</span>
                                                <span className="text-[10px] text-brand-muted">{g.date}</span>
                                            </div>
                                            {g.event && (
                                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary">{t(g.event)}</span>
                                            )}
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ── SECTION: WHOQOL SCORE ── */}
            {activeSection === 'whoqol' && (
                <div className="space-y-6">
                    {/* REAL data first: latest WHOQOL domains from the DB. */}
                    {useLive && <AssessmentPanel show="whoqol" />}
                    <SectionCard title={t({ es: 'Puntaje de bienestar WHOQOL', en: 'WHOQOL Wellbeing Score' })} icon={Flower2} subtitle={selectedResident.name + ' -- ' + t({ es: 'evaluación de 4 dominios', en: '4-domain assessment' })}>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={whoqolChartData}>
                                    <PolarGrid gridType="polygon" stroke="rgba(36,20,82,0.08)" />
                                    <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11, fill: '#7A778C' }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                    <Radar name={t({ es: 'Línea base', en: 'Baseline' })} dataKey="baseline" stroke="#9ca3af" fill="#9ca3af" fillOpacity={0.12} strokeWidth={1.5} />
                                    <Radar name={t({ es: 'Actual', en: 'Current' })} dataKey="current" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.25} strokeWidth={2} />
                                    <Radar name={t({ es: 'Rango ideal', en: 'Ideal Range' })} dataKey="ideal" stroke="#2FD4C6" fill="#2FD4C6" fillOpacity={0.08} strokeWidth={1.5} strokeDasharray="4 4" />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>

                    {/* Domain breakdown cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {whoqolChartData.map((d, i) => {
                            const change = d.current - d.baseline
                            const gap = d.ideal - d.current
                            const pct = Math.round((d.current / d.ideal) * 100)
                            return (
                                <div key={i} className="glass-card p-4">
                                    <p className="text-[11px] text-brand-muted uppercase font-semibold tracking-wider">{d.domain}</p>
                                    <div className="flex items-end gap-2 mt-1">
                                        <span className="text-3xl font-display font-bold text-brand-dark">{d.current}</span>
                                        <span className="text-xs text-brand-muted mb-1">/ {d.ideal} {t({ es: 'ideal', en: 'ideal' })}</span>
                                    </div>
                                    <div className="h-1.5 bg-black/[0.06] rounded-full mt-2">
                                        <div className="h-1.5 rounded-full bg-brand-primary transition-all" style={{ width: pct + '%' }} />
                                    </div>
                                    <div className="flex items-center justify-between mt-2 text-[10px]">
                                        <span className={change > 0 ? 'text-emerald-600' : change < 0 ? 'text-red-600' : 'text-brand-muted'}>
                                            {change > 0 ? '+' : ''}{change} {t({ es: 'desde línea base', en: 'from baseline' })} ({d.baseline})
                                        </span>
                                        <span className="text-brand-muted">{gap} {t({ es: 'pts al ideal', en: 'pts to ideal' })}</span>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* ── SECTION: SESSION LOG ── */}
            {activeSection === 'sessions' && (
                <SectionCard title={t({ es: 'Bitácora de evolución terapéutica', en: 'Therapeutic Evolution Log' })} icon={BookOpen} subtitle={selectedResident.name + ' -- ' + data.sessions.length + ' ' + t({ es: 'sesiones registradas', en: 'sessions recorded' })}>
                    <div className="space-y-3">
                        {data.sessions.map(entry => (
                            <div
                                key={entry.id}
                                onClick={() => setSelectedSession(entry)}
                                className={`p-4 cursor-pointer glass-hover group ${entry.flagged ? 'rounded-2xl border border-amber-500/20 bg-amber-500/10' : 'glass-panel'}`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Sesión', en: 'Session' })} {entry.session}</span>
                                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary font-medium">{t(entry.type)}</span>
                                        {entry.flagged && (
                                            <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                                                <AlertTriangle className="w-3 h-3" /> {t({ es: 'Marcada', en: 'Flagged' })}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-brand-muted">{entry.duration}</span>
                                        <div className="flex items-center gap-1 text-[11px] text-brand-muted">
                                            <Clock className="w-3 h-3" /> {entry.date}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-xs text-brand-muted line-clamp-2">{t(entry.observations)}</p>
                                <div className="flex items-center justify-between mt-2">
                                    <span className="text-[10px] text-brand-muted">{t({ es: 'Ánimo:', en: 'Mood:' })} <strong className="text-brand-dark">{t(entry.mood)}</strong></span>
                                    <span className="text-[10px] font-semibold text-brand-primary flex items-center gap-1 opacity-0 group-hover:opacity-100">
                                        {t({ es: 'Ver detalle', en: 'View details' })} <ChevronRight className="w-3 h-3" />
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: THANATOLOGICAL ── */}
            {activeSection === 'thanatology' && (
                <SectionCard title={t({ es: 'Seguimiento de acompañamiento tanatológico', en: 'Thanatological Support Tracker' })} icon={Flame} subtitle={selectedResident.name}>
                    {!data.thanatology ? (
                        <div className="text-center py-8">
                            <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                            <p className="text-sm font-medium text-brand-dark">{t({ es: 'Sin protocolo tanatológico activo', en: 'No active thanatological protocol' })}</p>
                            <p className="text-xs text-brand-muted mt-1">{t({ es: 'Este paciente no requiere actualmente acompañamiento de fin de vida ni de duelo', en: 'This patient does not currently require end-of-life or grief support' })}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className={`p-5 rounded-2xl border ${data.thanatology.protocol === 'Activo' ? 'border-violeta/20 bg-violeta/10' : 'border-amber-500/20 bg-amber-500/10'}`}>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <Flame className={`w-5 h-5 ${data.thanatology.protocol === 'Activo' ? 'text-violeta-txt' : 'text-amber-600'}`} />
                                        <span className="text-sm font-bold text-brand-dark">{t(data.thanatology.type)}</span>
                                    </div>
                                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${data.thanatology.protocol === 'Activo' ? 'bg-violeta/10 text-violeta-txt border-violeta/20' : 'bg-amber-500/10 text-amber-700 border-amber-500/20'}`}>
                                        {t(PROTOCOL_LABELS[data.thanatology.protocol] || { es: data.thanatology.protocol, en: data.thanatology.protocol })}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                                    <InfoRow icon={BookOpen} label={t({ es: 'Sesiones', en: 'Sessions' })} value={data.thanatology.sessions + ' ' + t({ es: 'completadas', en: 'completed' })} />
                                    <InfoRow icon={Calendar} label={t({ es: 'Inicio', en: 'Started' })} value={data.thanatology.startDate} />
                                    <InfoRow icon={Clock} label={t({ es: 'Última sesión', en: 'Last Session' })} value={data.thanatology.lastSession} />
                                </div>

                                <div className="mb-4">
                                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas clínicas', en: 'Clinical Notes' })}</p>
                                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                                        <p className="text-sm text-brand-dark leading-relaxed">{t(data.thanatology.notes)}</p>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Temas clave', en: 'Key Themes' })}</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {data.thanatology.keyThemes.map((theme, i) => (
                                            <span key={i} className="glass-chip text-[11px] font-medium px-2.5 py-1 text-brand-dark">{t(theme)}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </SectionCard>
            )}

            {/* ── SECTION: CALENDAR ── */}
            {activeSection === 'calendar' && (
                <SectionCard title={t({ es: 'Calendario de sesiones', en: 'Session Calendar' })} icon={Calendar} subtitle={selectedResident.name + ' -- ' + t({ es: 'sesiones próximas y pasadas', en: 'upcoming & past sessions' })}>
                    <div className="space-y-2">
                        {data.calendar.map((s, i) => {
                            const st = SESSION_STATUS_STYLE[s.status] || SESSION_STATUS_STYLE.scheduled
                            return (
                                <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border ${st.border} ${st.bg}`}>
                                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${st.dot}`} />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium text-brand-dark">{t(s.type)}</p>
                                            <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${st.bg} ${st.text}`}>{t(CAL_STATUS_LABELS[s.status] || { es: s.status, en: s.status })}</span>
                                        </div>
                                        <p className="text-[11px] text-brand-muted">{s.date} {t({ es: 'a las', en: 'at' })} {s.time}</p>
                                        {s.notes && <p className="text-[10px] text-brand-muted mt-0.5">{t(s.notes)}</p>}
                                    </div>
                                    {s.status === 'scheduled' && (
                                        <span className="text-[10px] font-medium text-brand-primary flex items-center gap-1">
                                            <Clock className="w-3 h-3" /> {t({ es: 'Próximo', en: 'Upcoming' })}
                                        </span>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: PROFILE ── */}
            {activeSection === 'profile' && (
                <div className="space-y-6">
                    <div className="glass-card overflow-hidden">
                        <div className="px-5 py-4 border-b hairline flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <UserCircle className="w-5 h-5 text-brand-accent" />
                                <div>
                                    <h3 className="text-sm font-semibold text-brand-dark">{t({ es: 'Mi Perfil', en: 'My Profile' })}</h3>
                                    <p className="text-[11px] text-brand-muted">{t({ es: 'Información personal y profesional', en: 'Personal and professional information' })}</p>
                                </div>
                            </div>
                            <button onClick={() => setEditingProfile(true)} className="flex items-center gap-1.5 px-3 py-1.5 glass-btn text-xs font-medium text-brand-dark">
                                <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar', en: 'Edit' })}
                            </button>
                        </div>
                        <div className="p-5">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-16 h-16 rounded-2xl bg-brand-primary/10 flex items-center justify-center">
                                    <UserCircle className="w-9 h-9 text-brand-primary" />
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold text-brand-dark">{profile.name}</h4>
                                    <p className="text-xs text-brand-muted">{profile.title}</p>
                                    <p className="text-[10px] text-brand-accent font-semibold mt-0.5">{t({ es: 'Cédula:', en: 'License:' })} {profile.license}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <ProfileField icon={Brain} label={t({ es: 'Especialización', en: 'Specialization' })} value={profile.specialization} />
                                <ProfileField icon={Mail} label={t({ es: 'Correo', en: 'Email' })} value={profile.email} />
                                <ProfileField icon={Phone} label={t({ es: 'Teléfono', en: 'Phone' })} value={profile.phone} />
                                <ProfileField icon={Building2} label={t({ es: 'Consultorio', en: 'Office' })} value={profile.office} />
                                <ProfileField icon={Globe} label={t({ es: 'Institución', en: 'Institution' })} value={profile.institution} />
                                <ProfileField icon={GraduationCap} label={t({ es: 'Formación', en: 'Education' })} value={profile.education} />
                                <ProfileField icon={Briefcase} label={t({ es: 'Certificaciones', en: 'Certifications' })} value={profile.certifications} />
                                <ProfileField icon={Clock} label={t({ es: 'Horario de turno', en: 'Shift Hours' })} value={profile.shiftStart + ' -- ' + profile.shiftEnd} />
                            </div>
                            {profile.bio && (
                                <div className="mt-4 p-3 rounded-xl bg-white/40 border border-white/60">
                                    <p className="text-[10px] text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Biografía', en: 'Bio' })}</p>
                                    <p className="text-sm text-brand-dark leading-relaxed">{profile.bio}</p>
                                </div>
                            )}
                        </div>
                    </div>
                    {editingProfile && (
                        <Modal onClose={() => setEditingProfile(false)}>
                            <ProfileEditModal profile={profile} onClose={() => setEditingProfile(false)} onSave={p => { setProfile(p); saveProfile(p); setEditingProfile(false) }} />
                        </Modal>
                    )}
                </div>
            )}

            {/* ── MODALS ── */}
            {selectedSession && (
                <Modal onClose={() => setSelectedSession(null)}>
                    <SessionDetailModal
                        session={selectedSession}
                        resident={selectedResident.name}
                        residentId={selectedResident.id}
                        notes={clinicalNotes[selectedResident.id + ':' + selectedSession.id] || []}
                        acknowledgedAt={acknowledgedSessions[selectedResident.id + ':' + selectedSession.id] || null}
                        onAddNote={(text) => handleAddNote(selectedResident.id, selectedSession.id, text)}
                        onAcknowledge={() => handleAcknowledge(selectedResident.id, selectedSession.id)}
                        onClose={() => setSelectedSession(null)}
                    />
                </Modal>
            )}
            {selectedGdsPoint && (
                <Modal onClose={() => setSelectedGdsPoint(null)}>
                    <GdsDetailModal point={selectedGdsPoint} resident={selectedResident.name} onClose={() => setSelectedGdsPoint(null)} />
                </Modal>
            )}
        </DashboardShell>
    )
}

/* ================================================================
   SUB-COMPONENTS
   ================================================================ */

function RiskMetric({ icon: Icon, label, value, status }) {
    const statusColors = { good: 'text-emerald-700 bg-emerald-500/10 border-emerald-500/20', warn: 'text-amber-700 bg-amber-500/10 border-amber-500/20', bad: 'text-red-700 bg-red-500/10 border-red-500/20' }
    const sc = statusColors[status] || statusColors.warn
    return (
        <div className={`p-3 rounded-xl border text-center ${sc}`}>
            <Icon className="w-4 h-4 mx-auto mb-1" />
            <p className="text-[10px] uppercase font-semibold tracking-wider opacity-70">{label}</p>
            <p className="text-sm font-bold mt-0.5">{value}</p>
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

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function SessionDetailModal({ session, resident, notes, acknowledgedAt, onAddNote, onAcknowledge, onClose }) {
    const { t } = useLanguage()
    const [showNoteForm, setShowNoteForm] = useState(false)
    const [noteText, setNoteText] = useState('')
    const [justSaved, setJustSaved] = useState(false)

    const handleSaveNote = () => {
        if (!noteText.trim()) return
        onAddNote(noteText.trim())
        setNoteText('')
        setShowNoteForm(false)
        setJustSaved(true)
        setTimeout(() => setJustSaved(false), 2500)
    }

    const handleAcknowledge = () => {
        onAcknowledge()
    }

    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${session.flagged ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline'}`}>
                <div className="flex items-center gap-3">
                    <BookOpen className={`w-5 h-5 ${session.flagged ? 'text-amber-600' : 'text-brand-accent'}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Sesión', en: 'Session' })} {session.session} -- {t(session.type)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {session.date} ({session.duration})</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary">{t(session.type)}</span>
                    <span className="text-[10px] text-brand-muted">{t({ es: 'Ánimo:', en: 'Mood:' })} <strong className="text-brand-dark">{t(session.mood)}</strong></span>
                    {session.flagged && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                            <AlertTriangle className="w-3 h-3" /> {t({ es: 'Marcada para revisión', en: 'Flagged for Review' })}
                        </span>
                    )}
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Observaciones', en: 'Observations' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(session.observations)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Intervenciones aplicadas', en: 'Interventions Applied' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(session.interventions)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Respuesta del paciente', en: 'Resident Response' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(session.response)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Próximos pasos', en: 'Next Steps' })}</p>
                    <div className={`p-3 rounded-xl border ${session.flagged ? 'bg-amber-500/10 border-amber-500/20' : 'bg-blue-500/10 border-blue-500/20'}`}>
                        <p className={`text-sm leading-relaxed ${session.flagged ? 'text-amber-800' : 'text-blue-800'}`}>{t(session.nextSteps)}</p>
                    </div>
                </div>

                {/* ── CLINICAL NOTES SECTION ── */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                            {t({ es: 'Notas clínicas', en: 'Clinical Notes' })} {notes.length > 0 && <span className="text-brand-primary">({notes.length})</span>}
                        </p>
                    </div>

                    {notes.length > 0 && (
                        <div className="space-y-2 mb-3">
                            {notes.map((note, i) => (
                                <div key={i} className="p-3 rounded-xl bg-violeta/10 border border-violeta/20" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                                    <div className="flex items-start gap-2">
                                        <FileText className="w-3.5 h-3.5 text-violeta-txt mt-0.5 flex-shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-brand-dark leading-relaxed">{note.text}</p>
                                            <p className="text-[10px] text-brand-muted mt-1 flex items-center gap-1">
                                                <Clock className="w-3 h-3" /> {note.timestamp}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {notes.length === 0 && !showNoteForm && (
                        <div className="p-3 rounded-xl bg-white/40 border border-white/60 text-center mb-3">
                            <p className="text-xs text-brand-muted">{t({ es: 'Aún no se han agregado notas clínicas', en: 'No clinical notes added yet' })}</p>
                        </div>
                    )}

                    {/* Note form */}
                    {showNoteForm && (
                        <div className="p-3 rounded-xl bg-white/40 border border-white/60 space-y-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                            <textarea
                                autoFocus
                                rows={3}
                                value={noteText}
                                onChange={e => setNoteText(e.target.value)}
                                className="w-full glass-input px-3 py-2 text-sm focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                                placeholder={t({ es: 'Escribe una observación clínica, acción de seguimiento o nota de tratamiento...', en: 'Enter clinical observation, follow-up action, or treatment note...' })}
                            />
                            <div className="flex items-center gap-2 justify-end">
                                <button
                                    onClick={() => { setShowNoteForm(false); setNoteText('') }}
                                    className="px-3 py-1.5 text-xs font-medium text-brand-muted hover:text-brand-dark transition-colors rounded-xl"
                                >{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                                <button
                                    onClick={handleSaveNote}
                                    disabled={!noteText.trim()}
                                    className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors ${noteText.trim() ? 'btn-primary' : 'rounded-xl bg-black/10 text-gray-400 cursor-not-allowed'}`}
                                >
                                    <Send className="w-3 h-3" /> {t({ es: 'Guardar nota', en: 'Save Note' })}
                                </button>
                            </div>
                        </div>
                    )}

                    {justSaved && (
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <p className="text-xs font-medium text-emerald-700">{t({ es: 'Nota clínica guardada correctamente', en: 'Clinical note saved successfully' })}</p>
                        </div>
                    )}
                </div>

                {/* ── ACKNOWLEDGE BANNER ── */}
                {acknowledgedAt && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-emerald-700">{t({ es: 'Sesión revisada y confirmada', en: 'Session reviewed and acknowledged' })}</p>
                            <p className="text-[10px] text-emerald-600 mt-0.5 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {acknowledgedAt}
                                {notes.length > 0 && <span className="ml-2">-- {notes.length} {t(notes.length > 1 ? { es: 'notas clínicas adjuntas', en: 'clinical notes attached' } : { es: 'nota clínica adjunta', en: 'clinical note attached' })}</span>}
                            </p>
                        </div>
                    </div>
                )}

                {/* ── ACTION BUTTONS ── */}
                <div className="flex gap-2">
                    <button
                        onClick={handleAcknowledge}
                        disabled={!!acknowledgedAt}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ${acknowledgedAt ? 'rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 cursor-default' : 'btn-primary'}`}
                    >
                        <CheckCircle2 className="w-4 h-4" /> {acknowledgedAt ? t({ es: 'Confirmada', en: 'Acknowledged' }) : t({ es: 'Confirmar', en: 'Acknowledge' })}
                    </button>
                    <button
                        onClick={() => setShowNoteForm(true)}
                        disabled={showNoteForm}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors ${showNoteForm ? 'bg-black/[0.04] text-gray-400 border border-black/[0.06] cursor-default' : 'glass-btn text-brand-dark'}`}
                    >
                        <Plus className="w-4 h-4" /> {t({ es: 'Agregar nota clínica', en: 'Add Clinical Note' })}
                    </button>
                </div>
            </div>
        </div>
    )
}

function GdsDetailModal({ point, resident, onClose }) {
    const { t } = useLanguage()
    const band = GDS_BANDS.find(b => point.score >= b.min && point.score <= b.max)
    return (
        <div>
            <div className="px-6 py-4 border-b flex items-center justify-between" style={{ backgroundColor: band?.color + '10', borderColor: band?.color + '30' }}>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-display font-bold text-sm" style={{ backgroundColor: band?.color || '#8B3FD9' }}>
                        {point.score}
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{point.visit}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {point.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-3">
                    <p className="text-4xl font-display font-bold text-brand-dark">{point.score}<span className="text-lg text-brand-muted">/15</span></p>
                    <p className="text-xs font-semibold mt-1" style={{ color: band?.color }}>{band ? t(band.label) : t({ es: 'Desconocida', en: 'Unknown' })}</p>
                </div>
                {point.event && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-brand-primary/5 border border-brand-primary/10">
                        <Activity className="w-4 h-4 text-brand-primary flex-shrink-0" />
                        <div>
                            <p className="text-[10px] text-brand-muted uppercase tracking-wider">{t({ es: 'Evento clínico', en: 'Clinical Event' })}</p>
                            <p className="text-xs font-medium text-brand-primary">{t(point.event)}</p>
                        </div>
                    </div>
                )}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de evaluación', en: 'Assessment Notes' })}</p>
                    <div className="p-4 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(point.notes)}</p>
                    </div>
                </div>
                <div className="flex gap-3 text-[10px] text-brand-muted justify-center flex-wrap">
                    {GDS_BANDS.map(b => (
                        <span key={b.min} className={`px-2 py-0.5 rounded-full border ${point.score >= b.min && point.score <= b.max ? 'font-bold' : ''}`} style={{ backgroundColor: b.color + '10', borderColor: b.color + '30', color: b.color }}>
                            {t(b.label)}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    )
}

function ProfileField({ icon: Icon, label, value, valueColor }) {
    return (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white/40 border hairline">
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
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' },
        { key: 'title', label: { es: 'Título / Cargo', en: 'Title / Role' }, type: 'text' },
        { key: 'license', label: { es: 'Número de cédula', en: 'License Number' }, type: 'text' },
        { key: 'specialization', label: { es: 'Especialización', en: 'Specialization' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' },
        { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'office', label: { es: 'Ubicación del consultorio', en: 'Office Location' }, type: 'text' },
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
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors">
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
                                className="w-full glass-input px-3 py-2 text-sm focus:outline-none text-brand-dark"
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
                        className="w-full glass-input px-3 py-2 text-sm focus:outline-none resize-none text-brand-dark"
                    />
                </div>
            </div>
            <div className="px-6 py-4 border-t hairline flex justify-end gap-2">
                <button onClick={onClose} className="glass-btn px-4 py-2 text-sm font-medium text-brand-dark">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                <button
                    onClick={() => onSave(form)}
                    className="btn-primary flex items-center gap-2 px-5 py-2 text-sm"
                >
                    <Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}
                </button>
            </div>
        </div>
    )
}
