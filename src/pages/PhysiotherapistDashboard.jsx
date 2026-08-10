import { useState } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    BarChart, Bar, Cell, ReferenceLine
} from 'recharts'
import {
    Dumbbell, TrendingUp, AlertTriangle, CalendarDays, Target,
    ChevronDown, UserCheck, Clock, CheckCircle2, XCircle, X, ChevronRight,
    Circle, Activity, FileText, Send, Plus, Info, AlertCircle,
    ArrowUpRight, ArrowDownRight, Minus, Heart, Footprints, Hand,
    ShieldCheck, BarChart3,
    UserCircle, Briefcase, Users, GraduationCap, Mail, Phone,
    Building2, Globe, Pencil, Save
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import AssessmentPanel from '../components/AssessmentPanel'
import CapturePanel from '../components/forms/CapturePanel'
import { F01 } from '../forms/f01-fisioterapia'
import { useAlertNotifications } from '../data/notifications'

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
        mobilityScores: [
            { visit: 'Intake', tug: 18, sppb: 5, barthel: 60, date: 'Dec 18, 2025', notes: { es: 'Evaluación inicial. Marcha inestable, no usa dispositivo de apoyo. Equilibrio alterado en apoyo en tándem. Fuerza de agarre 14 kg.', en: 'Initial assessment. Gait unsteady, uses no assistive device. Balance impaired on tandem stand. Grip strength 14 kg.' } },
            { visit: 'M1', tug: 17, sppb: 5, barthel: 62, date: 'Jan 18, 2026', notes: { es: 'Mejoría leve en la velocidad de la marcha. Aún requiere supervisión en escaleras. Se inició el programa de equilibrio en sedestación.', en: 'Minor improvement in gait speed. Still requires supervision on stairs. Started seated balance program.' } },
            { visit: 'M2', tug: 16, sppb: 6, barthel: 65, date: 'Feb 18, 2026', notes: { es: 'El SPPB mejoró 1 punto (componente de levantarse de la silla). La distancia de marcha aumentó a 220 m. Los ejercicios de equilibrio muestran efecto.', en: 'SPPB improved by 1 point (chair stand component). Walking distance increased to 220m. Balance exercises showing effect.' } },
            { visit: 'M3', tug: 15, sppb: 7, barthel: 68, date: 'Mar 18, 2026', notes: { es: 'Mejoría constante. El apoyo en tándem ahora se mantiene 8 segundos (antes 3). Se inició la práctica de escaleras. Fuerza de agarre 18 kg.', en: 'Consistent improvement. Tandem stand now held for 8 seconds (was 3). Stair practice initiated. Grip strength 18 kg.' } },
            { visit: 'M4', tug: 14, sppb: 8, barthel: 72, date: 'Apr 5, 2026', notes: { es: 'Las mejores puntuaciones hasta ahora. TUG por debajo del umbral de 15 s. Programa de marcha ampliado a 20 min diarios. Muy motivada.', en: 'Best scores yet. TUG under 15s threshold. Walking program expanded to 20 min daily. Very motivated.' } },
        ],
        targets: [
            { metric: { es: 'TUG (Timed Up & Go)', en: 'TUG (Timed Up & Go)' }, current: 14, target: 12, unit: 'seconds', baseline: 18, direction: 'lower', history: [18, 17, 16, 15, 14], notes: { es: 'Mejoría constante. Reducción de 4 segundos respecto a la línea base. La meta de 12 s es alcanzable para la semana 16.', en: 'Steady improvement. 4-second reduction from baseline. Target of 12s achievable by W16.' } },
            { metric: { es: 'Puntuación SPPB', en: 'SPPB Score' }, current: 8, target: 10, unit: '/12', baseline: 5, direction: 'higher', history: [5, 5, 6, 7, 8], notes: { es: 'Los componentes de levantarse de la silla y velocidad de marcha impulsan la mejoría. El componente de equilibrio va rezagado.', en: 'Chair stand and gait speed components driving improvement. Balance component lagging.' } },
            { metric: { es: 'Índice de Barthel', en: 'Barthel Index' }, current: 72, target: 80, unit: '/100', baseline: 60, direction: 'higher', history: [60, 62, 65, 68, 72], notes: { es: 'La independencia funcional está mejorando. Las subpuntuaciones de transferencias y movilidad muestran las mayores ganancias.', en: 'Functional independence improving. Transfers and mobility subscores highest gains.' } },
            { metric: { es: 'Fuerza de agarre', en: 'Grip Strength' }, current: 18, target: 22, unit: 'kg', baseline: 14, direction: 'higher', history: [14, 15, 16, 17, 18], notes: { es: 'Ganancia constante de 1 kg al mes. Los ejercicios con banda de resistencia son efectivos.', en: 'Consistent 1 kg/month gain. Resistance band exercises effective.' } },
            { metric: { es: 'Distancia de marcha', en: 'Walking Distance' }, current: 280, target: 350, unit: 'm', baseline: 180, direction: 'higher', history: [180, 200, 220, 250, 280], notes: { es: 'La resistencia está mejorando. Adherencia al programa de marcha del 78%. La meta es alcanzable con esfuerzo sostenido.', en: 'Endurance improving. Walking program adherence 78%. Target achievable with sustained effort.' } },
            { metric: { es: 'Puntuación de equilibrio', en: 'Balance Score' }, current: 12, target: 14, unit: '/16', baseline: 8, direction: 'higher', history: [8, 9, 10, 11, 12], notes: { es: 'Mejoraron tanto el apoyo en tándem como el apoyo en una pierna. Las casi caídas han disminuido.', en: 'Tandem stand and single-leg stand both improved. Near-falls have decreased.' } },
        ],
        falls: [
            { id: 1, date: 'Mar 22, 2026', time: '22:15', location: { es: 'Baño', en: 'Bathroom' }, circumstances: { es: 'Se levantó por la noche y perdió el equilibrio en el piso mojado.', en: 'Getting up at night, lost balance on wet floor' }, injury: 'None', response: { es: 'Valorada por enfermería, se aplicó hielo en la rodilla. No se observó inflamación.', en: 'Examined by nursing, ice applied to knee. No swelling observed.' }, notified: [{ es: 'Médico de familia', en: 'Family Doctor' }, { es: 'Gerontólogo', en: 'Gerontologist' }], followUp: { es: 'Se instaló tapete antiderrapante. Se agregó luz nocturna. Se completó la revisión de la barra de apoyo del baño.', en: 'Non-slip mat installed. Night light added. Bathroom grab bar check completed.' }, riskFactors: [{ es: 'Movilidad nocturna', en: 'Nighttime mobility' }, { es: 'Piso mojado', en: 'Wet floor' }, { es: 'No usa la barra de apoyo', en: 'No grab bar use' }] },
            { id: 2, date: 'Feb 3, 2026', time: '10:40', location: { es: 'Pasillo', en: 'Hallway' }, circumstances: { es: 'Tropezó con el borde de la alfombra durante el trayecto al comedor.', en: 'Tripped on carpet edge during walk to dining room' }, injury: 'Minor bruise (left hand)', response: { es: 'Se limpió la herida. No se requirió intervención médica.', en: 'Wound cleaned. No medical intervention needed.' }, notified: [{ es: 'Médico de familia', en: 'Family Doctor' }], followUp: { es: 'Se fijó el borde de la alfombra. Se revisó la ruta de marcha con la residente.', en: 'Carpet edge secured. Walking route reviewed with resident.' }, riskFactors: [{ es: 'Riesgo ambiental', en: 'Environmental hazard' }, { es: 'Inestabilidad de la marcha', en: 'Gait instability' }] },
        ],
        exercises: [
            { id: 1, name: { es: 'Ejercicios de equilibrio en sedestación', en: 'Seated Balance Exercises' }, frequency: { es: '3x/semana', en: '3x/week' }, duration: '15 min', difficulty: 'Moderate', adherence: 85, description: { es: 'Cambios de peso, marcha en sedestación y ejercicios de alcance para mejorar la estabilidad del core y el equilibrio al sentarse.', en: 'Weight shifts, seated marching, and reaching exercises to improve core stability and sitting balance.' }, progression: { es: 'Comenzó con alcances con apoyo. Ahora realiza alcances laterales sin apoyo y marcha en sedestación con balanceo de brazos.', en: 'Started with supported reaches. Now doing unsupported lateral reaches and seated marching with arm swings.' }, weeklyAdherence: [70, 75, 80, 85, 85, 90] },
            { id: 2, name: { es: 'Tren superior con banda de resistencia', en: 'Resistance Band Upper Body' }, frequency: { es: '2x/semana', en: '2x/week' }, duration: '10 min', difficulty: 'Low', adherence: 92, description: { es: 'Ejercicios ligeros con banda de resistencia para mantener la fuerza de hombro, bíceps y agarre.', en: 'Light resistance band exercises for shoulder, bicep, and grip strength maintenance.' }, progression: { es: 'Progresó de banda amarilla (más ligera) a verde (media) en la semana 8. La fuerza de agarre está mejorando.', en: 'Progressed from yellow (lightest) to green (medium) band at W8. Grip strength improving.' }, weeklyAdherence: [80, 85, 90, 92, 95, 92] },
            { id: 3, name: { es: 'Programa de marcha', en: 'Walking Program' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '20 min', difficulty: 'Low', adherence: 78, description: { es: 'Marcha supervisada en los pasillos y el jardín de la unidad. Enfoque en la calidad de la marcha y la resistencia.', en: 'Supervised walking in facility corridors and garden. Focus on gait quality and endurance.' }, progression: { es: 'Comenzó con 10 min y progresó a 20 min en la semana 8. La distancia aumentó de 180 m a 280 m.', en: 'Started at 10 min, progressed to 20 min by W8. Distance increased from 180m to 280m.' }, weeklyAdherence: [60, 65, 72, 78, 80, 78] },
            { id: 4, name: { es: 'Práctica de escaleras', en: 'Stair Practice' }, frequency: { es: '2x/semana', en: '2x/week' }, duration: '10 min', difficulty: 'High', adherence: 60, description: { es: 'Subida de escaleras supervisada (4 escalones) con pasamanos. Enfoque en la técnica segura y la confianza.', en: 'Supervised stair climbing (4 steps) with railing. Focus on safe technique and confidence.' }, progression: { es: 'Se inició en la semana 9. Usa el pasamanos. Ya puede subir y bajar 4 escalones de forma independiente con asistencia de contacto.', en: 'Initiated at W9. Uses railing. Can now do 4 steps up and down independently with standby assist.' }, weeklyAdherence: [0, 0, 0, 0, 55, 60] },
            { id: 5, name: { es: 'Círculos de tobillo y flexión de pie', en: 'Ankle Circles & Foot Flex' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '5 min', difficulty: 'Low', adherence: 95, description: { es: 'Ejercicios sencillos de rango de movimiento de tobillo en sedestación. Ayudan a la circulación y la movilidad del tobillo.', en: 'Simple ankle ROM exercises done seated. Helps with circulation and ankle mobility.' }, progression: { es: 'Constante en todo momento. Buena adherencia. Se agregaron elevaciones de puntas en la semana 6.', en: 'Consistent throughout. Good compliance. Added toe raises at W6.' }, weeklyAdherence: [90, 92, 95, 95, 95, 95] },
        ],
        adherenceByWeek: [
            { week: 'W1-2', adherence: 65, exercises: 5, completed: 3.25 },
            { week: 'W3-4', adherence: 72, exercises: 5, completed: 3.6 },
            { week: 'W5-6', adherence: 78, exercises: 5, completed: 3.9 },
            { week: 'W7-8', adherence: 80, exercises: 5, completed: 4.0 },
            { week: 'W9-10', adherence: 82, exercises: 5, completed: 4.1 },
            { week: 'W11-12', adherence: 85, exercises: 5, completed: 4.25 },
        ],
    },
    2: {
        mobilityScores: [
            { visit: 'Intake', tug: 22, sppb: 4, barthel: 55, date: 'Jan 8, 2026', notes: { es: 'Limitaciones graves de movilidad. Usa andadera. Dolor importante al cargar peso. Artrosis en ambas rodillas y cadera derecha.', en: 'Severe mobility limitations. Uses walker. Significant pain with weight bearing. Arthritis in both knees and right hip.' } },
            { visit: 'M1', tug: 21, sppb: 4, barthel: 56, date: 'Feb 8, 2026', notes: { es: 'Cambio mínimo. Se está ajustando el manejo del dolor. Se inició hidroterapia, que tolera bien.', en: 'Minimal change. Pain management being adjusted. Started aquatherapy which he tolerates well.' } },
            { visit: 'M2', tug: 20, sppb: 5, barthel: 58, date: 'Mar 8, 2026', notes: { es: 'El SPPB mejoró 1 punto tras la hidroterapia. El TUG sigue lento por el dolor. Un incidente de casi caída provocó un retroceso por ansiedad.', en: 'SPPB improved 1 point after aquatherapy. TUG still slow due to pain. Near-fall incident caused anxiety setback.' } },
            { visit: 'M3', tug: 19, sppb: 5, barthel: 60, date: 'Apr 5, 2026', notes: { es: 'Mejoría gradual. Más seguro con la andadera. La hidroterapia es su modalidad preferida. Fuerza de agarre estable en 16 kg.', en: 'Gradual improvement. More confident with walker. Aquatherapy is his preferred modality. Grip strength stable at 16 kg.' } },
        ],
        targets: [
            { metric: { es: 'TUG (Timed Up & Go)', en: 'TUG (Timed Up & Go)' }, current: 19, target: 16, unit: 'seconds', baseline: 22, direction: 'lower', history: [22, 21, 20, 19], notes: { es: 'Lento pero constante. El dolor es el factor limitante. La hidroterapia ayuda más que los ejercicios en tierra.', en: 'Slow but steady. Pain is limiting factor. Aquatherapy helping more than land-based exercises.' } },
            { metric: { es: 'Puntuación SPPB', en: 'SPPB Score' }, current: 5, target: 8, unit: '/12', baseline: 4, direction: 'higher', history: [4, 4, 5, 5], notes: { es: 'Limitado por el dolor de la artrosis. El componente de levantarse de la silla es el más afectado.', en: 'Limited by arthritis pain. Chair stand component most affected.' } },
            { metric: { es: 'Índice de Barthel', en: 'Barthel Index' }, current: 60, target: 70, unit: '/100', baseline: 55, direction: 'higher', history: [55, 56, 58, 60], notes: { es: 'Las transferencias mejoran con la confianza en la andadera. La independencia para vestirse está mejorando.', en: 'Transfers improving with walker confidence. Dressing independence improving.' } },
            { metric: { es: 'Fuerza de agarre', en: 'Grip Strength' }, current: 16, target: 20, unit: 'kg', baseline: 15, direction: 'higher', history: [15, 15, 16, 16], notes: { es: 'Mejoría limitada. La artrosis de la mano puede ser un factor. Se considera derivación a terapia ocupacional.', en: 'Limited improvement. Hand arthritis may be factor. Occupational therapy referral considered.' } },
            { metric: { es: 'Distancia de marcha', en: 'Walking Distance' }, current: 150, target: 250, unit: 'm', baseline: 100, direction: 'higher', history: [100, 120, 135, 150], notes: { es: 'Resistencia limitada por el dolor. Usa andadera para todas las distancias. Requiere pausas de descanso.', en: 'Endurance limited by pain. Uses walker for all distances. Rest breaks needed.' } },
            { metric: { es: 'Puntuación de equilibrio', en: 'Balance Score' }, current: 7, target: 10, unit: '/16', baseline: 5, direction: 'higher', history: [5, 6, 6, 7], notes: { es: 'El miedo a caer es una barrera importante. Los ejercicios de equilibrio en hidroterapia son más efectivos.', en: 'Fear of falling is significant barrier. Aquatherapy balance exercises more effective.' } },
        ],
        falls: [
            { id: 1, date: 'Feb 28, 2026', time: '14:30', location: { es: 'Sala de terapia', en: 'Therapy Room' }, circumstances: { es: 'Casi caída durante la transferencia de la silla a la andadera. Fue sujetado por el fisioterapeuta.', en: 'Near-fall during transfer from chair to walker. Caught by physiotherapist.' }, injury: 'None (caught)', response: { es: 'Se revisó la técnica de transferencia. Precaución adicional durante las transiciones.', en: 'Transfer technique reviewed. Extra caution during transitions.' }, notified: [{ es: 'Gerontólogo', en: 'Gerontologist' }], followUp: { es: 'Se intensificó el entrenamiento de transferencias. Se revisaron y ajustaron los frenos de la andadera.', en: 'Transfer training intensified. Walker brakes checked and adjusted.' }, riskFactors: [{ es: 'Dolor por artrosis', en: 'Arthritis pain' }, { es: 'Inestabilidad en transferencias', en: 'Transfer instability' }, { es: 'Uso de andadera', en: 'Walker use' }] },
        ],
        exercises: [
            { id: 1, name: { es: 'Hidroterapia', en: 'Aquatherapy' }, frequency: { es: '3x/semana', en: '3x/week' }, duration: '30 min', difficulty: 'Low', adherence: 90, description: { es: 'Ejercicios en alberca para la movilidad articular, el equilibrio y el alivio del dolor. Terapia en agua tibia.', en: 'Pool-based exercises for joint mobility, balance, and pain relief. Warm water therapy.' }, progression: { es: 'Comenzó con marcha simple en la alberca. Se agregaron retos de equilibrio y resistencia en la semana 4.', en: 'Started with simple walking in pool. Added balance challenges and resistance at W4.' }, weeklyAdherence: [85, 88, 90, 92] },
            { id: 2, name: { es: 'Extensiones de rodilla en sedestación', en: 'Seated Knee Extensions' }, frequency: { es: '2x/semana', en: '2x/week' }, duration: '10 min', difficulty: 'Moderate', adherence: 72, description: { es: 'Ejercicios suaves de fortalecimiento de rodilla en sedestación. Enfoque en el cuádriceps con vigilancia del dolor.', en: 'Gentle knee strengthening exercises done seated. Focus on quadriceps with pain monitoring.' }, progression: { es: 'Poco peso. Progresa lentamente por el dolor de rodilla. Se agregaron tobilleras con peso en la semana 6.', en: 'Low weight. Progressing slowly due to knee pain. Added ankle weights at W6.' }, weeklyAdherence: [60, 65, 72, 75] },
            { id: 3, name: { es: 'Entrenamiento de marcha con andadera', en: 'Walker Gait Training' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '15 min', difficulty: 'Moderate', adherence: 68, description: { es: 'Marcha supervisada con andadera con enfoque en la postura, la longitud del paso y la técnica segura.', en: 'Supervised walking with walker focusing on posture, stride length, and safe technique.' }, progression: { es: 'Ganando confianza. La distancia aumentó de 100 m a 150 m. Aún requiere supervisión.', en: 'Improving confidence. Distance increased from 100m to 150m. Still needs supervision.' }, weeklyAdherence: [55, 60, 68, 70] },
            { id: 4, name: { es: 'Ejercicios suaves de mano', en: 'Gentle Hand Exercises' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '5 min', difficulty: 'Low', adherence: 82, description: { es: 'Ejercicios de mano y dedos para el manejo de la artrosis. Pelota de compresión y extensiones de dedos.', en: 'Hand and finger exercises for arthritis management. Squeeze ball and finger extensions.' }, progression: { es: 'Constante. Refiere menos rigidez matutina. El agarre mejora marginalmente.', en: 'Consistent. Reports less morning stiffness. Grip improving marginally.' }, weeklyAdherence: [75, 78, 82, 85] },
        ],
        adherenceByWeek: [
            { week: 'W1-2', adherence: 58, exercises: 4, completed: 2.32 },
            { week: 'W3-4', adherence: 65, exercises: 4, completed: 2.6 },
            { week: 'W5-6', adherence: 72, exercises: 4, completed: 2.88 },
            { week: 'W7-8', adherence: 78, exercises: 4, completed: 3.12 },
        ],
    },
    3: {
        mobilityScores: [
            { visit: 'Intake', tug: 20, sppb: 4, barthel: 52, date: 'Nov 25, 2025', notes: { es: 'Baja motivación por depresión. El dolor crónico limita la actividad. Desacondicionamiento por inactividad previa al ingreso.', en: 'Low motivation due to depression. Chronic pain limiting activity. Deconditioned from inactivity prior to admission.' } },
            { visit: 'M1', tug: 20, sppb: 4, barthel: 53, date: 'Dec 25, 2025', notes: { es: 'Sin mejoría. María se resiste al ejercicio. Muchas quejas de dolor. El estado de ánimo afecta la participación.', en: 'No improvement. Maria is resistant to exercise. Pain complaints high. Mood affecting participation.' } },
            { visit: 'M2', tug: 19, sppb: 5, barthel: 55, date: 'Jan 25, 2026', notes: { es: 'Ligera mejoría tras la motivación con musicoterapia. Aceptó un programa de marcha con apoyo 1 a 1.', en: 'Slight improvement after music therapy motivation. Agreed to walking program with 1:1 support.' } },
            { visit: 'M3', tug: 19, sppb: 5, barthel: 56, date: 'Feb 25, 2026', notes: { es: 'Meseta. Mantiene las ganancias pero no progresa. Un episodio de duelo afectó la participación en la semana 14.', en: 'Plateau. Maintaining gains but not progressing. Grief episode affecting participation in W14.' } },
            { visit: 'M4', tug: 20, sppb: 4, barthel: 54, date: 'Mar 25, 2026', notes: { es: 'RETROCESO. Abandonó el programa de ejercicio. La depresión empeoró. Aumentó el aislamiento social. Se realizó derivación psiquiátrica urgente.', en: 'REGRESSION. Withdrew from exercise program. Depression worsened. Social isolation increased. Urgent psych referral made.' } },
        ],
        targets: [
            { metric: { es: 'TUG (Timed Up & Go)', en: 'TUG (Timed Up & Go)' }, current: 20, target: 16, unit: 'seconds', baseline: 20, direction: 'lower', history: [20, 20, 19, 19, 20], notes: { es: 'Sin mejoría neta. La depresión y el dolor son las barreras principales. Regresó a la línea base en la última evaluación.', en: 'No net improvement. Depression and pain are primary barriers. Regressed to baseline at last assessment.' } },
            { metric: { es: 'Puntuación SPPB', en: 'SPPB Score' }, current: 4, target: 7, unit: '/12', baseline: 4, direction: 'higher', history: [4, 4, 5, 5, 4], notes: { es: 'Mejoró brevemente a 5 pero retrocedió. Requiere un abordaje coordinado de psicología y fisioterapia.', en: 'Briefly improved to 5 but regressed. Needs coordinated psych + physio approach.' } },
            { metric: { es: 'Índice de Barthel', en: 'Barthel Index' }, current: 54, target: 65, unit: '/100', baseline: 52, direction: 'higher', history: [52, 53, 55, 56, 54], notes: { es: 'Cambio mínimo. El retroceso en las actividades de autocuidado se correlaciona con el empeoramiento de la depresión.', en: 'Minimal change. Regression in self-care activities correlating with depression worsening.' } },
            { metric: { es: 'Fuerza de agarre', en: 'Grip Strength' }, current: 11, target: 16, unit: 'kg', baseline: 12, direction: 'higher', history: [12, 12, 12, 11, 11], notes: { es: 'En descenso. La nutrición y el nivel de actividad son factores. Se recomienda tamizaje de sarcopenia.', en: 'Declining. Nutrition and activity level both factors. Sarcopenia screening recommended.' } },
            { metric: { es: 'Distancia de marcha', en: 'Walking Distance' }, current: 100, target: 200, unit: 'm', baseline: 120, direction: 'higher', history: [120, 110, 130, 120, 100], notes: { es: 'Variable. La mejor en la semana 6 durante un periodo de motivación. Actualmente por debajo de la línea base.', en: 'Variable. Best at W6 during motivated period. Currently below baseline.' } },
            { metric: { es: 'Puntuación de equilibrio', en: 'Balance Score' }, current: 6, target: 10, unit: '/16', baseline: 6, direction: 'higher', history: [6, 6, 7, 7, 6], notes: { es: 'Sin mejoría neta. Persiste el miedo a caer. Requiere un abordaje que fortalezca más la confianza.', en: 'No net improvement. Fear of falling persists. Needs more confidence-building approach.' } },
        ],
        falls: [],
        exercises: [
            { id: 1, name: { es: 'Yoga suave en silla', en: 'Gentle Chair Yoga' }, frequency: { es: '2x/semana', en: '2x/week' }, duration: '15 min', difficulty: 'Low', adherence: 42, description: { es: 'Posturas de yoga modificadas en sedestación. Enfoque en la flexibilidad, la respiración y la relajación.', en: 'Modified yoga poses done seated. Focus on flexibility, breathing, and relaxation.' }, progression: { es: 'Participó al inicio, pero la asistencia bajó de forma importante en las semanas 14-15 por la depresión.', en: 'Participated initially but attendance dropped significantly in W14-15 due to depression.' }, weeklyAdherence: [55, 50, 48, 45, 40, 30, 35, 42] },
            { id: 2, name: { es: 'Marcha asistida', en: 'Assisted Walking' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '10 min', difficulty: 'Low', adherence: 35, description: { es: 'Marcha supervisada 1 a 1 con auxiliar de enfermería. Enfoque en distancias cortas.', en: '1:1 supervised walking with nursing assistant. Short distance focus.' }, progression: { es: 'Requiere mucho estímulo. A menudo se niega. Mejor en los días con visitas familiares.', en: 'Requires significant encouragement. Often refuses. Best on days with family visits.' }, weeklyAdherence: [40, 38, 42, 40, 35, 28, 30, 35] },
            { id: 3, name: { es: 'Estiramientos adaptados al dolor', en: 'Pain-Adapted Stretching' }, frequency: { es: '3x/semana', en: '3x/week' }, duration: '10 min', difficulty: 'Low', adherence: 50, description: { es: 'Rutina suave de estiramientos adaptada al dolor crónico. Se realiza en la habitación o en el área de terapia.', en: 'Gentle stretching routine adapted for chronic pain. Done in room or therapy area.' }, progression: { es: 'El ejercicio más aceptado. Refiere alivio del dolor después de las sesiones. Mejor cumplimiento que en otros ejercicios.', en: 'Most accepted exercise. Reports pain relief after sessions. Compliance better than other exercises.' }, weeklyAdherence: [55, 52, 55, 52, 48, 42, 45, 50] },
        ],
        adherenceByWeek: [
            { week: 'W1-2', adherence: 50, exercises: 3, completed: 1.5 },
            { week: 'W3-4', adherence: 48, exercises: 3, completed: 1.44 },
            { week: 'W5-6', adherence: 52, exercises: 3, completed: 1.56 },
            { week: 'W7-8', adherence: 50, exercises: 3, completed: 1.5 },
            { week: 'W9-10', adherence: 45, exercises: 3, completed: 1.35 },
            { week: 'W11-12', adherence: 38, exercises: 3, completed: 1.14 },
            { week: 'W13-14', adherence: 35, exercises: 3, completed: 1.05 },
            { week: 'W15', adherence: 42, exercises: 3, completed: 1.26 },
        ],
    },
    4: {
        mobilityScores: [
            { visit: 'Intake', tug: 15, sppb: 7, barthel: 68, date: 'Mar 4, 2026', notes: { es: 'Buena línea base para su edad. La obesidad afecta la resistencia y sobrecarga las articulaciones. Motivado para mejorar. No requiere dispositivo de apoyo.', en: 'Good baseline for age. Obesity impacting endurance and joint stress. Motivated for improvement. No assistive device needed.' } },
            { visit: 'M1', tug: 14, sppb: 8, barthel: 70, date: 'Apr 4, 2026', notes: { es: 'Mejoría rápida. El programa de pérdida de peso favorece las ganancias de movilidad. Muy comprometido con el programa de ejercicio. Fuerza de agarre 22 kg.', en: 'Rapid improvement. Weight loss program supporting mobility gains. Very engaged in exercise program. Grip strength 22 kg.' } },
        ],
        targets: [
            { metric: { es: 'TUG (Timed Up & Go)', en: 'TUG (Timed Up & Go)' }, current: 14, target: 11, unit: 'seconds', baseline: 15, direction: 'lower', history: [15, 14], notes: { es: 'Buen comienzo. La pérdida de peso acelerará la mejoría. Ya está por debajo del umbral de riesgo de caídas.', en: 'Good start. Weight loss will accelerate improvement. Already below fall-risk threshold.' } },
            { metric: { es: 'Puntuación SPPB', en: 'SPPB Score' }, current: 8, target: 11, unit: '/12', baseline: 7, direction: 'higher', history: [7, 8], notes: { es: 'Línea base sólida. Mejoraron tanto el levantarse de la silla como la velocidad de marcha. Buen componente de equilibrio.', en: 'Strong baseline. Chair stand and gait speed both improved. Balance component good.' } },
            { metric: { es: 'Índice de Barthel', en: 'Barthel Index' }, current: 70, target: 85, unit: '/100', baseline: 68, direction: 'higher', history: [68, 70], notes: { es: 'Funcionalmente independiente en la mayoría de las actividades de la vida diaria. La resistencia y las escaleras son las principales limitaciones.', en: 'Functionally independent in most ADLs. Endurance and stairs are main limitations.' } },
            { metric: { es: 'Fuerza de agarre', en: 'Grip Strength' }, current: 22, target: 26, unit: 'kg', baseline: 20, direction: 'higher', history: [20, 22], notes: { es: 'Buen agarre. El entrenamiento de resistencia muestra resultados rápidamente.', en: 'Strong grip. Resistance training showing results quickly.' } },
            { metric: { es: 'Distancia de marcha', en: 'Walking Distance' }, current: 350, target: 500, unit: 'm', baseline: 280, direction: 'higher', history: [280, 350], notes: { es: 'Excelente mejoría. Ganancia de 70 m en el primer mes. La resistencia aumenta con rapidez junto con la pérdida de peso.', en: 'Excellent improvement. 70m gain in first month. Endurance building rapidly with weight loss.' } },
            { metric: { es: 'Puntuación de equilibrio', en: 'Balance Score' }, current: 11, target: 14, unit: '/16', baseline: 10, direction: 'higher', history: [10, 11], notes: { es: 'Buen equilibrio para su edad. El apoyo en una pierna está mejorando.', en: 'Good balance for age. Single-leg stand improving.' } },
        ],
        falls: [],
        exercises: [
            { id: 1, name: { es: 'Programa de marcha cardiovascular', en: 'Cardio Walking Program' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '30 min', difficulty: 'Moderate', adherence: 92, description: { es: 'Programa de marcha enérgica con aumento gradual del ritmo y la distancia. Circuito por el jardín y los pasillos.', en: 'Brisk walking program with gradually increasing pace and distance. Garden and corridor circuit.' }, progression: { es: 'Comenzó con 20 min, ahora 30 min. La distancia pasó de 280 m a 350 m. El ritmo va en aumento.', en: 'Started at 20 min, now 30 min. Distance from 280m to 350m. Pace increasing.' }, weeklyAdherence: [88, 92] },
            { id: 2, name: { es: 'Circuito de resistencia', en: 'Resistance Circuit' }, frequency: { es: '3x/semana', en: '3x/week' }, duration: '20 min', difficulty: 'Moderate', adherence: 88, description: { es: 'Entrenamiento de resistencia de cuerpo completo con bandas y pesas ligeras. Enfoque en movimientos funcionales.', en: 'Full body resistance training with bands and light weights. Focus on functional movements.' }, progression: { es: 'Progresó a bandas de resistencia media. Se agregaron sentadillas con peso en la semana 3.', en: 'Progressed to medium resistance bands. Added weighted squats at W3.' }, weeklyAdherence: [82, 88] },
            { id: 3, name: { es: 'Equilibrio y agilidad', en: 'Balance & Agility' }, frequency: { es: '2x/semana', en: '2x/week' }, duration: '15 min', difficulty: 'Moderate', adherence: 85, description: { es: 'Ejercicios de equilibrio dinámico que incluyen marcha en tándem, apoyo en una pierna y sorteo de obstáculos.', en: 'Dynamic balance exercises including tandem walking, single-leg stands, and obstacle navigation.' }, progression: { es: 'Buena participación. Mejoró la marcha en tándem. Se agregan retos más dinámicos.', en: 'Good engagement. Tandem walk improved. Adding more dynamic challenges.' }, weeklyAdherence: [80, 85] },
            { id: 4, name: { es: 'Flexibilidad y estiramientos', en: 'Flexibility & Stretching' }, frequency: { es: 'Diario', en: 'Daily' }, duration: '10 min', difficulty: 'Low', adherence: 95, description: { es: 'Rutina de estiramientos posterior al ejercicio con enfoque en la flexibilidad del tren inferior y la espalda.', en: 'Post-exercise stretching routine focusing on lower body and back flexibility.' }, progression: { es: 'Constante. El rango de movimiento está mejorando. Refiere menos rigidez de espalda.', en: 'Consistent. Range of motion improving. Reports less back stiffness.' }, weeklyAdherence: [92, 95] },
        ],
        adherenceByWeek: [
            { week: 'W1-2', adherence: 85, exercises: 4, completed: 3.4 },
            { week: 'W3', adherence: 90, exercises: 4, completed: 3.6 },
        ],
    },
}

/* ================================================================
   PHYSIO ALERTS
   ================================================================ */

const PHYSIO_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Retroceso', en: 'Regression' }, message: { es: 'María Silva: el SPPB retrocedió a 4 -- se perdieron todas las ganancias. La depresión afecta la movilidad.', en: 'Maria Silva: SPPB regressed to 4 -- all gains lost. Depression affecting mobility.' }, time: { es: 'hace 2d', en: '2d ago' }, resident: 'María Silva' },
    { id: 2, severity: 'critical', area: { es: 'Adherencia', en: 'Adherence' }, message: { es: 'María Silva: la adherencia al ejercicio cayó a 35% -- se requiere intervención', en: 'Maria Silva: Exercise adherence dropped to 35% -- intervention needed' }, time: { es: 'hace 3d', en: '3d ago' }, resident: 'María Silva' },
    { id: 3, severity: 'warning', area: { es: 'Caídas', en: 'Falls' }, message: { es: 'Elena Rodriguez: incidente de caída el 22 de marzo -- baño, sin lesión. Entorno modificado.', en: 'Elena Rodriguez: Fall incident Mar 22 -- bathroom, no injury. Environment modified.' }, time: { es: 'hace 2sem', en: '2w ago' }, resident: 'Elena Rodriguez' },
    { id: 4, severity: 'warning', area: { es: 'Progreso', en: 'Progress' }, message: { es: 'Carlos Mendez: el TUG sigue por encima del umbral de 18 s -- el dolor limita el progreso', en: 'Carlos Mendez: TUG still above 18s threshold -- pain limiting progress' }, time: { es: 'hace 3d', en: '3d ago' }, resident: 'Carlos Mendez' },
    { id: 5, severity: 'info', area: { es: 'Logro', en: 'Milestone' }, message: { es: 'Elena Rodriguez: el TUG bajó de 15 s -- se alcanzó un logro importante', en: 'Elena Rodriguez: TUG dropped below 15s -- significant milestone achieved' }, time: { es: 'hace 3d', en: '3d ago' }, resident: 'Elena Rodriguez' },
    { id: 6, severity: 'info', area: { es: 'Progreso', en: 'Progress' }, message: { es: 'Roberto Diaz: la distancia de marcha aumentó 70 m en el primer mes -- excelente progreso', en: 'Roberto Diaz: Walking distance increased 70m in first month -- excellent progress' }, time: { es: 'hace 4d', en: '4d ago' }, resident: 'Roberto Díaz' },
]

/* ================================================================
   STYLE CONFIGS
   ================================================================ */

const DIFFICULTY_STYLE = {
    Low: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20',
    Moderate: 'bg-amber-500/10 text-amber-700 border border-amber-500/20',
    High: 'bg-red-500/10 text-red-700 border border-red-500/20',
}

// Display labels for difficulty keys (resolved with the reactive hook `t`)
const DIFFICULTY_LABELS = {
    Low: { es: 'Bajo', en: 'Low' },
    Moderate: { es: 'Moderado', en: 'Moderate' },
    High: { es: 'Alto', en: 'High' },
}

// Display labels for injury (the raw `injury` value stays as a logic key)
const INJURY_LABELS = {
    'None': { es: 'Ninguna', en: 'None' },
    'None (caught)': { es: 'Ninguna (contenida)', en: 'None (caught)' },
    'Minor bruise (left hand)': { es: 'Hematoma leve (mano izquierda)', en: 'Minor bruise (left hand)' },
}

// Display labels for the `visit` key (the raw value stays as a data/logic key).
// M1-M4 are language-neutral codes; only 'Intake' needs translating.
const VISIT_LABELS = {
    Intake: { es: 'Ingreso', en: 'Intake' },
}

/* ================================================================
   PROFILE
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-physiotherapist-profile'
const DEFAULT_PROFILE = {
    name: 'Dr. Patricia Reeves',
    title: 'Lead Physiotherapist',
    license: 'PT-5821-REH',
    specialization: 'Geriatric Rehabilitation, Mobility & Falls Prevention',
    email: 'p.reeves@amatistalife.com',
    phone: '+34 611 345 678',
    office: 'Building B, Rehab Unit 1',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'DPT, Geriatric Physical Therapy (Universidad de Valencia)',
    certifications: 'Board Certified Geriatric Physiotherapist, Falls Prevention Specialist',
    bio: 'Over 12 years of experience in geriatric rehabilitation. Specializing in mobility restoration, balance training, and individualized exercise programs for older adults.',
    shiftStart: '08:00',
    shiftEnd: '16:00',
    yearsExperience: 12,
    residentsManaged: 4,
}
function loadProfile() {
    try { const d = localStorage.getItem(PROFILE_STORAGE_KEY); return d ? { ...DEFAULT_PROFILE, ...JSON.parse(d) } : DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
}
function saveProfile(p) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)) }

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

export default function PhysiotherapistDashboard() {
  const { t } = useLanguage()
    const [activeSection, setActiveSection] = useState('scores')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS_LIST[0])
    const [selectedAssessment, setSelectedAssessment] = useState(null)
    const [selectedTarget, setSelectedTarget] = useState(null)
    const [selectedFall, setSelectedFall] = useState(null)
    const [selectedExercise, setSelectedExercise] = useState(null)

    /* Profile */
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    /* Clinical notes -- persisted in localStorage */
    const [clinicalNotes, setClinicalNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('physio_clinical_notes') || '{}') } catch { return {} }
    })
    const [acknowledgedItems, setAcknowledgedItems] = useState(() => {
        try { return JSON.parse(localStorage.getItem('physio_ack_items') || '{}') } catch { return {} }
    })

    const persistNotes = (next) => { setClinicalNotes(next); localStorage.setItem('physio_clinical_notes', JSON.stringify(next)) }
    const persistAck = (next) => { setAcknowledgedItems(next); localStorage.setItem('physio_ack_items', JSON.stringify(next)) }

    const handleAddNote = (key, text) => {
        const existing = clinicalNotes[key] || []
        const next = { ...clinicalNotes, [key]: [...existing, { text, timestamp: new Date().toLocaleString() }] }
        persistNotes(next)
    }
    const handleAcknowledge = (key) => {
        const next = { ...acknowledgedItems, [key]: new Date().toLocaleString() }
        persistAck(next)
    }

    const data = RESIDENT_DATA[selectedResident.id]
    const overallAdherence = data.adherenceByWeek.length > 0 ? data.adherenceByWeek[data.adherenceByWeek.length - 1].adherence : 0
    const totalFalls = data.falls.length
    const fallsPerMonth = data.mobilityScores.length > 1 ? (totalFalls / ((data.mobilityScores.length - 1) || 1)).toFixed(1) : '0.0'

    // Resolve alert text to strings before passing to DashboardShell (it renders these raw)
    const translatedAlerts = PHYSIO_ALERTS.map(a => ({ ...a, area: t(a.area), message: t(a.message), time: t(a.time) }))
    const useLive = flags.api.alerts && !flags.demoMode
    const alertNotifs = useAlertNotifications(useLive)

    return (
        <DashboardShell
            roleId="physiotherapist"
            roleTag={t({ es: 'Fisioterapeuta -- Visita mensual', en: 'Physiotherapist -- Monthly Visit' })}
            title={t({ es: 'Panel de Progreso Funcional y Movilidad', en: 'Functional Progress & Mobility Panel' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={useLive ? alertNotifs : translatedAlerts}
        >
            {/* Date Bar + Profile Button */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button onClick={() => setActiveSection('profile')} className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-full">
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* Resident Selector */}
            <div className="glass-card p-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-brand-accent" />
                        <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Paciente:', en: 'Patient:' })}</span>
                    </div>
                    <div className="relative">
                        <select
                            value={selectedResident.id}
                            onChange={e => setSelectedResident(RESIDENTS_LIST.find(r => r.id === Number(e.target.value)))}
                            className="appearance-none glass-input px-4 py-2 pr-8 text-sm font-medium text-brand-dark focus:outline-none"
                        >
                            {RESIDENTS_LIST.map(r => (
                                <option key={r.id} value={r.id}>{r.name} ({t({ es: 'Hab.', en: 'Rm' })} {r.room})</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                        <span>{t({ es: 'Edad:', en: 'Age:' })} <strong className="text-brand-dark">{selectedResident.age}</strong></span>
                        <span>{t({ es: 'Semana:', en: 'Week:' })} <strong className="text-brand-dark">{selectedResident.week}/16</strong></span>
                        <span>{t({ es: 'Caídas:', en: 'Falls:' })} <strong className={totalFalls > 0 ? 'text-amber-600' : 'text-emerald-600'}>{totalFalls}</strong></span>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${overallAdherence >= 70 ? 'bg-emerald-500/10 border-emerald-500/20' : overallAdherence >= 50 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                            <Activity className={`w-3.5 h-3.5 ${overallAdherence >= 70 ? 'text-emerald-600' : overallAdherence >= 50 ? 'text-amber-600' : 'text-red-600'}`} />
                            <span className={`text-[10px] font-bold uppercase ${overallAdherence >= 70 ? 'text-emerald-700' : overallAdherence >= 50 ? 'text-amber-700' : 'text-red-700'}`}>{overallAdherence}% {t({ es: 'Adherencia', en: 'Adherence' })}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION: REGISTRAR DATOS (Módulo 3 · F-01) ── */}
            {/* The panel picks its own roster from the API: Bloque 1 preloads
                that resident's real falls, Barthel and medication. */}
            {activeSection === 'captura' && <CapturePanel form={F01} />}

            {/* ── SECTION: MOBILITY SCORES ── */}
            {activeSection === 'scores' && (
                <div className="space-y-6">
                    {useLive && (
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                            <AssessmentPanel show="barthel" />
                            <AssessmentPanel show="tug" />
                        </div>
                    )}
                    <SectionCard title={t({ es: 'Línea de Tiempo de Puntuaciones de Movilidad', en: 'Mobility Score Timeline' })} icon={TrendingUp} subtitle={selectedResident.name + ' -- ' + data.mobilityScores.length + ' ' + t({ es: 'evaluaciones', en: 'assessments' })}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.mobilityScores} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="visit" tickFormatter={(v) => t(VISIT_LABELS[v] || { es: v, en: v })} tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} labelFormatter={(label, payload) => {
                                        const item = payload?.[0]?.payload
                                        const visitLabel = t(VISIT_LABELS[label] || { es: label, en: label })
                                        return item?.date ? visitLabel + ' | ' + item.date : visitLabel
                                    }} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Line type="monotone" dataKey="tug" stroke="#5B8DE5" strokeWidth={2} name="TUG (s)" dot={{ r: 4, cursor: 'pointer' }} />
                                    <Line type="monotone" dataKey="sppb" stroke="#8B3FD9" strokeWidth={2} name="SPPB (/12)" dot={{ r: 4, cursor: 'pointer' }} />
                                    <Line type="monotone" dataKey="barthel" stroke="#2FD4C6" strokeWidth={2} name="Barthel (/100)" dot={{ r: 4, cursor: 'pointer' }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex gap-3 mt-3 flex-wrap text-[10px] text-brand-muted">
                            <span className="px-2 py-0.5 bg-azul/10 text-azul-txt border border-azul/20 rounded-full">{t({ es: 'TUG: menor es mejor (<15s = riesgo bajo)', en: 'TUG: lower is better (<15s = low risk)' })}</span>
                            <span className="px-2 py-0.5 bg-violeta/10 text-violeta-txt border border-violeta/20 rounded-full">{t({ es: 'SPPB: meta 10+ (/12)', en: 'SPPB: target 10+ (/12)' })}</span>
                            <span className="px-2 py-0.5 bg-turquesa/15 text-turquesa-txt border border-turquesa/25 rounded-full">{t({ es: 'Barthel: mayor = más independiente', en: 'Barthel: higher = more independent' })}</span>
                        </div>
                    </SectionCard>

                    {/* Assessment detail cards */}
                    <SectionCard title={t({ es: 'Historial de Evaluaciones', en: 'Assessment History' })} icon={FileText} subtitle={t({ es: 'Toca cualquier evaluación para ver los detalles', en: 'Click any assessment to view details' })}>
                        <div className="space-y-2">
                            {data.mobilityScores.map((a, i) => {
                                const prevTug = i > 0 ? data.mobilityScores[i - 1].tug : a.tug
                                const tugChange = a.tug - prevTug
                                return (
                                    <div
                                        key={i}
                                        onClick={() => setSelectedAssessment(a)}
                                        className="flex items-center gap-3 p-3 glass-panel glass-hover cursor-pointer group"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-xs flex-shrink-0">
                                            {t(VISIT_LABELS[a.visit] || { es: a.visit, en: a.visit })}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-brand-dark">{a.date}</span>
                                                <span className="text-[10px] text-brand-muted">TUG: {a.tug}s | SPPB: {a.sppb} | Barthel: {a.barthel}</span>
                                            </div>
                                            <p className="text-xs text-brand-muted line-clamp-1 mt-0.5">{t(a.notes)}</p>
                                        </div>
                                        {i > 0 && (
                                            <div className="flex items-center gap-1 flex-shrink-0">
                                                {tugChange < 0 ? <ArrowDownRight className="w-3.5 h-3.5 text-emerald-500" /> : tugChange > 0 ? <ArrowUpRight className="w-3.5 h-3.5 text-red-500" /> : <Minus className="w-3.5 h-3.5 text-gray-400" />}
                                                <span className={`text-[10px] font-semibold ${tugChange < 0 ? 'text-emerald-600' : tugChange > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                                                    {tugChange < 0 ? tugChange : tugChange > 0 ? '+' + tugChange : '0'}s
                                                </span>
                                            </div>
                                        )}
                                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ── SECTION: IMPROVEMENT TARGETS ── */}
            {activeSection === 'targets' && (
                <SectionCard title={t({ es: 'Panel de Indicadores de Mejora', en: 'Improvement Indicator Panel' })} icon={Target} subtitle={selectedResident.name + ' -- ' + t({ es: '6 métricas monitoreadas', en: '6 metrics tracked' })}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {data.targets.map((tg, i) => {
                            const progress = tg.direction === 'lower'
                                ? ((tg.baseline - tg.current) / (tg.baseline - tg.target)) * 100
                                : ((tg.current - tg.baseline) / (tg.target - tg.baseline)) * 100
                            const pct = Math.min(Math.max(progress, 0), 100)
                            const regressed = tg.direction === 'lower' ? tg.current >= tg.baseline : tg.current <= tg.baseline
                            const onTrack = pct >= 70

                            return (
                                <div
                                    key={i}
                                    onClick={() => setSelectedTarget(tg)}
                                    className={`p-4 cursor-pointer glass-hover ${regressed ? 'rounded-2xl border border-red-500/20 bg-red-500/10' : 'glass-panel'}`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-semibold text-brand-dark">{t(tg.metric)}</span>
                                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${regressed ? 'bg-red-500/10 text-red-700 border border-red-500/20' : onTrack ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-700 border border-amber-500/20'}`}>
                                            {regressed ? t({ es: 'Retroceso', en: 'Regressed' }) : onTrack ? t({ es: 'En camino', en: 'On Track' }) : t({ es: 'Rezagado', en: 'Behind' })}
                                        </span>
                                    </div>
                                    <div className="flex items-baseline gap-1 mb-2">
                                        <span className="font-display text-xl font-bold text-brand-dark">{tg.current}</span>
                                        <span className="text-xs text-brand-muted">{tg.unit}</span>
                                        <span className="text-[10px] text-brand-muted ml-auto">{t({ es: 'Meta', en: 'Target' })}: {tg.target}{tg.unit}</span>
                                    </div>
                                    <div className="w-full bg-black/[0.06] rounded-full h-2">
                                        <div
                                            className={`h-2 rounded-full transition-all ${regressed ? 'bg-red-500' : onTrack ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                            style={{ width: pct + '%' }}
                                        />
                                    </div>
                                    <div className="flex justify-between mt-1 text-[10px] text-brand-muted">
                                        <span>{t({ es: 'Línea base', en: 'Baseline' })}: {tg.baseline}</span>
                                        <span>{Math.round(pct)}% {t({ es: 'de la meta', en: 'to goal' })}</span>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: FALLS LOG ── */}
            {activeSection === 'falls' && (
                <SectionCard title={t({ es: 'Registro de Incidentes de Caídas', en: 'Falls Incident Log' })} icon={AlertTriangle} subtitle={selectedResident.name + ' -- ' + totalFalls + ' ' + t({ es: totalFalls !== 1 ? 'incidentes registrados' : 'incidente registrado', en: totalFalls !== 1 ? 'incidents recorded' : 'incident recorded' })}>
                    {data.falls.length === 0 ? (
                        <div className="text-center py-8">
                            <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                            <p className="text-sm font-medium text-brand-dark">{t({ es: 'Sin caídas registradas', en: 'No falls recorded' })}</p>
                            <p className="text-xs text-brand-muted mt-1">{t({ es: 'Este residente no ha tenido incidentes de caídas durante este ciclo de atención', en: 'This resident has had no fall incidents during this care cycle' })}</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {data.falls.map(fall => (
                                <div
                                    key={fall.id}
                                    onClick={() => setSelectedFall(fall)}
                                    className={`p-4 cursor-pointer glass-hover ${fall.injury !== 'None' && !fall.injury.includes('caught') ? 'rounded-2xl border border-amber-500/20 bg-amber-500/10' : 'glass-panel'}`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <AlertTriangle className={`w-4 h-4 ${fall.injury !== 'None' && !fall.injury.includes('caught') ? 'text-amber-500' : 'text-gray-400'}`} />
                                            <span className="text-sm font-semibold text-brand-dark">{fall.date}</span>
                                            <span className="text-[11px] text-brand-muted">{t({ es: 'a las', en: 'at' })} {fall.time}</span>
                                        </div>
                                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${fall.injury === 'None' || fall.injury.includes('caught') ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-700 border border-amber-500/20'}`}>
                                            {fall.injury === 'None' || fall.injury.includes('caught') ? t({ es: 'Sin lesión', en: 'No Injury' }) : t(INJURY_LABELS[fall.injury] || { es: fall.injury, en: fall.injury })}
                                        </span>
                                    </div>
                                    <p className="text-xs text-brand-muted"><strong>{t({ es: 'Ubicación', en: 'Location' })}:</strong> {t(fall.location)} -- {t(fall.circumstances)}</p>
                                    <div className="flex items-center justify-between mt-2">
                                        <div className="flex items-center gap-1 text-[10px] text-brand-muted">
                                            <span>{t({ es: 'Notificado a:', en: 'Notified:' })}</span>
                                            {fall.notified.map((n, j) => (
                                                <span key={j} className="px-1.5 py-0.5 bg-blue-500/10 text-blue-600 border border-blue-500/20 rounded-full">{t(n)}</span>
                                            ))}
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-300" />
                                    </div>
                                </div>
                            ))}
                            <div className="p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10 text-center">
                                <p className="text-xs text-brand-primary font-medium">
                                    {t({ es: 'Caídas totales (ciclo)', en: 'Total Falls (cycle)' })}: {totalFalls} | {t({ es: 'Caídas/mes', en: 'Falls/Month' })}: {fallsPerMonth}
                                </p>
                            </div>
                        </div>
                    )}
                </SectionCard>
            )}

            {/* ── SECTION: EXERCISE ROUTINE ── */}
            {activeSection === 'routine' && (
                <SectionCard title={t({ es: 'Gestor de Rutina Terapéutica', en: 'Therapeutic Routine Manager' })} icon={Dumbbell} subtitle={selectedResident.name + ' -- ' + data.exercises.length + ' ' + t({ es: 'ejercicios prescritos', en: 'exercises prescribed' })}>
                    <div className="space-y-3">
                        {data.exercises.map(ex => (
                            <div
                                key={ex.id}
                                onClick={() => setSelectedExercise(ex)}
                                className="p-4 glass-panel glass-hover cursor-pointer"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm font-semibold text-brand-dark">{t(ex.name)}</span>
                                            <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${DIFFICULTY_STYLE[ex.difficulty]}`}>{t(DIFFICULTY_LABELS[ex.difficulty])}</span>
                                        </div>
                                        <div className="flex items-center gap-3 mt-1 text-[11px] text-brand-muted">
                                            <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {t(ex.frequency)}</span>
                                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {ex.duration}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end flex-shrink-0">
                                        <span className={`font-display text-lg font-bold ${ex.adherence >= 80 ? 'text-emerald-600' : ex.adherence >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                                            {ex.adherence}%
                                        </span>
                                        <span className="text-[10px] text-brand-muted">{t({ es: 'adherencia', en: 'adherence' })}</span>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                </div>
                                <div className="mt-2">
                                    <div className="w-full bg-black/[0.06] rounded-full h-1.5">
                                        <div
                                            className={`h-1.5 rounded-full transition-all ${ex.adherence >= 80 ? 'bg-emerald-500' : ex.adherence >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                                            style={{ width: ex.adherence + '%' }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: ADHERENCE ── */}
            {activeSection === 'adherence' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Adherencia a la Rutina Terapéutica', en: 'Therapeutic Routine Adherence' })} icon={BarChart3} subtitle={selectedResident.name + ' -- ' + t({ es: 'adherencia a lo largo del tiempo', en: 'adherence over time' })}>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.adherenceByWeek} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v + '%', t({ es: 'Adherencia', en: 'Adherence' })]} />
                                    <ReferenceLine y={70} stroke="#d97706" strokeDasharray="4 4" label={{ value: t({ es: 'Meta mínima 70%', en: 'Min Target 70%' }), fontSize: 10, fill: '#d97706', position: 'right' }} />
                                    <Bar dataKey="adherence" radius={[6, 6, 0, 0]} name={t({ es: 'Adherencia %', en: 'Adherence %' })}>
                                        {data.adherenceByWeek.map((entry, i) => (
                                            <Cell key={i} fill={entry.adherence >= 70 ? '#059669' : entry.adherence >= 50 ? '#d97706' : '#dc2626'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="text-[11px] text-brand-muted mt-2">{t({ es: 'La adherencia se mide por la confirmación de enfermería de los ejercicios asignados entre visitas.', en: 'Adherence measured by nursing confirmation of assigned exercises between visits.' })}</p>
                    </SectionCard>

                    {/* Per-exercise adherence breakdown */}
                    <SectionCard title={t({ es: 'Adherencia por Ejercicio', en: 'Per-Exercise Adherence' })} icon={Dumbbell} subtitle={t({ es: 'Adherencia actual por ejercicio', en: 'Current adherence by exercise' })}>
                        <div className="space-y-3">
                            {data.exercises.map(ex => (
                                <div key={ex.id} className="p-3 glass-panel">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-brand-dark">{t(ex.name)}</span>
                                            <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${DIFFICULTY_STYLE[ex.difficulty]}`}>{t(DIFFICULTY_LABELS[ex.difficulty])}</span>
                                        </div>
                                        <span className={`text-sm font-bold ${ex.adherence >= 80 ? 'text-emerald-600' : ex.adherence >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                                            {ex.adherence}%
                                        </span>
                                    </div>
                                    <div className="w-full bg-black/[0.06] rounded-full h-2">
                                        <div
                                            className={`h-2 rounded-full transition-all ${ex.adherence >= 80 ? 'bg-emerald-500' : ex.adherence >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                                            style={{ width: ex.adherence + '%' }}
                                        />
                                    </div>
                                    <div className="flex justify-between mt-1 text-[10px] text-brand-muted">
                                        <span>{t(ex.frequency)} -- {ex.duration}</span>
                                        <span>{ex.adherence >= 80 ? t({ es: 'Buen cumplimiento', en: 'Good compliance' }) : ex.adherence >= 60 ? t({ es: 'Requiere estímulo', en: 'Needs encouragement' }) : t({ es: 'Bajo cumplimiento -- requiere revisión', en: 'Low compliance -- review needed' })}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* ── MODALS ── */}
            {selectedAssessment && (
                <Modal onClose={() => setSelectedAssessment(null)}>
                    <AssessmentDetailModal
                        assessment={selectedAssessment}
                        resident={selectedResident.name}
                        residentId={selectedResident.id}
                        notes={clinicalNotes['assess:' + selectedResident.id + ':' + selectedAssessment.visit] || []}
                        acknowledgedAt={acknowledgedItems['assess:' + selectedResident.id + ':' + selectedAssessment.visit] || null}
                        onAddNote={(text) => handleAddNote('assess:' + selectedResident.id + ':' + selectedAssessment.visit, text)}
                        onAcknowledge={() => handleAcknowledge('assess:' + selectedResident.id + ':' + selectedAssessment.visit)}
                        onClose={() => setSelectedAssessment(null)}
                    />
                </Modal>
            )}
            {selectedTarget && (
                <Modal onClose={() => setSelectedTarget(null)}>
                    <TargetDetailModal
                        target={selectedTarget}
                        resident={selectedResident.name}
                        mobilityScores={data.mobilityScores}
                        onClose={() => setSelectedTarget(null)}
                    />
                </Modal>
            )}
            {selectedFall && (
                <Modal onClose={() => setSelectedFall(null)}>
                    <FallDetailModal
                        fall={selectedFall}
                        resident={selectedResident.name}
                        residentId={selectedResident.id}
                        notes={clinicalNotes['fall:' + selectedResident.id + ':' + selectedFall.id] || []}
                        acknowledgedAt={acknowledgedItems['fall:' + selectedResident.id + ':' + selectedFall.id] || null}
                        onAddNote={(text) => handleAddNote('fall:' + selectedResident.id + ':' + selectedFall.id, text)}
                        onAcknowledge={() => handleAcknowledge('fall:' + selectedResident.id + ':' + selectedFall.id)}
                        onClose={() => setSelectedFall(null)}
                    />
                </Modal>
            )}
            {selectedExercise && (
                <Modal onClose={() => setSelectedExercise(null)}>
                    <ExerciseDetailModal
                        exercise={selectedExercise}
                        resident={selectedResident.name}
                        onClose={() => setSelectedExercise(null)}
                    />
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
                                    <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar Perfil', en: 'Edit Profile' })}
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
                                <FileText className="w-3.5 h-3.5 text-violeta mt-0.5 flex-shrink-0" />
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
                    <p className="text-xs text-brand-muted">{t({ es: 'Aún no se han agregado notas clínicas', en: 'No clinical notes added yet' })}</p>
                </div>
            )}
            {showForm && (
                <div className="p-3 rounded-xl bg-white/40 border border-white/60 space-y-2 mb-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                    <textarea
                        autoFocus rows={3} value={text} onChange={e => setText(e.target.value)}
                        className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                        placeholder={t({ es: 'Escribe una observación clínica, acción de seguimiento o nota de tratamiento...', en: 'Enter clinical observation, follow-up action, or treatment note...' })}
                    />
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => { setShowForm(false); setText('') }} className="px-3 py-1.5 text-xs font-medium text-brand-muted hover:text-brand-dark transition-colors rounded-xl">{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                        <button onClick={handleSave} disabled={!text.trim()} className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors ${text.trim() ? 'btn-primary' : 'rounded-xl bg-black/[0.06] text-gray-400 cursor-not-allowed'}`}>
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
            <button onClick={() => setShowForm(true)} disabled={showForm} className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${showForm ? 'rounded-xl border bg-black/[0.04] text-gray-400 border-black/[0.06] cursor-default' : 'glass-btn text-brand-dark'}`}>
                <Plus className="w-3.5 h-3.5" /> {t({ es: 'Agregar nota clínica', en: 'Add Clinical Note' })}
            </button>
        </div>
    )
}

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function AssessmentDetailModal({ assessment, resident, notes, acknowledgedAt, onAddNote, onAcknowledge, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-xs">{t(VISIT_LABELS[assessment.visit] || { es: assessment.visit, en: assessment.visit })}</div>
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Evaluación de movilidad', en: 'Mobility Assessment' })} -- {t(VISIT_LABELS[assessment.visit] || { es: assessment.visit, en: assessment.visit })}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {assessment.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                    <MetricBox label="TUG" value={assessment.tug + 's'} color={assessment.tug <= 15 ? 'emerald' : 'amber'} />
                    <MetricBox label="SPPB" value={assessment.sppb + '/12'} color={assessment.sppb >= 8 ? 'emerald' : 'amber'} />
                    <MetricBox label="Barthel" value={assessment.barthel + '/100'} color={assessment.barthel >= 70 ? 'emerald' : 'amber'} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de la evaluación', en: 'Assessment Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(assessment.notes)}</p>
                    </div>
                </div>

                <NoteSection notes={notes} onAddNote={onAddNote} />

                {acknowledgedAt && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-emerald-700">{t({ es: 'Evaluación revisada y confirmada', en: 'Assessment reviewed and acknowledged' })}</p>
                            <p className="text-[10px] text-emerald-600 mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" /> {acknowledgedAt}{notes.length > 0 && <span className="ml-2">-- {notes.length} {t({ es: notes.length > 1 ? 'notas clínicas adjuntas' : 'nota clínica adjunta', en: notes.length > 1 ? 'clinical notes attached' : 'clinical note attached' })}</span>}</p>
                        </div>
                    </div>
                )}

                <button onClick={onAcknowledge} disabled={!!acknowledgedAt} className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ${acknowledgedAt ? 'rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 cursor-default' : 'btn-primary'}`}>
                    <CheckCircle2 className="w-4 h-4" /> {acknowledgedAt ? t({ es: 'Confirmada', en: 'Acknowledged' }) : t({ es: 'Confirmar evaluación', en: 'Acknowledge Assessment' })}
                </button>
            </div>
        </div>
    )
}

function TargetDetailModal({ target, resident, onClose }) {
    const { t } = useLanguage()
    const progress = target.direction === 'lower'
        ? ((target.baseline - target.current) / (target.baseline - target.target)) * 100
        : ((target.current - target.baseline) / (target.target - target.baseline)) * 100
    const pct = Math.min(Math.max(progress, 0), 100)
    const regressed = target.direction === 'lower' ? target.current >= target.baseline : target.current <= target.baseline

    const chartData = target.history.map((val, i) => ({
        visit: i === 0 ? 'Intake' : 'M' + i,
        value: val,
    }))

    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Target className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(target.metric)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {t({ es: 'seguimiento de la meta', en: 'target tracking' })}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-2">
                    <p className="font-display text-4xl font-bold text-brand-dark">{target.current}<span className="text-lg text-brand-muted">{target.unit}</span></p>
                    <p className={`text-xs font-semibold mt-1 ${regressed ? 'text-red-600' : pct >= 70 ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {regressed ? t({ es: 'Retroceso a la línea base', en: 'Regressed to baseline' }) : pct >= 70 ? t({ es: 'En camino', en: 'On Track' }) : t({ es: 'Rezagado respecto a la meta', en: 'Behind target' })} -- {Math.round(pct)}% {t({ es: 'de progreso', en: 'progress' })}
                    </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <MetricBox label={t({ es: 'Línea base', en: 'Baseline' })} value={target.baseline + (target.unit.startsWith('/') ? '' : ' ' + target.unit)} color="gray" />
                    <MetricBox label={t({ es: 'Actual', en: 'Current' })} value={target.current + (target.unit.startsWith('/') ? '' : ' ' + target.unit)} color={regressed ? 'red' : 'brand'} />
                    <MetricBox label={t({ es: 'Meta', en: 'Target' })} value={target.target + (target.unit.startsWith('/') ? '' : ' ' + target.unit)} color="emerald" />
                </div>
                <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                            <XAxis dataKey="visit" tickFormatter={(v) => t(VISIT_LABELS[v] || { es: v, en: v })} tick={{ fontSize: 10 }} stroke="#9ca3af" />
                            <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" />
                            <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v, t(target.metric)]} />
                            <ReferenceLine y={target.target} stroke="#059669" strokeDasharray="4 4" label={{ value: t({ es: 'Meta', en: 'Target' }), fontSize: 10, fill: '#059669' }} />
                            <Line type="monotone" dataKey="value" stroke="#8B3FD9" strokeWidth={2} dot={{ r: 5, fill: '#8B3FD9' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas clínicas', en: 'Clinical Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(target.notes)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function FallDetailModal({ fall, resident, notes, acknowledgedAt, onAddNote, onAcknowledge, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className={`px-6 py-4 border-b flex items-center justify-between ${fall.injury !== 'None' && !fall.injury.includes('caught') ? 'bg-amber-500/10 border-amber-500/20' : 'hairline'}`}>
                <div className="flex items-center gap-3">
                    <AlertTriangle className={`w-5 h-5 ${fall.injury !== 'None' && !fall.injury.includes('caught') ? 'text-amber-600' : 'text-gray-500'}`} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Incidente de caída', en: 'Fall Incident' })} -- {fall.date}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {fall.time} -- {t(fall.location)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={Clock} label={t({ es: 'Hora', en: 'Time' })} value={fall.time} />
                    <InfoRow icon={Footprints} label={t({ es: 'Ubicación', en: 'Location' })} value={t(fall.location)} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Circunstancias', en: 'Circumstances' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(fall.circumstances)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Lesión', en: 'Injury' })}</p>
                    <div className={`p-3 rounded-xl border ${fall.injury === 'None' || fall.injury.includes('caught') ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'}`}>
                        <p className={`text-sm font-medium ${fall.injury === 'None' || fall.injury.includes('caught') ? 'text-emerald-700' : 'text-amber-700'}`}>{t(INJURY_LABELS[fall.injury] || { es: fall.injury, en: fall.injury })}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Respuesta', en: 'Response' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(fall.response)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Acciones de seguimiento', en: 'Follow-Up Actions' })}</p>
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <p className="text-sm text-blue-800 leading-relaxed">{t(fall.followUp)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Factores de riesgo identificados', en: 'Risk Factors Identified' })}</p>
                    <div className="flex flex-wrap gap-1.5">
                        {fall.riskFactors.map((rf, i) => (
                            <span key={i} className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-700">{t(rf)}</span>
                        ))}
                    </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    <span className="text-[10px] text-brand-muted mr-1">{t({ es: 'Notificado a:', en: 'Notified:' })}</span>
                    {fall.notified.map((n, j) => (
                        <span key={j} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">{t(n)}</span>
                    ))}
                </div>

                <NoteSection notes={notes} onAddNote={onAddNote} />

                {acknowledgedAt && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-emerald-700">{t({ es: 'Incidente revisado y confirmado', en: 'Incident reviewed and acknowledged' })}</p>
                            <p className="text-[10px] text-emerald-600 mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" /> {acknowledgedAt}{notes.length > 0 && <span className="ml-2">-- {notes.length} {t({ es: notes.length > 1 ? 'notas clínicas adjuntas' : 'nota clínica adjunta', en: notes.length > 1 ? 'clinical notes attached' : 'clinical note attached' })}</span>}</p>
                        </div>
                    </div>
                )}

                <button onClick={onAcknowledge} disabled={!!acknowledgedAt} className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ${acknowledgedAt ? 'rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 cursor-default' : 'btn-primary'}`}>
                    <CheckCircle2 className="w-4 h-4" /> {acknowledgedAt ? t({ es: 'Confirmado', en: 'Acknowledged' }) : t({ es: 'Confirmar incidente', en: 'Acknowledge Incident' })}
                </button>
            </div>
        </div>
    )
}

function ExerciseDetailModal({ exercise, resident, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Dumbbell className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(exercise.name)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident} -- {t(exercise.frequency)}, {exercise.duration}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${DIFFICULTY_STYLE[exercise.difficulty]}`}>{t(DIFFICULTY_LABELS[exercise.difficulty])}</span>
                    <span className="text-[10px] text-brand-muted flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {t(exercise.frequency)}</span>
                    <span className="text-[10px] text-brand-muted flex items-center gap-1"><Clock className="w-3 h-3" /> {exercise.duration}</span>
                </div>

                <div className="text-center py-2">
                    <p className={`font-display text-4xl font-bold ${exercise.adherence >= 80 ? 'text-emerald-600' : exercise.adherence >= 60 ? 'text-amber-600' : 'text-red-600'}`}>{exercise.adherence}%</p>
                    <p className="text-xs text-brand-muted mt-1">{t({ es: 'Adherencia actual', en: 'Current Adherence' })}</p>
                </div>

                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Descripción', en: 'Description' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(exercise.description)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas de progresión', en: 'Progression Notes' })}</p>
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <p className="text-sm text-blue-800 leading-relaxed">{t(exercise.progression)}</p>
                    </div>
                </div>

                {exercise.weeklyAdherence && exercise.weeklyAdherence.length > 1 && (
                    <div>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Tendencia de adherencia', en: 'Adherence Trend' })}</p>
                        <div className="h-36">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={exercise.weeklyAdherence.map((v, i) => ({ period: 'P' + (i + 1), adherence: v }))} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="period" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 11, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(v) => [v + '%', t({ es: 'Adherencia', en: 'Adherence' })]} />
                                    <Bar dataKey="adherence" radius={[4, 4, 0, 0]}>
                                        {exercise.weeklyAdherence.map((v, i) => (
                                            <Cell key={i} fill={v >= 80 ? '#059669' : v >= 60 ? '#d97706' : '#dc2626'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

function MetricBox({ label, value, color }) {
    const colors = {
        emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700',
        amber: 'bg-amber-500/10 border-amber-500/20 text-amber-700',
        red: 'bg-red-500/10 border-red-500/20 text-red-700',
        gray: 'bg-white/40 border-white/60 text-gray-700',
        brand: 'bg-brand-primary/10 border-brand-primary/20 text-brand-primary',
    }
    return (
        <div className={`p-3 rounded-xl border text-center ${colors[color] || colors.gray}`}>
            <p className="text-[10px] uppercase font-semibold tracking-wider opacity-70">{label}</p>
            <p className="font-display text-lg font-bold mt-0.5">{value}</p>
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
    const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }))
    const fields = [
        { key: 'name', label: t({ es: 'Nombre completo', en: 'Full Name' }), type: 'text' }, { key: 'title', label: t({ es: 'Cargo / Rol', en: 'Title / Role' }), type: 'text' },
        { key: 'license', label: t({ es: 'Número de licencia', en: 'License Number' }), type: 'text' }, { key: 'specialization', label: t({ es: 'Especialización', en: 'Specialization' }), type: 'text' },
        { key: 'email', label: t({ es: 'Correo', en: 'Email' }), type: 'email' }, { key: 'phone', label: t({ es: 'Teléfono', en: 'Phone' }), type: 'tel' },
        { key: 'office', label: t({ es: 'Ubicación de oficina', en: 'Office Location' }), type: 'text' }, { key: 'institution', label: t({ es: 'Institución', en: 'Institution' }), type: 'text' },
        { key: 'education', label: t({ es: 'Formación', en: 'Education' }), type: 'text' }, { key: 'certifications', label: t({ es: 'Certificaciones', en: 'Certifications' }), type: 'text' },
        { key: 'shiftStart', label: t({ es: 'Inicio de turno', en: 'Shift Start' }), type: 'time' }, { key: 'shiftEnd', label: t({ es: 'Fin de turno', en: 'Shift End' }), type: 'time' },
    ]
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div><h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar perfil', en: 'Edit Profile' })}</h3><p className="text-[11px] text-brand-muted">{t({ es: 'Actualiza tu información personal y profesional', en: 'Update your personal and professional information' })}</p></div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {fields.map(f => (
                        <div key={f.key}>
                            <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{f.label}</label>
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
                <button onClick={() => onSave(form)} className="btn-primary flex items-center gap-2 px-5 py-2 text-sm font-semibold transition-colors"><Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}</button>
            </div>
        </div>
    )
}
