import { useState } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    AreaChart, Area
} from 'recharts'
import {
    HeartPulse, Pill, AlertTriangle, Microscope, ClipboardList, BarChart3,
    ChevronDown, Clock, UserCheck, TrendingUp, TrendingDown, Minus,
    CheckCircle2, X, ChevronRight, Activity, Calendar, Info,
    AlertCircle, FileText, Send, Plus, Eye, Thermometer, Droplets, Wind,
    CalendarDays, UserCircle, Pencil, GraduationCap, Briefcase, Building2, Globe, Phone, Mail, Save, Users2, Bell
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import ResidentDataPanel from '../components/ResidentDataPanel'
import { useAlertNotifications } from '../data/notifications'
import CapturePanel from '../components/forms/CapturePanel'
import { F04 } from '../forms/f04-medico-familiar'

/* ================================================================
   PER-RESIDENT DATA
   ================================================================ */

const RESIDENTS_LIST = [
    { id: 1, name: 'Elena Rodriguez', room: '101', age: 78, week: 12, conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Diabetes T2', en: 'Type 2 Diabetes' }], doctor: 'Dr. Gomez' },
    { id: 2, name: 'Carlos Mendez', room: '102', age: 82, week: 8, conditions: [{ es: 'Osteoartritis', en: 'Osteoarthritis' }, { es: 'Deterioro cognitivo leve', en: 'Mild cognitive impairment' }], doctor: 'Dr. Gomez' },
    { id: 3, name: 'María Silva', room: '103', age: 85, week: 15, conditions: [{ es: 'Depresión', en: 'Depression' }, { es: 'Dolor crónico', en: 'Chronic pain' }], doctor: 'Dr. Torres' },
    { id: 4, name: 'Roberto Díaz', room: '106', age: 77, week: 3, conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Obesidad', en: 'Obesity' }], doctor: 'Dr. Gomez' },
]

const RESIDENT_DATA = {
    1: {
        vitals: [
            { week: 'W1', systolic: 148, diastolic: 92, glucose: 145, spo2: 94, temp: 36.6 },
            { week: 'W2', systolic: 145, diastolic: 90, glucose: 140, spo2: 95, temp: 36.5 },
            { week: 'W4', systolic: 140, diastolic: 88, glucose: 135, spo2: 95, temp: 36.7 },
            { week: 'W6', systolic: 138, diastolic: 86, glucose: 130, spo2: 96, temp: 36.5 },
            { week: 'W8', systolic: 135, diastolic: 84, glucose: 125, spo2: 96, temp: 36.6 },
            { week: 'W10', systolic: 132, diastolic: 82, glucose: 120, spo2: 97, temp: 36.4 },
            { week: 'W12', systolic: 130, diastolic: 80, glucose: 118, spo2: 97, temp: 36.5 },
        ],
        latestVitals: { systolic: 130, diastolic: 80, glucose: 118, spo2: 97, temp: 36.5, hr: 72, weight: 64.2 },
        medications: [
            { id: 1, date: 'Mar 30, 2026', drug: 'Amlodipine', dose: '10mg', change: { es: 'Dosis mantenida en 10mg', en: 'Dose maintained at 10mg' }, doctor: 'Dr. Gomez', reason: { es: 'PA en objetivo', en: 'BP at target' }, type: 'maintain', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Edema leve de tobillo, en monitoreo', en: 'Mild ankle edema noted, monitoring' }, notes: { es: 'PA constantemente por debajo de 135/85 durante 4 semanas. Continuar dosis actual. Próxima revisión en S14.', en: 'BP consistently below 135/85 for 4 weeks. Continue current dose. Next review at W14.' } },
            { id: 2, date: 'Mar 15, 2026', drug: 'Ciprofloxacin', dose: '500mg', change: { es: 'Iniciado 500mg 2x/día (3 días)', en: 'Started 500mg 2x/day (3 days)' }, doctor: 'Dr. Gomez', reason: { es: 'IVU confirmada', en: 'UTI confirmed' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Ninguno reportado', en: 'None reported' }, notes: { es: 'Análisis de orina positivo para E. coli. Se prescribió esquema de 3 días. Síntomas resueltos para el 18 de marzo. Análisis de orina de control normal.', en: 'Urinalysis positive for E. coli. 3-day course prescribed. Symptoms resolved by Mar 18. Follow-up urinalysis clear.' } },
            { id: 3, date: 'Feb 20, 2026', drug: 'Metformin', dose: '750mg', change: { es: 'Aumentado a 750mg 2x/día', en: 'Increased to 750mg 2x/day' }, doctor: 'Dr. Gomez', reason: { es: 'Glucosa por encima del objetivo', en: 'Glucose above target' }, type: 'increase', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Molestia GI leve los primeros 3 días, resuelta', en: 'Mild GI upset first 3 days, resolved' }, notes: { es: 'Glucosa en ayuno promedio de 138 mg/dL durante 2 semanas. HbA1c 7.2%. Aumentada de 500mg a 750mg. Glucosa objetivo <130.', en: 'Fasting glucose 138 mg/dL avg over 2 weeks. HbA1c 7.2%. Increased from 500mg to 750mg. Target glucose <130.' } },
            { id: 4, date: 'Jan 10, 2026', drug: 'Amlodipine', dose: '10mg', change: { es: 'Aumentado de 5mg a 10mg', en: 'Increased 5mg to 10mg' }, doctor: 'Dr. Gomez', reason: { es: 'PA constantemente >140/90', en: 'BP consistently >140/90' }, type: 'increase', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Ninguno al inicio con la nueva dosis', en: 'None at new dose initially' }, notes: { es: 'PA promedio de 148/92 en las semanas 2-4. Aumentada a 10mg. Se espera respuesta en 2 semanas.', en: 'BP average 148/92 over weeks 2-4. Increased to 10mg. Response expected within 2 weeks.' } },
            { id: 5, date: 'Dec 15, 2025', drug: { es: 'Régimen inicial', en: 'Initial regimen' }, dose: { es: 'Varios', en: 'Various' }, change: 'Amlodipine 5mg, Metformin 500mg, Omeprazole 20mg', doctor: 'Dr. Gomez', reason: { es: 'Basal de ingreso', en: 'Admission baseline' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'N/D', en: 'N/A' }, notes: { es: 'Esquema basal establecido al ingreso. Todos los medicamentos bien tolerados.', en: 'Baseline regimen established at intake. All medications tolerated well.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 22, 2026', time: '22:15', type: { es: 'Caída', en: 'Fall' }, severity: 'minor', location: { es: 'Baño', en: 'Bathroom' }, reporter: { es: 'Enf. Garcia', en: 'Nurse Garcia' }, response: { es: 'Valorada, sin lesión. Se aplicó hielo en la cadera derecha. Paciente alerta y orientada.', en: 'Examined, no injury. Ice applied to right hip. Patient alert and oriented.' }, status: 'resolved', followUp: { es: 'El médico la valoró a la mañana siguiente. Sin fractura a la palpación. Radiografía no indicada. Se notificó a fisioterapia para reevaluación de prevención de caídas. Revisión de barras de apoyo completada.', en: 'Doctor examined next morning. No fracture on palpation. X-ray not indicated. Physiotherapist notified for fall prevention reassessment. Grab bar check completed.' }, nursingInstructions: { es: 'Vigilar síntomas tardíos 48h. Rondas nocturnas cada 2h durante 3 noches.', en: 'Monitor for delayed symptoms 48h. Night checks every 2h for 3 nights.' } },
            { id: 2, date: 'Mar 15, 2026', time: '08:30', type: { es: 'Reacción adversa', en: 'Adverse reaction' }, severity: 'moderate', location: { es: 'Habitación 101', en: 'Room 101' }, reporter: { es: 'Enf. Martinez', en: 'Nurse Martinez' }, response: { es: 'Náusea después de Ciprofloxacin. Se administró antiemético (Ondansetron 4mg). Revisado por el médico.', en: 'Nausea after Ciprofloxacin. Antiemetic (Ondansetron 4mg) given. Doctor reviewed.' }, status: 'resolved', followUp: { es: 'La náusea cedió en 2 horas. Se continuó Ciprofloxacin con alimentos. Sin nuevos episodios. Esquema antibiótico completado con éxito.', en: 'Nausea subsided within 2 hours. Ciprofloxacin continued with food. No further episodes. Antibiotic course completed successfully.' }, nursingInstructions: { es: 'Administrar Ciprofloxacin con las comidas. Vigilar más síntomas GI.', en: 'Administer Ciprofloxacin with meals. Monitor for further GI symptoms.' } },
            { id: 3, date: 'Feb 28, 2026', time: '14:00', type: { es: 'Pico de presión arterial', en: 'Blood pressure spike' }, severity: 'moderate', location: { es: 'Sala común', en: 'Common room' }, reporter: { es: 'Enf. Lopez', en: 'Nurse Lopez' }, response: { es: 'PA 165/98. La paciente descansó 30 min. Recontrol en 142/88. Documentado.', en: 'BP 165/98. Patient rested 30 min. Rechecked at 142/88. Documented.' }, status: 'resolved', followUp: { es: 'Pico transitorio probablemente relacionado con actividad física. No se requiere cambio de medicación. PA estable en lecturas posteriores. Continuar con el esquema de monitoreo.', en: 'Transient spike likely related to physical activity. No medication change needed. BP stable in subsequent readings. Continue monitoring schedule.' }, nursingInstructions: { es: 'Medir PA antes y después de la actividad física durante 1 semana. Reportar si la sistólica es >160.', en: 'Check BP before and after physical activities for 1 week. Report if >160 systolic.' } },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Psicólogo', en: 'Psychologist' }, update: { es: 'GDS mejoró de 12 a 8. Participación social en aumento. Continuar el enfoque actual.', en: 'GDS improved from 12 to 8. Increasing social participation. Continue current approach.' }, date: 'Mar 15, 2026', implications: { es: 'La menor ansiedad podría permitir disminuir los ansiolíticos PRN.', en: 'Reduced anxiety may allow tapering of PRN anxiolytics.' }, status: 'current', fullReport: { es: 'El puntaje GDS de Elena ha mejorado de forma constante de 12 al ingreso a 8 en la S12. Participa activamente en musicoterapia grupal y ha formado amistad con 3 residentes. El dominio social del WHOQOL-BREF mejoró de 45 a 62. La calidad del sueño mejoró, pero persiste insomnio ocasional. Se recomienda mantener el apoyo psicológico actual. Evaluar la necesidad de medicación para dormir en la próxima revisión.', en: 'Elena GDS score has steadily improved from 12 at intake to 8 at W12. She actively participates in group music therapy and has formed friendships with 3 residents. WHOQOL-BREF social domain improved from 45 to 62. Sleep quality improved but occasional insomnia persists. Recommend maintaining current psychological support. Evaluate need for sleep medication at next review.' } },
            { id: 2, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, update: { es: 'TUG mejoró de 18s a 14s. Los ejercicios de equilibrio muestran resultados. El riesgo de caídas disminuye.', en: 'TUG improved from 18s to 14s. Balance exercises showing results. Fall risk decreasing.' }, date: 'Mar 28, 2026', implications: { es: 'La mejora en movilidad respalda reducir la sedación en la elección de medicamentos.', en: 'Mobility improvement supports reduced sedation in medication choices.' }, status: 'current', fullReport: { es: 'TUG disminuyó de 18s a 14s. SPPB 8/12 (antes 6). Postura en tándem: 8s (antes 3s). Elena participa de forma constante en sesiones 3x/semana. El equilibrio y la fuerza muestran una mejora medible. El riesgo de caídas se mantiene moderado, pero a la baja. Reevaluación posterior a la caída completada el 23 de marzo -- sin nuevas preocupaciones. Continuar el programa de ejercicio actual con aumento gradual de intensidad.', en: 'TUG decreased from 18s to 14s. SPPB 8/12 (up from 6). Tandem stance: 8s (up from 3s). Elena participates consistently in sessions 3x/week. Balance and strength showing measurable improvement. Fall risk remains moderate but trending down. Post-fall reassessment completed on Mar 23 -- no new concerns. Continue current exercise program with gradual intensity increase.' } },
            { id: 3, specialist: { es: 'Nutriólogo', en: 'Nutritionist' }, update: { es: 'Adherencia alimentaria 88%. Peso estable. Las modificaciones dietéticas para la glucosa funcionan bien.', en: 'Meal adherence 88%. Stable weight. Dietary modifications for glucose working well.' }, date: 'Mar 25, 2026', implications: { es: 'El control dietético de la glucosa podría permitir estabilizar la dosis de Metformin.', en: 'Dietary glucose control may allow Metformin dose stabilization.' }, status: 'current', fullReport: { es: 'Peso 64.2kg (estable). IMC 24.1. Adherencia alimentaria 88% (antes 75%). El apego al desayuno mejoró de forma significativa. Ingesta de proteína 1.2g/kg/día (adecuada). Continúa la suplementación con vitamina D. Glucosa en sangre bien controlada con dieta + Metformin. Sin alergias alimentarias. Se recomienda mantener el plan de comidas actual con ajustes menores para dar variedad.', en: 'Weight 64.2kg (stable). BMI 24.1. Meal adherence 88% (up from 75%). Breakfast compliance improved significantly. Protein intake 1.2g/kg/day (adequate). Vitamin D supplementation continues. Blood glucose well-controlled with diet + Metformin. No food allergies. Recommend maintaining current meal plan with minor adjustments for variety.' } },
        ],
        kpis: [
            { label: { es: 'Tasa de Control de PA', en: 'BP Control Rate' }, value: 82, target: 90, unit: '%', trend: 'up', detail: { es: 'PA por debajo de 140/90 en el 82% de las lecturas este mes. Mejoró desde 60% al ingreso. El aumento de dosis de Amlodipine en enero fue efectivo. Objetivo: <140/90 de forma constante.', en: 'BP below 140/90 in 82% of readings this month. Improved from 60% at intake. Amlodipine dose increase in January was effective. Target: consistent <140/90.' }, history: [{ week: 'W1', value: 20 }, { week: 'W2', value: 35 }, { week: 'W4', value: 48 }, { week: 'W6', value: 55 }, { week: 'W8', value: 65 }, { week: 'W10', value: 74 }, { week: 'W12', value: 82 }] },
            { label: { es: 'Glucosa en Rango', en: 'Glucose in Range' }, value: 75, target: 85, unit: '%', trend: 'up', detail: { es: 'Glucosa en ayuno 80-130 mg/dL en el 75% de las lecturas. Mejoró desde 55% al ingreso. Contribuyen el aumento de dosis de Metformin y los cambios dietéticos. HbA1c a la baja de 7.4% a 6.8%.', en: 'Fasting glucose 80-130 mg/dL in 75% of readings. Improved from 55% at intake. Metformin dose increase and dietary changes contributing. HbA1c trending down from 7.4% to 6.8%.' }, history: [{ week: 'W1', value: 30 }, { week: 'W2', value: 38 }, { week: 'W4', value: 45 }, { week: 'W6', value: 52 }, { week: 'W8', value: 60 }, { week: 'W10', value: 68 }, { week: 'W12', value: 75 }] },
            { label: { es: 'Adherencia Terapéutica', en: 'Therapeutic Adherence' }, value: 94, target: 95, unit: '%', trend: 'stable', detail: { es: 'La paciente toma sus medicamentos de forma constante. Olvido ocasional de la dosis nocturna de Metformin. Sistema de recordatorios de enfermería activo. La adherencia se ha mantenido estable en 93-95% durante 6 semanas.', en: 'Patient takes medications consistently. Occasional missed evening Metformin dose. Nursing reminder system in place. Adherence has been stable at 93-95% for 6 weeks.' }, history: [{ week: 'W1', value: 85 }, { week: 'W2', value: 88 }, { week: 'W4', value: 90 }, { week: 'W6', value: 92 }, { week: 'W8', value: 93 }, { week: 'W10', value: 94 }, { week: 'W12', value: 94 }] },
            { label: { es: 'Escalación Hospitalaria', en: 'Hospital Escalation' }, value: 0, target: 0, unit: 'cases', trend: 'stable', detail: { es: 'No se requirieron traslados hospitalarios durante el ciclo de cuidado. Todos los eventos clínicos se manejaron en el sitio. La IVU se trató con éxito con antibióticos orales. La caída se manejó con observación.', en: 'No hospital transfers required during the care cycle. All clinical events managed on-site. UTI treated successfully with oral antibiotics. Fall managed with observation.' }, history: [{ week: 'W1', value: 0 }, { week: 'W4', value: 0 }, { week: 'W8', value: 0 }, { week: 'W12', value: 0 }] },
        ],
        reviews: [],
    },
    2: {
        vitals: [
            { week: 'W1', systolic: 128, diastolic: 78, glucose: 105, spo2: 96, temp: 36.4 },
            { week: 'W2', systolic: 130, diastolic: 80, glucose: 108, spo2: 96, temp: 36.5 },
            { week: 'W4', systolic: 126, diastolic: 76, glucose: 102, spo2: 97, temp: 36.6 },
            { week: 'W6', systolic: 128, diastolic: 78, glucose: 100, spo2: 96, temp: 36.5 },
            { week: 'W8', systolic: 125, diastolic: 75, glucose: 98, spo2: 97, temp: 36.4 },
        ],
        latestVitals: { systolic: 125, diastolic: 75, glucose: 98, spo2: 97, temp: 36.4, hr: 68, weight: 78.5 },
        medications: [
            { id: 1, date: 'Mar 20, 2026', drug: 'Ibuprofen', dose: '400mg', change: { es: 'Uso PRN revisado -- promedio de 1.5 veces/día', en: 'PRN use reviewed -- averaging 1.5x/day' }, doctor: 'Dr. Gomez', reason: { es: 'Revisión del manejo del dolor', en: 'Pain management review' }, type: 'review', interactions: { es: 'Vigilar con Omeprazole', en: 'Monitor with Omeprazole' }, sideEffects: { es: 'Ninguno reportado con protección gástrica', en: 'None reported with gastric protection' }, notes: { es: 'Uso de AINE dentro de límites aceptables. Protección GI con Omeprazole adecuada. Vigilar función renal cada trimestre.', en: 'NSAID use within acceptable limits. GI protection with Omeprazole adequate. Monitor renal function quarterly.' } },
            { id: 2, date: 'Jan 5, 2026', drug: 'Donepezil', dose: '5mg', change: { es: 'Iniciado por deterioro cognitivo leve', en: 'Started for mild cognitive impairment' }, doctor: 'Dr. Gomez', reason: { es: 'MMSE 24/30 al ingreso', en: 'MMSE 24/30 at intake' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Náusea leve la primera semana, resuelta', en: 'Mild nausea first week, resolved' }, notes: { es: 'Iniciado al ingreso. MMSE estable en 24/30 tras 8 semanas. Continuar y reevaluar en la S12.', en: 'Started at intake. MMSE stable at 24/30 after 8 weeks. Continue and reassess at W12.' } },
            { id: 3, date: 'Jan 5, 2026', drug: 'Omeprazole', dose: '20mg', change: { es: 'Iniciado para protección gástrica', en: 'Started for gastric protection' }, doctor: 'Dr. Gomez', reason: { es: 'Uso de AINE', en: 'NSAID use' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Ninguno', en: 'None' }, notes: { es: 'Requerido por el uso regular de Ibuprofen. Sin molestias GI.', en: 'Required due to regular Ibuprofen use. No GI complaints.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 10, 2026', time: '10:30', type: { es: 'Casi caída', en: 'Near-fall' }, severity: 'minor', location: { es: 'Pasillo', en: 'Hallway' }, reporter: { es: 'Enf. Martinez', en: 'Nurse Martinez' }, response: { es: 'El paciente tropezó pero se sostuvo del pasamanos. Sin lesión. Se reforzó el uso del andador.', en: 'Patient stumbled but caught by handrail. No injury. Walking aid reinforced.' }, status: 'resolved', followUp: { es: 'Fisioterapia reevaluó el patrón de marcha. Se reforzó el uso del andador. Se reacomodaron los muebles de la habitación para despejar el paso.', en: 'Physiotherapist reassessed gait pattern. Walking aid use reinforced. Room furniture repositioned for clearer path.' }, nursingInstructions: { es: 'Asegurar que el andador esté siempre al alcance. Acompañar durante la primera caminata por el pasillo cada mañana.', en: 'Ensure walking aid is always within reach. Accompany during first hallway walk each morning.' } },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, update: { es: 'TUG 16s (sin mejora desde la línea base). El dolor de rodilla limita el progreso. Rutina adaptada.', en: 'TUG 16s (no improvement from baseline). Knee pain limiting progress. Adapted routine.' }, date: 'Mar 28, 2026', implications: { es: 'El manejo del dolor es prerrequisito para ganar movilidad. Considerar el horario de los analgésicos.', en: 'Pain management is a prerequisite for mobility gains. Consider analgesic timing.' }, status: 'current', fullReport: { es: 'Carlos tiene osteoartritis bilateral de rodilla que limita los ejercicios estándar. TUG estable en 16s. SPPB 6/12. Rutina adaptada: fortalecimiento sentado, hidroterapia 2x/semana. El dolor parece ser la barrera principal. Se recomienda programar los analgésicos 30-60 min antes de las sesiones de fisioterapia.', en: 'Carlos has bilateral knee osteoarthritis limiting standard exercises. TUG stable at 16s. SPPB 6/12. Adapted routine: seated strengthening, aquatherapy 2x/week. Pain appears to be the primary barrier. Recommend timing analgesics 30-60 min before physio sessions.' } },
            { id: 2, specialist: { es: 'Psicólogo', en: 'Psychologist' }, update: { es: 'GDS 8. Estado de ánimo estable. Se nota frustración por la movilidad.', en: 'GDS 8. Stable mood. Frustration about mobility noted.' }, date: 'Mar 22, 2026', implications: { es: 'Monitorear depresión secundaria al declive funcional. La frustración por la movilidad puede empeorar el ánimo.', en: 'Monitor for depression secondary to functional decline. Mobility frustration may worsen mood.' }, status: 'current', fullReport: { es: 'GDS estable en 8. Carlos expresa frustración por su movilidad limitada y la dependencia del andador. Se discutieron estrategias de afrontamiento. Sin ideación suicida. Se recomienda continuar con sesiones quincenales.', en: 'GDS stable at 8. Carlos expresses frustration about limited mobility and dependence on walking aid. Coping strategies discussed. No suicidal ideation. Recommend continued bi-weekly sessions.' } },
            { id: 3, specialist: { es: 'Nutriólogo', en: 'Nutritionist' }, update: { es: 'IMC 25.2. Adherencia 85%. Se introdujo dieta antiinflamatoria.', en: 'BMI 25.2. Adherence 85%. Anti-inflammatory diet introduced.' }, date: 'Mar 26, 2026', implications: { es: 'La dieta antiinflamatoria puede apoyar el manejo de la artritis junto con la medicación.', en: 'Anti-inflammatory diet may support arthritis management alongside medication.' }, status: 'current', fullReport: { es: 'Peso estable en 78.5kg. Se introdujeron modificaciones dietéticas antiinflamatorias. Se recomendó suplementación con Omega-3, pero aún no se inicia (en espera de aprobación médica). Adherencia en 85%.', en: 'Weight stable at 78.5kg. Anti-inflammatory dietary modifications introduced. Omega-3 supplementation recommended but not yet started (awaiting doctor approval). Adherence at 85%.' } },
        ],
        kpis: [
            { label: { es: 'Tasa de Control de PA', en: 'BP Control Rate' }, value: 95, target: 90, unit: '%', trend: 'stable', detail: { es: 'PA constantemente dentro del rango normal. No se requiere medicación antihipertensiva. Continúa el monitoreo.', en: 'BP consistently within normal range. No antihypertensive medication needed. Monitoring continues.' }, history: [{ week: 'W1', value: 90 }, { week: 'W2', value: 92 }, { week: 'W4', value: 94 }, { week: 'W6', value: 95 }, { week: 'W8', value: 95 }] },
            { label: { es: 'Glucosa en Rango', en: 'Glucose in Range' }, value: 92, target: 85, unit: '%', trend: 'stable', detail: { es: 'Glucosa bien controlada sin medicación para diabetes. Manejo dietético adecuado.', en: 'Glucose well controlled without diabetic medication. Diet management adequate.' }, history: [{ week: 'W1', value: 88 }, { week: 'W2', value: 89 }, { week: 'W4', value: 90 }, { week: 'W6', value: 91 }, { week: 'W8', value: 92 }] },
            { label: { es: 'Adherencia Terapéutica', en: 'Therapeutic Adherence' }, value: 88, target: 95, unit: '%', trend: 'down', detail: { es: 'La adherencia bajó porque Carlos ocasionalmente omite la dosis nocturna de Donepezil. Se ajustó el sistema de recordatorios de enfermería.', en: 'Adherence dropped due to Carlos occasionally skipping Donepezil evening dose. Nursing reminder system adjusted.' }, history: [{ week: 'W1', value: 95 }, { week: 'W2', value: 94 }, { week: 'W4', value: 92 }, { week: 'W6', value: 90 }, { week: 'W8', value: 88 }] },
            { label: { es: 'Escalación Hospitalaria', en: 'Hospital Escalation' }, value: 0, target: 0, unit: 'cases', trend: 'stable', detail: { es: 'Sin traslados hospitalarios. Todos los asuntos se manejaron en el sitio.', en: 'No hospital transfers. All issues managed on-site.' }, history: [{ week: 'W1', value: 0 }, { week: 'W4', value: 0 }, { week: 'W8', value: 0 }] },
        ],
        reviews: [],
    },
    3: {
        vitals: [
            { week: 'W1', systolic: 118, diastolic: 72, glucose: 95, spo2: 96, temp: 36.3 },
            { week: 'W4', systolic: 120, diastolic: 74, glucose: 92, spo2: 96, temp: 36.4 },
            { week: 'W8', systolic: 116, diastolic: 70, glucose: 90, spo2: 97, temp: 36.5 },
            { week: 'W12', systolic: 115, diastolic: 72, glucose: 88, spo2: 96, temp: 36.3 },
            { week: 'W15', systolic: 118, diastolic: 74, glucose: 92, spo2: 96, temp: 36.4 },
        ],
        latestVitals: { systolic: 118, diastolic: 74, glucose: 92, spo2: 96, temp: 36.4, hr: 78, weight: 58.1 },
        medications: [
            { id: 1, date: 'Mar 25, 2026', drug: 'Sertraline', dose: '50mg', change: { es: 'Aumento de dosis en consideración (a 75mg)', en: 'Dose increase under consideration (to 75mg)' }, doctor: 'Dr. Torres', reason: { es: 'GDS empeoró de 10 a 12', en: 'GDS worsened from 10 to 12' }, type: 'review', interactions: { es: 'Vigilar con Tramadol -- riesgo de serotonina', en: 'Monitor with Tramadol -- serotonin risk' }, sideEffects: { es: 'Somnolencia leve', en: 'Mild drowsiness' }, notes: { es: 'GDS mejoró de 14 a 10 y luego empeoró a 12. Se evalúa el aumento de dosis a 75mg en coordinación con el psicólogo. Continúa el monitoreo de serotonina con Tramadol.', en: 'GDS improved from 14 to 10, then worsened to 12. Dose increase to 75mg being evaluated in coordination with psychologist. Serotonin monitoring with Tramadol continues.' } },
            { id: 2, date: 'Nov 20, 2025', drug: 'Tramadol', dose: '50mg', change: { es: 'PRN -- promedio de 1 vez/día', en: 'PRN -- averaging 1x/day' }, doctor: 'Dr. Torres', reason: { es: 'Dolor crónico posterior a fractura de cadera', en: 'Chronic pain post hip fracture' }, type: 'maintain', interactions: { es: 'Riesgo de serotonina con Sertraline', en: 'Serotonin risk with Sertraline' }, sideEffects: { es: 'Estreñimiento leve', en: 'Mild constipation' }, notes: { es: 'El manejo del dolor es esencial para la movilidad y el ánimo. Tamizaje semanal de síndrome serotoninérgico -- sin síntomas a la fecha. Estreñimiento manejado con laxante suavizante.', en: 'Pain management essential for mobility and mood. Serotonin syndrome screening weekly -- no symptoms to date. Constipation managed with stool softener.' } },
            { id: 3, date: 'Nov 20, 2025', drug: { es: 'Calcio + Vit D', en: 'Calcium + Vit D' }, dose: { es: '600mg/800UI', en: '600mg/800IU' }, change: { es: 'Suplementación diaria', en: 'Daily supplementation' }, doctor: 'Dr. Torres', reason: { es: 'Salud ósea posterior a fractura de cadera', en: 'Post hip fracture bone health' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Ninguno', en: 'None' }, notes: { es: 'Suplementación estándar post-fractura. Densitometría ósea programada para seguimiento a 6 meses.', en: 'Standard post-fracture supplementation. Bone densitometry scheduled for 6-month follow-up.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 25, 2026', time: '06:45', type: { es: 'Pérdida de apetito', en: 'Appetite loss' }, severity: 'moderate', location: { es: 'Comedor', en: 'Dining room' }, reporter: { es: 'Enf. Garcia', en: 'Nurse Garcia' }, response: { es: 'Maria rechazó el desayuno por 3er día consecutivo. Se notificó a nutrición y al médico.', en: 'Maria refused breakfast for 3rd consecutive day. Nutritionist and doctor notified.' }, status: 'open', followUp: { es: 'La pérdida de apetito se correlaciona con el empeoramiento del GDS. Podría estar relacionada con la depresión. Nutrición ofrece opciones de comida alternativas. El médico revisará en la próxima evaluación semanal.', en: 'Appetite loss correlates with GDS worsening. May be depression-related. Nutritionist providing alternative meal options. Doctor to review at next weekly assessment.' }, nursingInstructions: { es: 'Ofrecer comidas pequeñas y frecuentes. Documentar la ingesta en cada comida. Reportar si la ingesta es <50% durante 2 o más días consecutivos.', en: 'Offer small, frequent meals. Document intake at every meal. Report if <50% intake for 2+ consecutive days.' } },
            { id: 2, date: 'Feb 10, 2026', time: '23:30', type: { es: 'Episodio de insomnio', en: 'Insomnia episode' }, severity: 'minor', location: { es: 'Habitación 103', en: 'Room 103' }, reporter: { es: 'Enf. nocturno Diaz', en: 'Night Nurse Diaz' }, response: { es: 'Paciente despierta y angustiada. Se usaron técnicas de relajación. Se durmió a la 01:15.', en: 'Patient awake and distressed. Calming techniques used. Fell asleep at 01:15.' }, status: 'resolved', followUp: { es: 'La alteración del sueño se vincula con el dolor y el ánimo. Se revisó la higiene del sueño. No se prescribió medicación para dormir por ahora, según recomendación del psicólogo.', en: 'Sleep disruption linked to pain and mood. Sleep hygiene reviewed. No sleep medication prescribed at this time per psychologist recommendation.' }, nursingInstructions: { es: 'La rutina nocturna debe incluir una bebida caliente y música de relajación. Reportar episodios repetidos.', en: 'Evening routine to include warm drink and relaxation music. Report repeated episodes.' } },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Psicólogo', en: 'Psychologist' }, update: { es: 'GDS empeoró a 12. Se requiere revisión urgente. Aislamiento en aumento.', en: 'GDS worsened to 12. Urgent review needed. Increasing isolation.' }, date: 'Mar 25, 2026', implications: { es: 'Probablemente se necesite aumentar la dosis de Sertraline. Vigilar de cerca la ideación suicida.', en: 'Sertraline dose increase likely needed. Monitor closely for suicidal ideation.' }, status: 'urgent', fullReport: { es: 'El GDS de Maria aumentó de 10 a 12 en 3 semanas. Refiere sentirse aislada y se ha retirado de las actividades grupales. Duerme en promedio 4-5 horas. Apetito disminuido. Se recomienda revisión urgente de la medicación, aumentar la frecuencia de sesiones a 3x/semana y monitoreo diario del ánimo por el personal de enfermería.', en: 'Maria GDS increased from 10 to 12 over 3 weeks. She reports feeling isolated, has withdrawn from group activities. Sleep averaging 4-5 hours. Appetite decreased. Recommend urgent medication review, increased session frequency to 3x/week, and daily mood monitoring by nursing staff.' } },
            { id: 2, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, update: { es: 'Progreso limitado por dolor y baja motivación. TUG 22s.', en: 'Limited progress due to pain and low motivation. TUG 22s.' }, date: 'Mar 20, 2026', implications: { es: 'La revisión del manejo del dolor es esencial antes de que la movilidad pueda mejorar.', en: 'Pain management review essential before mobility can improve.' }, status: 'current', fullReport: { es: 'TUG 22s, mejora mínima desde la línea base de 24s. Maria rechaza con frecuencia las sesiones aludiendo dolor y fatiga. Se adapta a ejercicios suaves en silla cuando accede. El manejo del dolor es la barrera principal. La depresión también reduce la motivación.', en: 'TUG 22s, minimal improvement from baseline 24s. Maria frequently declines sessions citing pain and fatigue. Adapted to gentle chair exercises when she agrees. Pain management is the primary barrier. Depression also reduces motivation.' } },
        ],
        kpis: [
            { label: { es: 'Tasa de Control de PA', en: 'BP Control Rate' }, value: 98, target: 90, unit: '%', trend: 'stable', detail: { es: 'PA constantemente normal. Sin preocupaciones cardiovasculares.', en: 'BP consistently normal. No cardiovascular concerns.' }, history: [{ week: 'W1', value: 96 }, { week: 'W4', value: 97 }, { week: 'W8', value: 98 }, { week: 'W12', value: 98 }, { week: 'W15', value: 98 }] },
            { label: { es: 'Glucosa en Rango', en: 'Glucose in Range' }, value: 96, target: 85, unit: '%', trend: 'stable', detail: { es: 'Glucosa bien controlada sin medicación.', en: 'Glucose well controlled without medication.' }, history: [{ week: 'W1', value: 92 }, { week: 'W4', value: 94 }, { week: 'W8', value: 95 }, { week: 'W12', value: 96 }, { week: 'W15', value: 96 }] },
            { label: { es: 'Adherencia Terapéutica', en: 'Therapeutic Adherence' }, value: 78, target: 95, unit: '%', trend: 'down', detail: { es: 'Adherencia en descenso -- Maria a veces rechaza los medicamentos cuando está deprimida. Se aumentó la supervisión de enfermería para la administración de medicamentos.', en: 'Adherence declining -- Maria sometimes refuses medications when depressed. Nursing supervision increased for medication administration.' }, history: [{ week: 'W1', value: 92 }, { week: 'W4', value: 90 }, { week: 'W8', value: 86 }, { week: 'W12', value: 82 }, { week: 'W15', value: 78 }] },
            { label: { es: 'Escalación Hospitalaria', en: 'Hospital Escalation' }, value: 0, target: 0, unit: 'cases', trend: 'stable', detail: { es: 'No se requirieron traslados hospitalarios. Monitoreo estrecho por la gravedad de la depresión.', en: 'No hospital transfers required. Monitoring closely due to depression severity.' }, history: [{ week: 'W1', value: 0 }, { week: 'W4', value: 0 }, { week: 'W8', value: 0 }, { week: 'W12', value: 0 }, { week: 'W15', value: 0 }] },
        ],
        reviews: [],
    },
    4: {
        vitals: [
            { week: 'W1', systolic: 155, diastolic: 95, glucose: 108, spo2: 95, temp: 36.7 },
            { week: 'W2', systolic: 152, diastolic: 93, glucose: 105, spo2: 95, temp: 36.6 },
            { week: 'W3', systolic: 148, diastolic: 90, glucose: 102, spo2: 96, temp: 36.5 },
        ],
        latestVitals: { systolic: 148, diastolic: 90, glucose: 102, spo2: 96, temp: 36.5, hr: 80, weight: 95.8 },
        medications: [
            { id: 1, date: 'Mar 1, 2026', drug: 'Losartan', dose: '50mg', change: { es: 'Iniciado por hipertensión', en: 'Started for hypertension' }, doctor: 'Dr. Gomez', reason: { es: 'PA 155/95 al ingreso', en: 'BP 155/95 at admission' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Mareo leve los primeros 2 días', en: 'Mild dizziness first 2 days' }, notes: { es: 'Antihipertensivo inicial. La PA responde pero aún por encima del objetivo. Podría requerir aumento de dosis en la S4 si no está <140/90.', en: 'Initial antihypertensive. BP responding but still above target. May need dose increase at W4 if not <140/90.' } },
            { id: 2, date: 'Mar 1, 2026', drug: 'Atorvastatin', dose: '20mg', change: { es: 'Iniciado por riesgo cardiovascular', en: 'Started for cardiovascular risk' }, doctor: 'Dr. Gomez', reason: { es: 'IMC 32.4, antecedentes familiares de ECV', en: 'BMI 32.4, family history CVD' }, type: 'start', interactions: { es: 'Ninguna detectada', en: 'None detected' }, sideEffects: { es: 'Ninguno reportado', en: 'None reported' }, notes: { es: 'Perfil de alto riesgo cardiovascular. Panel de colesterol pendiente en S4. Programa de control de peso iniciado.', en: 'High cardiovascular risk profile. Cholesterol panel pending at W4. Weight management program started.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 8, 2026', time: '11:00', type: { es: 'Pico de presión arterial', en: 'Blood pressure spike' }, severity: 'moderate', location: { es: 'Sala de ejercicio', en: 'Exercise room' }, reporter: { es: 'Enf. Martinez', en: 'Nurse Martinez' }, response: { es: 'PA 172/102 después del ejercicio. Descansó 45 min. Recontrol en 150/92. Se notificó al médico.', en: 'BP 172/102 after exercise. Rested 45 min. Rechecked at 150/92. Doctor notified.' }, status: 'resolved', followUp: { es: 'La intensidad del ejercicio fue demasiado alta para su condición física actual. Fisioterapia ajustó el programa. Monitoreo de PA antes y después de todas las sesiones de ejercicio.', en: 'Exercise intensity too high for current fitness level. Physiotherapist adjusted program. BP monitoring before and after all exercise sessions.' }, nursingInstructions: { es: 'Medir PA antes del ejercicio. No proceder si la sistólica es >160. Control obligatorio después del ejercicio.', en: 'Check BP before exercise. Do not proceed if systolic >160. Post-exercise check mandatory.' } },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Nutriólogo', en: 'Nutritionist' }, update: { es: 'Dieta mediterránea iniciada. Objetivo calórico 1800kcal. Adherencia 72% -- mejorando.', en: 'Mediterranean diet started. Caloric target 1800kcal. Adherence 72% -- improving.' }, date: 'Mar 28, 2026', implications: { es: 'El apego a la dieta es esencial para la pérdida de peso y la reducción de la PA.', en: 'Dietary compliance essential for weight loss and BP reduction.' }, status: 'current', fullReport: { es: 'Roberto inició una dieta de estilo mediterráneo al ingreso. Objetivo calórico 1800 kcal/día. Adherencia actual 72%, mejorando cada semana. Reto principal: tamaño de las porciones y colaciones entre comidas. Peso: 95.8kg (IMC 32.4). Meta: pérdida de 5kg en 16 semanas. Sesiones de educación alimentaria en curso.', en: 'Roberto started on Mediterranean-style diet at admission. Caloric target 1800 kcal/day. Current adherence 72%, improving weekly. Main challenge: portion sizes and between-meal snacking. Weight: 95.8kg (BMI 32.4). Target: 5kg loss over 16 weeks. Meal education sessions ongoing.' } },
            { id: 2, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, update: { es: 'Programa cardiovascular de baja intensidad iniciado. Monitoreo de PA durante el ejercicio.', en: 'Low-intensity cardiovascular program started. Monitoring BP during exercise.' }, date: 'Mar 25, 2026', implications: { es: 'Los picos de PA inducidos por el ejercicio requieren una titulación cuidadosa del programa.', en: 'Exercise-induced BP spikes require careful program titration.' }, status: 'current', fullReport: { es: 'Programa de caminata iniciado en 15 min, 3x/semana. Intensidad reducida tras el pico de PA del 8 de marzo. Actualmente 20 min a paso cómodo. Protocolo de monitoreo de PA: antes/después del ejercicio. TUG 13s (línea base). SPPB 8/12. Enfoque en el acondicionamiento cardiovascular gradual.', en: 'Walking program started at 15 min, 3x/week. Intensity reduced after BP spike on Mar 8. Currently 20 min at comfortable pace. BP monitoring protocol: pre/post exercise. TUG 13s (baseline). SPPB 8/12. Focus on gradual cardiovascular conditioning.' } },
        ],
        kpis: [
            { label: { es: 'Tasa de Control de PA', en: 'BP Control Rate' }, value: 45, target: 90, unit: '%', trend: 'up', detail: { es: 'PA por encima del objetivo en la mayoría de las lecturas. Losartan iniciado hace 3 semanas, la respuesta va en aumento. Probable aumento de dosis en la S4.', en: 'BP above target in most readings. Losartan started 3 weeks ago, response building. Dose increase likely at W4.' }, history: [{ week: 'W1', value: 10 }, { week: 'W2', value: 25 }, { week: 'W3', value: 45 }] },
            { label: { es: 'Glucosa en Rango', en: 'Glucose in Range' }, value: 88, target: 85, unit: '%', trend: 'stable', detail: { es: 'Glucosa bien controlada. No se requiere medicación para diabetes por ahora.', en: 'Glucose well controlled. No diabetic medication needed at this time.' }, history: [{ week: 'W1', value: 82 }, { week: 'W2', value: 85 }, { week: 'W3', value: 88 }] },
            { label: { es: 'Adherencia Terapéutica', en: 'Therapeutic Adherence' }, value: 96, target: 95, unit: '%', trend: 'stable', detail: { es: 'Roberto es muy adherente a la medicación. Paciente motivado.', en: 'Roberto is highly compliant with medication. Motivated patient.' }, history: [{ week: 'W1', value: 95 }, { week: 'W2', value: 96 }, { week: 'W3', value: 96 }] },
            { label: { es: 'Escalación Hospitalaria', en: 'Hospital Escalation' }, value: 0, target: 0, unit: 'cases', trend: 'stable', detail: { es: 'Sin escalamientos. El pico de PA se manejó en el sitio.', en: 'No escalations. BP spike managed on-site.' }, history: [{ week: 'W1', value: 0 }, { week: 'W2', value: 0 }, { week: 'W3', value: 0 }] },
        ],
        reviews: [],
    },
}

/* ================================================================
   PROFILE DATA
   ================================================================ */
const PROFILE_STORAGE_KEY = 'longevai-familydoctor-profile'

const DEFAULT_PROFILE = {
    name: 'Dr. Elena Gomez',
    title: { es: 'Médico Familiar -- Revisor Clínico Semanal', en: 'Family Doctor -- Weekly Clinical Reviewer' },
    license: 'MED-5614-FM',
    specialization: { es: 'Medicina Familiar, Atención Primaria Geriátrica y Manejo de Enfermedades Crónicas', en: 'Family Medicine, Geriatric Primary Care, and Chronic Disease Management' },
    email: 'e.gomez@amatistalife.com',
    phone: '+34 611 567 890',
    office: { es: 'Edificio B, Consultorio 102', en: 'Building B, Office 102' },
    institution: { es: 'Amatista Life -- Centro LongevAi', en: 'Amatista Life -- LongevAi Center' },
    education: { es: 'Médico, Medicina Familiar (Universidad Autónoma de Madrid)', en: 'MD, Family Medicine (Autonomous University of Madrid)' },
    certifications: { es: 'Médico Familiar Certificado, Certificado en Atención Primaria Geriátrica', en: 'Board-Certified Family Doctor, Certified in Geriatric Primary Care' },
    bio: { es: '12 años de experiencia en atención primaria para adultos mayores. Enfocado en el monitoreo clínico semanal, el manejo de medicamentos y la coordinación del cuidado con especialistas dentro del ciclo de 16 semanas de LongevAi.', en: '12 years of experience in primary care for older adults. Focused on weekly clinical monitoring, medication management, and coordinating specialist care within the 16-week LongevAi cycle.' },
    shiftStart: '08:30',
    shiftEnd: '16:30',
    yearsExperience: 12,
    residentsManaged: 4,
}

function loadProfile() {
    try {
        const data = localStorage.getItem(PROFILE_STORAGE_KEY)
        return data ? { ...DEFAULT_PROFILE, ...JSON.parse(data) } : DEFAULT_PROFILE
    } catch { return DEFAULT_PROFILE }
}

function saveProfileData(profile) {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
}

/* ================================================================
   FAMILY DOCTOR ALERTS
   ================================================================ */
const FD_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Maria Silva: GDS empeoró -- se requiere revisar la dosis de Sertraline', en: 'Maria Silva: GDS worsened -- Sertraline dose review needed' }, time: { es: 'hace 2h', en: '2h ago' }, resident: 'María Silva' },
    { id: 2, severity: 'critical', area: { es: 'Nutrición', en: 'Nutrition' }, message: { es: 'Maria Silva: pérdida de apetito -- 3 desayunos rechazados consecutivos', en: 'Maria Silva: Appetite loss -- 3 consecutive breakfast refusals' }, time: { es: 'hace 1d', en: '1d ago' }, resident: 'María Silva' },
    { id: 3, severity: 'warning', area: { es: 'Farmacológico', en: 'Pharmacological' }, message: { es: 'María Silva: Sertraline + Tramadol -- monitoreo de serotonina activo', en: 'María Silva: Sertraline + Tramadol -- serotonin monitoring active' }, time: { es: 'hace 2d', en: '2d ago' }, resident: 'María Silva' },
    { id: 4, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Roberto Diaz: PA aún por encima del objetivo en S3 -- ajuste de dosis pendiente', en: 'Roberto Diaz: BP still above target at W3 -- dose adjustment due' }, time: { es: 'hace 1d', en: '1d ago' }, resident: 'Roberto Díaz' },
    { id: 5, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Carlos Mendez: la adherencia terapéutica bajó a 88%', en: 'Carlos Mendez: Therapeutic adherence dropped to 88%' }, time: { es: 'hace 2d', en: '2d ago' }, resident: 'Carlos Mendez' },
    { id: 6, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: 'Elena Rodriguez: S12 -- todos los signos vitales dentro del objetivo', en: 'Elena Rodriguez: W12 -- all vitals within target range' }, time: { es: 'hace 3d', en: '3d ago' }, resident: 'Elena Rodriguez' },
]

/* ================================================================
   STYLE CONFIGS
   ================================================================ */
const SEVERITY_STYLE = {
    critical: { label: { es: 'Crítico', en: 'Critical' }, dot: 'bg-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-700', badge: 'bg-red-500/10 text-red-700 border border-red-500/20' },
    moderate: { label: { es: 'Moderado', en: 'Moderate' }, dot: 'bg-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-700', badge: 'bg-amber-500/10 text-amber-700 border border-amber-500/20' },
    minor: { label: { es: 'Menor', en: 'Minor' }, dot: 'bg-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-700', badge: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' },
}

const MED_TYPE_STYLE = {
    start: { label: { es: 'Iniciado', en: 'Started' }, color: 'text-emerald-700', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    increase: { label: { es: 'Aumentado', en: 'Increased' }, color: 'text-amber-700', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    decrease: { label: { es: 'Reducido', en: 'Decreased' }, color: 'text-blue-700', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    maintain: { label: { es: 'Mantenido', en: 'Maintained' }, color: 'text-brand-muted', bg: 'bg-black/[0.06]', border: 'border-black/10' },
    review: { label: { es: 'Revisado', en: 'Reviewed' }, color: 'text-brand-primary', bg: 'bg-brand-primary/10', border: 'border-brand-primary/20' },
    stop: { label: { es: 'Suspendido', en: 'Stopped' }, color: 'text-red-700', bg: 'bg-red-500/10', border: 'border-red-500/20' },
}

// Display labels for values that stay as logic keys in the data
const STATUS_LABEL = {
    resolved: { es: 'Resuelto', en: 'Resolved' },
    open: { es: 'Abierto', en: 'Open' },
    current: { es: 'Al día', en: 'Current' },
    urgent: { es: 'Urgente', en: 'Urgent' },
}

const TREND_LABEL = {
    up: { es: 'Al alza', en: 'Up' },
    down: { es: 'A la baja', en: 'Down' },
    stable: { es: 'Estable', en: 'Stable' },
}

const UNIT_LABEL = {
    cases: { es: 'casos', en: 'cases' },
}

const NOTIFY_LABEL = {
    geriatra: { es: 'Geriatra', en: 'Geriatrician' },
    nursing: { es: 'Enfermería', en: 'Nursing' },
    nursingSupervisor: { es: 'Supervisora de Enfermería', en: 'Nursing Supervisor' },
    gerontologist: { es: 'Gerontólogo', en: 'Gerontologist' },
}

/* ================================================================
   MAIN COMPONENT
   ================================================================ */
export default function FamilyDoctorDashboard() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('vitals')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS_LIST[0])
    const [selectedMedication, setSelectedMedication] = useState(null)
    const [selectedIncident, setSelectedIncident] = useState(null)
    const [selectedSpecialist, setSelectedSpecialist] = useState(null)
    const [selectedKpi, setSelectedKpi] = useState(null)
    const [reviewSubmitted, setReviewSubmitted] = useState(false)
    const [weeklyNotes, setWeeklyNotes] = useState({ observations: '', medications: '', nursing: '', referrals: '' })
    const [nextReviewDate, setNextReviewDate] = useState('')
    const [notifiedSpecialists, setNotifiedSpecialists] = useState([])
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)

    const data = RESIDENT_DATA[selectedResident.id]
    const lv = data.latestVitals
    const bpOk = lv.systolic < 140 && lv.diastolic < 90
    const glucOk = lv.glucose >= 80 && lv.glucose <= 130

    const handleReviewSubmit = () => {
        const specialists = []
        if (weeklyNotes.medications.trim()) specialists.push('geriatra', 'nursing')
        if (weeklyNotes.nursing.trim()) specialists.push('nursingSupervisor')
        if (weeklyNotes.referrals.trim()) specialists.push('gerontologist')
        if (weeklyNotes.observations.trim()) specialists.push('gerontologist')
        setNotifiedSpecialists([...new Set(specialists)])
        setReviewSubmitted(true)
        setTimeout(() => { setReviewSubmitted(false); setNotifiedSpecialists([]) }, 5000)
        setWeeklyNotes({ observations: '', medications: '', nursing: '', referrals: '' })
        setNextReviewDate('')
    }

    const notifications = FD_ALERTS.map(a => ({ ...a, area: t(a.area), message: t(a.message), time: t(a.time) }))
    const useLive = flags.api.alerts && !flags.demoMode
    const alertNotifs = useAlertNotifications(useLive)

    return (
        <DashboardShell
            roleId="family-doctor"
            roleTag={t({ es: 'Médico Familiar -- Revisor Semanal', en: 'Family Doctor -- Weekly Reviewer' })}
            title={t({ es: 'Panel de Evolución Clínica', en: 'Clinical Evolution Panel' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={useLive ? alertNotifs : notifications}
        >
            {/* Date Bar + Profile */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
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
                        <span>Doctor: <strong className="text-brand-dark">{selectedResident.doctor}</strong></span>
                    </div>
                    <div className="ml-auto flex flex-wrap gap-1.5">
                        {selectedResident.conditions.map((c, i) => (
                            <span key={i} className="text-[10px] font-medium px-2 py-0.5 glass-chip text-brand-dark">{t(c)}</span>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── SECTION: VITAL SIGNS ── */}
            {/* ── SECTION: REGISTRAR DATOS (Módulo 3 · F-04) ── */}
            {activeSection === 'captura' && <CapturePanel form={F04} />}

            {useLive && activeSection === 'vitals' && <ResidentDataPanel show="vitals" />}
            {activeSection === 'vitals' && (
                <div className="space-y-6">
                    {/* Latest readings */}
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                        <VitalCard icon={HeartPulse} label={{ es: 'PA', en: 'BP' }} value={lv.systolic + '/' + lv.diastolic} unit="mmHg" ok={bpOk} target="<140/90" />
                        <VitalCard icon={Droplets} label={{ es: 'Glucosa', en: 'Glucose' }} value={lv.glucose} unit="mg/dL" ok={glucOk} target="80-130" />
                        <VitalCard icon={Wind} label="SpO2" value={lv.spo2} unit="%" ok={lv.spo2 >= 95} target=">95%" />
                        <VitalCard icon={Thermometer} label={{ es: 'Temp.', en: 'Temp' }} value={lv.temp} unit="C" ok={lv.temp >= 36.0 && lv.temp <= 37.5} target="36-37.5" />
                        <VitalCard icon={Activity} label={{ es: 'FC', en: 'HR' }} value={lv.hr} unit="bpm" ok={lv.hr >= 60 && lv.hr <= 100} target="60-100" />
                        <VitalCard icon={UserCheck} label={{ es: 'Peso', en: 'Weight' }} value={lv.weight} unit="kg" ok={true} target="" />
                        <VitalCard icon={Calendar} label={{ es: 'Semana', en: 'Week' }} value={selectedResident.week + '/16'} unit="" ok={true} target="" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <SectionCard title={t({ es: 'Tendencia de Presión Arterial', en: 'Blood Pressure Trend' })} icon={HeartPulse} subtitle={selectedResident.name}>
                            <div className="h-56">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={data.vitals} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                        <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                        <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[60, 180]} />
                                        <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                        <Area type="monotone" dataKey="systolic" stroke="#C4545E" fill="#C4545E" fillOpacity={0.1} strokeWidth={2} name={t({ es: 'Sistólica', en: 'Systolic' })} dot={{ r: 3 }} />
                                        <Area type="monotone" dataKey="diastolic" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.1} strokeWidth={2} name={t({ es: 'Diastólica', en: 'Diastolic' })} dot={{ r: 3 }} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex gap-3 mt-2 text-[10px] text-brand-muted">
                                <span className={'px-2 py-0.5 rounded-full border ' + (bpOk ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700' : 'bg-red-500/10 border-red-500/20 text-red-700')}>
                                    {bpOk ? t({ es: 'Dentro del objetivo (<140/90)', en: 'Within target (<140/90)' }) : t({ es: 'Por encima del objetivo (>140/90)', en: 'Above target (>140/90)' })}
                                </span>
                            </div>
                        </SectionCard>

                        <SectionCard title={t({ es: 'Tendencia de Glucosa y SpO2', en: 'Glucose & SpO2 Trend' })} icon={BarChart3} subtitle={selectedResident.name}>
                            <div className="h-56">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={data.vitals} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                        <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                        <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                        <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                        <Line type="monotone" dataKey="glucose" stroke="#5B8DE5" strokeWidth={2} name={t({ es: 'Glucosa (mg/dL)', en: 'Glucose (mg/dL)' })} dot={{ r: 3 }} />
                                        <Line type="monotone" dataKey="spo2" stroke="#2FD4C6" strokeWidth={2} name="SpO2 (%)" dot={{ r: 3 }} />
                                        <Line type="monotone" dataKey="temp" stroke="#C4545E" strokeWidth={2} name={t({ es: 'Temp. (C)', en: 'Temp (C)' })} dot={{ r: 3 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex gap-3 mt-2 text-[10px] text-brand-muted flex-wrap">
                                <span className={'px-2 py-0.5 rounded-full border ' + (glucOk ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700' : 'bg-amber-500/10 border-amber-500/20 text-amber-700')}>
                                    {t({ es: 'Glucosa', en: 'Glucose' })} {glucOk ? t({ es: 'en rango', en: 'in range' }) : t({ es: 'revisar', en: 'check' })} (80-130)
                                </span>
                                <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-700">SpO2 {t({ es: 'objetivo', en: 'target' })}: &gt;95%</span>
                                <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-700">{t({ es: 'Temp.', en: 'Temp' })}: 36-37.5C</span>
                            </div>
                        </SectionCard>
                    </div>
                </div>
            )}

            {/* ── SECTION: MEDICATION LOG ── */}
            {useLive && activeSection === 'medications' && <ResidentDataPanel show="medications" />}
            {activeSection === 'medications' && (
                <SectionCard title={t({ es: 'Registro de Cambios de Medicación', en: 'Medication Change Log' })} icon={Pill} subtitle={selectedResident.name + ' -- ' + data.medications.length + ' ' + t({ es: 'entradas', en: 'entries' })}>
                    <div className="space-y-2">
                        {data.medications.map((m, i) => {
                            const ms = MED_TYPE_STYLE[m.type] || MED_TYPE_STYLE.maintain
                            return (
                                <div
                                    key={m.id}
                                    onClick={() => setSelectedMedication(m)}
                                    className="flex items-center gap-3 p-3 glass-panel glass-hover cursor-pointer relative group"
                                >
                                    {i < data.medications.length - 1 && (
                                        <div className="absolute left-[22px] top-12 bottom-0 w-px bg-black/10" />
                                    )}
                                    <div className={'w-3.5 h-3.5 rounded-full flex-shrink-0 border-2 ' + ms.border + ' ' + ms.bg} />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-brand-dark">{t(m.drug)}</span>
                                            <span className="text-[10px] text-brand-muted">{t(m.dose)}</span>
                                            <span className={'text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full border ' + ms.bg + ' ' + ms.border + ' ' + ms.color}>{t(ms.label)}</span>
                                        </div>
                                        <p className="text-xs text-brand-muted mt-0.5">{t(m.change)}</p>
                                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-brand-muted">
                                            <span>{m.date}</span>
                                            <span>{t({ es: 'por', en: 'by' })} {m.doctor}</span>
                                        </div>
                                    </div>
                                    {m.interactions.en !== 'None detected' && (
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20">{t({ es: 'Interacción', en: 'Interaction' })}</span>
                                    )}
                                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: INCIDENTS ── */}
            {useLive && activeSection === 'incidents' && <ResidentDataPanel show="incidents" />}
            {useLive && activeSection === 'incidents' && <ResidentDataPanel show="alerts" />}
            {activeSection === 'incidents' && (
                <SectionCard title={t({ es: 'Línea de Tiempo de Incidentes Clínicos', en: 'Clinical Incident Timeline' })} icon={AlertTriangle} subtitle={selectedResident.name + ' -- ' + data.incidents.length + ' ' + t({ es: 'registrados', en: 'recorded' })}>
                    {data.incidents.length === 0 ? (
                        <div className="text-center py-8">
                            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                            <p className="text-sm font-medium text-brand-dark">{t({ es: 'Sin incidentes registrados', en: 'No incidents recorded' })}</p>
                            <p className="text-xs text-brand-muted mt-1">{t({ es: 'Historial limpio para este paciente', en: 'Clean record for this patient' })}</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {data.incidents.map(inc => {
                                const ss = SEVERITY_STYLE[inc.severity] || SEVERITY_STYLE.minor
                                return (
                                    <div
                                        key={inc.id}
                                        onClick={() => setSelectedIncident(inc)}
                                        className={'p-4 rounded-2xl border cursor-pointer glass-hover ' + ss.bg + ' ' + ss.border}
                                    >
                                        <div className="flex items-center justify-between mb-1.5">
                                            <div className="flex items-center gap-2">
                                                <span className={'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ' + ss.badge}>{t(ss.label)}</span>
                                                <span className="text-sm font-semibold text-brand-dark">{t(inc.type)}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                {inc.status === 'resolved' ? (
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                                ) : (
                                                    <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                                                )}
                                                <span className="text-[10px] text-brand-muted capitalize">{t(STATUS_LABEL[inc.status])}</span>
                                            </div>
                                        </div>
                                        <p className="text-xs text-brand-muted">{t(inc.response)}</p>
                                        <div className="flex items-center gap-3 mt-1.5 text-[10px] text-brand-muted">
                                            <span>{inc.date} {t({ es: 'a las', en: 'at' })} {inc.time}</span>
                                            <span>{t(inc.location)}</span>
                                            <span>{t({ es: 'Por:', en: 'By:' })} {t(inc.reporter)}</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </SectionCard>
            )}

            {/* ── SECTION: SPECIALIST REPORTS ── */}
            {activeSection === 'specialists' && (
                <SectionCard title={t({ es: 'Reportes Inter-Especialistas', en: 'Inter-Specialist Reports' })} icon={Microscope} subtitle={selectedResident.name + ' -- ' + t({ es: 'aportes del equipo de cuidado', en: 'inputs from care team' })}>
                    <div className="space-y-3">
                        {data.specialists.map(s => (
                            <div
                                key={s.id}
                                onClick={() => setSelectedSpecialist(s)}
                                className={'p-4 cursor-pointer glass-hover ' + (s.status === 'urgent' ? 'rounded-2xl border border-red-500/20 bg-red-500/10' : 'glass-panel')}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <Microscope className="w-4 h-4 text-brand-accent" />
                                        <span className="text-sm font-semibold text-brand-dark">{t(s.specialist)}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {s.status === 'urgent' ? (
                                            <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                                        ) : (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                        )}
                                        <span className={'text-[10px] font-semibold uppercase ' + (s.status === 'urgent' ? 'text-red-600' : 'text-emerald-600')}>{t(STATUS_LABEL[s.status])}</span>
                                    </div>
                                </div>
                                <p className="text-xs text-brand-muted mb-2">{t(s.update)}</p>
                                <div className="p-2 rounded-xl bg-brand-primary/5 border border-brand-primary/10 mb-2">
                                    <p className="text-[11px] text-brand-primary font-medium">{t({ es: 'Implicación clínica:', en: 'Clinical implication:' })} {t(s.implications)}</p>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1 text-[10px] text-brand-muted">
                                        <Clock className="w-3 h-3" /> {s.date}
                                    </div>
                                    <span className="text-[10px] font-semibold text-brand-primary flex items-center gap-1">
                                        {t({ es: 'Ver reporte completo', en: 'View full report' })} <ChevronRight className="w-3 h-3" />
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: CLINICAL KPIs ── */}
            {activeSection === 'kpis' && (
                <SectionCard title={t({ es: 'Tablero de KPIs Clínicos', en: 'Clinical KPI Dashboard' })} icon={BarChart3} subtitle={selectedResident.name + ' -- ' + t({ es: 'métricas de desempeño', en: 'performance metrics' })}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {data.kpis.map((kpi, i) => {
                            const isGood = kpi.label.es === 'Escalación Hospitalaria'
                                ? kpi.value === 0
                                : kpi.value >= kpi.target
                            const isWarn = !isGood && kpi.value >= kpi.target * 0.85
                            const colorClass = isGood ? 'text-emerald-600' : isWarn ? 'text-amber-600' : 'text-red-600'
                            const bgClass = isGood ? 'bg-emerald-500/10 border-emerald-500/20' : isWarn ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'

                            return (
                                <div
                                    key={i}
                                    onClick={() => setSelectedKpi(kpi)}
                                    className={'p-4 rounded-2xl border cursor-pointer glass-hover ' + bgClass}
                                >
                                    <p className="text-[11px] text-brand-muted uppercase font-semibold tracking-wider">{t(kpi.label)}</p>
                                    <div className="flex items-end gap-2 mt-1">
                                        <span className={'font-display text-3xl font-bold ' + colorClass}>{kpi.value}{kpi.unit === '%' ? '%' : ''}</span>
                                        <span className="text-xs text-brand-muted mb-1">/ {kpi.target}{kpi.unit === '%' ? '%' : ' ' + t(UNIT_LABEL[kpi.unit] || kpi.unit)}</span>
                                    </div>
                                    <div className="flex items-center gap-1 mt-1.5">
                                        {kpi.trend === 'up' && <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />}
                                        {kpi.trend === 'down' && <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
                                        {kpi.trend === 'stable' && <Minus className="w-3.5 h-3.5 text-brand-muted" />}
                                        <span className="text-[10px] text-brand-muted capitalize">{t(TREND_LABEL[kpi.trend])}</span>
                                    </div>
                                    {!isGood && (
                                        <div className="mt-2 h-1.5 bg-black/[0.06] rounded-full">
                                            <div className={'h-1.5 rounded-full transition-all ' + (isWarn ? 'bg-amber-400' : 'bg-red-400')} style={{ width: Math.min(100, (kpi.value / kpi.target) * 100) + '%' }} />
                                        </div>
                                    )}
                                    <p className="text-[10px] text-brand-muted mt-1.5 flex items-center gap-1">
                                        <Info className="w-3 h-3" /> {t({ es: 'Ver detalles', en: 'Click for details' })}
                                    </p>
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: WEEKLY REVIEW ── */}
            {activeSection === 'weekly-review' && (
                <SectionCard title={t({ es: 'Formulario de Revisión Semanal', en: 'Weekly Review Form' })} icon={ClipboardList} subtitle={t({ es: 'Enviar revisión clínica de ', en: 'Submit clinical review for ' }) + selectedResident.name}>
                    {reviewSubmitted && (
                        <div className="mb-4 space-y-2">
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <span className="text-sm font-medium text-emerald-700">{t({ es: 'Revisión semanal enviada con éxito', en: 'Weekly review submitted successfully' })}</span>
                            </div>
                            {notifiedSpecialists.length > 0 && (
                                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-2">
                                    <Bell className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium text-blue-700">{t({ es: 'Notificaciones automáticas enviadas', en: 'Auto-notifications sent' })}</p>
                                        <p className="text-xs text-blue-600 mt-0.5">{t({ es: 'Notificados:', en: 'Notified:' })} {notifiedSpecialists.map(k => t(NOTIFY_LABEL[k])).join(', ')}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            { key: 'observations', label: { es: 'Observaciones Clínicas', en: 'Clinical Observations' }, placeholder: { es: 'Documenta hallazgos clínicos, tendencias de signos vitales y cualquier preocupación...', en: 'Document clinical findings, vital sign trends, and any concerns...' } },
                            { key: 'medications', label: { es: 'Ajustes de Medicación', en: 'Medication Adjustments' }, placeholder: { es: 'Anota cambios de medicación, ajustes de dosis o nuevas prescripciones...', en: 'Note any medication changes, dose adjustments, or new prescriptions...' } },
                            { key: 'nursing', label: { es: 'Instrucciones a Enfermería', en: 'Nursing Instructions' }, placeholder: { es: 'Instrucciones específicas de cuidado de enfermería, requerimientos de monitoreo...', en: 'Specific nursing care instructions, monitoring requirements...' } },
                            { key: 'referrals', label: { es: 'Referencias y Próximos Pasos', en: 'Referrals & Next Steps' }, placeholder: { es: 'Referencias a especialistas, órdenes de laboratorio, fecha de próxima revisión...', en: 'Specialist referrals, lab orders, next review date...' } },
                        ].map(f => (
                            <div key={f.key}>
                                <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">{t(f.label)}</label>
                                <textarea
                                    rows={4}
                                    value={weeklyNotes[f.key]}
                                    onChange={e => setWeeklyNotes({ ...weeklyNotes, [f.key]: e.target.value })}
                                    className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                                    placeholder={t(f.placeholder)}
                                />
                            </div>
                        ))}
                    </div>
                    <div className="mt-4">
                        <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">{t({ es: 'Fecha de Próxima Revisión', en: 'Next Review Date' })}</label>
                        <input
                            type="date"
                            value={nextReviewDate}
                            onChange={e => setNextReviewDate(e.target.value)}
                            className="px-3 py-2 text-sm glass-input focus:outline-none text-brand-dark"
                        />
                    </div>
                    <div className="flex justify-end mt-4">
                        <button
                            onClick={handleReviewSubmit}
                            className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm"
                        >
                            <Send className="w-4 h-4" /> {t({ es: 'Enviar Revisión Semanal', en: 'Submit Weekly Review' })}
                        </button>
                    </div>
                </SectionCard>
            )}

            {/* ── SECTION: MY PROFILE ── */}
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
                                    <p className="text-sm text-brand-accent font-medium">{t(profile.title)}</p>
                                    <p className="text-xs text-brand-muted mt-1">{t(profile.institution)}</p>
                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20">{profile.license}</span>
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Briefcase className="w-3 h-3" /> {profile.yearsExperience} {t({ es: 'años de experiencia', en: 'years experience' })}</span>
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Users2 className="w-3 h-3" /> {profile.residentsManaged} {t({ es: 'pacientes', en: 'patients' })}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setEditingProfile(true)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn text-brand-dark"
                                >
                                    <Pencil className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Editar Perfil', en: 'Edit Profile' })}
                                </button>
                            </div>
                        </div>
                        <div className="p-6">
                            <p className="text-sm text-brand-dark leading-relaxed mb-5">{t(profile.bio)}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <ProfileField icon={GraduationCap} label={{ es: 'Formación', en: 'Education' }} value={profile.education} />
                                <ProfileField icon={FileText} label={{ es: 'Certificaciones', en: 'Certifications' }} value={profile.certifications} />
                                <ProfileField icon={Mail} label={{ es: 'Correo', en: 'Email' }} value={profile.email} />
                                <ProfileField icon={Phone} label={{ es: 'Teléfono', en: 'Phone' }} value={profile.phone} />
                                <ProfileField icon={Building2} label={{ es: 'Oficina', en: 'Office' }} value={profile.office} />
                                <ProfileField icon={Globe} label={{ es: 'Especialización', en: 'Specialization' }} value={profile.specialization} />
                                <ProfileField icon={Clock} label={{ es: 'Turno', en: 'Shift' }} value={profile.shiftStart + ' -- ' + profile.shiftEnd} />
                                <ProfileField icon={Activity} label={{ es: 'Estado', en: 'Status' }} value={{ es: 'En turno', en: 'On Shift' }} valueColor="text-emerald-600" />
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
                        saveProfileData(updated)
                        setEditingProfile(false)
                    }} />
                </Modal>
            )}

            {/* ── MODALS ── */}
            {selectedMedication && (
                <Modal onClose={() => setSelectedMedication(null)}>
                    <MedicationDetailModal med={selectedMedication} onClose={() => setSelectedMedication(null)} />
                </Modal>
            )}
            {selectedIncident && (
                <Modal onClose={() => setSelectedIncident(null)}>
                    <IncidentDetailModal incident={selectedIncident} onClose={() => setSelectedIncident(null)} />
                </Modal>
            )}
            {selectedSpecialist && (
                <Modal onClose={() => setSelectedSpecialist(null)}>
                    <SpecialistDetailModal specialist={selectedSpecialist} resident={selectedResident.name} onClose={() => setSelectedSpecialist(null)} />
                </Modal>
            )}
            {selectedKpi && (
                <Modal onClose={() => setSelectedKpi(null)}>
                    <KpiDetailModal kpi={selectedKpi} resident={selectedResident.name} onClose={() => setSelectedKpi(null)} />
                </Modal>
            )}
        </DashboardShell>
    )
}

/* ================================================================
   SUB-COMPONENTS
   ================================================================ */

function VitalCard({ icon: Icon, label, value, unit, ok, target }) {
    const { t } = useLanguage()
    return (
        <div className={'p-3 text-center ' + (ok ? 'glass-card' : 'rounded-3xl border bg-red-500/10 border-red-500/20')}>
            <Icon className={'w-4 h-4 mx-auto mb-1 ' + (ok ? 'text-brand-accent' : 'text-red-500')} />
            <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider">{t(label)}</p>
            <p className={'font-display text-lg font-bold mt-0.5 ' + (ok ? 'text-brand-dark' : 'text-red-600')}>{value}</p>
            {unit && <p className="text-[10px] text-brand-muted">{unit}</p>}
            {target && <p className="text-[9px] text-brand-muted mt-0.5">{t({ es: 'Objetivo:', en: 'Target:' })} {t(target)}</p>}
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
    const { t } = useLanguage()
    return (
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border border-white/60">
            <Icon className="w-3.5 h-3.5 text-brand-muted flex-shrink-0" />
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{t(label)}</p>
                <p className="text-xs font-medium text-brand-dark truncate">{t(value)}</p>
            </div>
        </div>
    )
}

/* ================================================================
   MODAL CONTENTS
   ================================================================ */

function MedicationDetailModal({ med, onClose }) {
    const { t } = useLanguage()
    const ms = MED_TYPE_STYLE[med.type] || MED_TYPE_STYLE.maintain
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + ms.bg + ' ' + ms.border}>
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/80 flex items-center justify-center">
                        <Pill className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(med.drug)}</h3>
                        <p className="text-[11px] text-brand-muted">{t(med.dose)} -- {med.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ' + ms.bg + ' ' + ms.border + ' ' + ms.color}>{t(ms.label)}</span>
                    <span className="text-xs text-brand-muted">{t({ es: 'por', en: 'by' })} {med.doctor}</span>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Cambio', en: 'Change' })}</p>
                    <p className="text-sm text-brand-dark">{t(med.change)}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Motivo', en: 'Reason' })}</p>
                    <p className="text-sm text-brand-dark">{t(med.reason)}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={AlertTriangle} label={{ es: 'Interacciones', en: 'Interactions' }} value={med.interactions} />
                    <InfoRow icon={Activity} label={{ es: 'Efectos secundarios', en: 'Side effects' }} value={med.sideEffects} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas clínicas', en: 'Clinical Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(med.notes)}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button className="btn-primary flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm">
                        <Pill className="w-4 h-4" /> {t({ es: 'Ajustar dosis', en: 'Adjust Dose' })}
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 glass-btn text-brand-dark text-sm font-semibold">
                        <AlertTriangle className="w-4 h-4" /> {t({ es: 'Marcar interacción', en: 'Flag Interaction' })}
                    </button>
                </div>
            </div>
        </div>
    )
}

function IncidentDetailModal({ incident, onClose }) {
    const { t } = useLanguage()
    const ss = SEVERITY_STYLE[incident.severity] || SEVERITY_STYLE.minor
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + ss.bg + ' ' + ss.border}>
                <div className="flex items-center gap-3">
                    <AlertTriangle className={'w-5 h-5 ' + ss.text} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(incident.type)}</h3>
                        <p className="text-[11px] text-brand-muted">{incident.date} {t({ es: 'a las', en: 'at' })} {incident.time}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ' + ss.badge}>{t(ss.label)}</span>
                    <div className="flex items-center gap-1">
                        {incident.status === 'resolved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                            <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                        )}
                        <span className="text-[10px] text-brand-muted capitalize">{t(STATUS_LABEL[incident.status])}</span>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={Calendar} label={{ es: 'Ubicación', en: 'Location' }} value={incident.location} />
                    <InfoRow icon={UserCheck} label={{ es: 'Reportó', en: 'Reporter' }} value={incident.reporter} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Respuesta inicial', en: 'Initial Response' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(incident.response)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Seguimiento', en: 'Follow-Up' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(incident.followUp)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Instrucciones de enfermería', en: 'Nursing Instructions' })}</p>
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <p className="text-sm text-blue-800 leading-relaxed">{t(incident.nursingInstructions)}</p>
                    </div>
                </div>
                <button className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm">
                    <Plus className="w-4 h-4" /> {t({ es: 'Agregar nota de seguimiento', en: 'Add Follow-up Note' })}
                </button>
            </div>
        </div>
    )
}

function SpecialistDetailModal({ specialist, resident, onClose }) {
    const { t } = useLanguage()
    const isUrgent = specialist.status === 'urgent'
    const [acknowledged, setAcknowledged] = useState(false)
    const [clarificationSent, setClarificationSent] = useState(false)
    const [showClarificationForm, setShowClarificationForm] = useState(false)
    const [clarificationText, setClarificationText] = useState('')

    const handleAcknowledge = () => {
        setAcknowledged(true)
    }

    const handleSendClarification = () => {
        if (!clarificationText.trim()) return
        setClarificationSent(true)
        setShowClarificationForm(false)
    }

    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + (isUrgent ? 'bg-red-500/10 border-red-500/20' : 'bg-white/40 hairline')}>
                <div className="flex items-center gap-3">
                    <Microscope className={'w-5 h-5 ' + (isUrgent ? 'text-red-600' : 'text-brand-accent')} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(specialist.specialist)}</h3>
                        <p className="text-[11px] text-brand-muted">{t({ es: 'Reporte de', en: 'Report for' })} {resident}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        {isUrgent ? (
                            <AlertCircle className="w-4 h-4 text-red-500" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        )}
                        <span className={'text-xs font-semibold uppercase ' + (isUrgent ? 'text-red-600' : 'text-emerald-600')}>{t(STATUS_LABEL[specialist.status])}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-brand-muted">
                        <Clock className="w-3 h-3" /> {specialist.date}
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Resumen', en: 'Summary' })}</p>
                    <p className="text-sm font-medium text-brand-dark">{t(specialist.update)}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Implicaciones clínicas', en: 'Clinical Implications' })}</p>
                    <div className="p-3 rounded-xl bg-brand-primary/5 border border-brand-primary/10">
                        <p className="text-sm text-brand-primary leading-relaxed">{t(specialist.implications)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Reporte completo', en: 'Full Report' })}</p>
                    <div className="p-4 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(specialist.fullReport)}</p>
                    </div>
                </div>

                {/* Acknowledged success banner */}
                {acknowledged && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-emerald-700">{t({ es: 'Reporte confirmado', en: 'Report acknowledged' })}</p>
                            <p className="text-[11px] text-emerald-600">{t({ es: 'Registrado a las', en: 'Logged at' })} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -- {t(specialist.specialist)} {t({ es: 'será notificado', en: 'will be notified' })}</p>
                        </div>
                    </div>
                )}

                {/* Clarification sent success banner */}
                {clarificationSent && (
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <Send className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-blue-700">{t({ es: 'Solicitud de aclaración enviada', en: 'Clarification request sent' })}</p>
                            <p className="text-[11px] text-blue-600">{t(specialist.specialist)} {t({ es: 'recibirá tu mensaje y responderá en su próxima actualización', en: 'will receive your message and respond in their next update' })}</p>
                        </div>
                    </div>
                )}

                {/* Clarification form */}
                {showClarificationForm && !clarificationSent && (
                    <div className="space-y-2" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider">{t({ es: 'Mensaje para', en: 'Message to' })} {t(specialist.specialist)}</p>
                        <textarea
                            rows={3}
                            value={clarificationText}
                            onChange={e => setClarificationText(e.target.value)}
                            className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                            placeholder={t({ es: 'Describe qué necesitas aclarar de ', en: 'Describe what you need clarified from ' }) + t(specialist.specialist) + '...'}
                            autoFocus
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={handleSendClarification}
                                disabled={!clarificationText.trim()}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <Send className="w-4 h-4" /> {t({ es: 'Enviar', en: 'Send' })}
                            </button>
                            <button
                                onClick={() => { setShowClarificationForm(false); setClarificationText('') }}
                                className="px-4 py-2 text-sm font-medium text-brand-muted glass-btn"
                            >{t({ es: 'Cancelar', en: 'Cancel' })}</button>
                        </div>
                    </div>
                )}

                {/* Action buttons */}
                {!showClarificationForm && (
                    <div className="flex gap-2">
                        <button
                            onClick={handleAcknowledge}
                            disabled={acknowledged}
                            className={'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ' + (acknowledged ? 'rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 cursor-default' : 'btn-primary')}
                        >
                            <CheckCircle2 className="w-4 h-4" /> {acknowledged ? t({ es: 'Confirmado', en: 'Acknowledged' }) : t({ es: 'Confirmar', en: 'Acknowledge' })}
                        </button>
                        <button
                            onClick={() => setShowClarificationForm(true)}
                            disabled={clarificationSent}
                            className={'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors ' + (clarificationSent ? 'bg-blue-500/10 text-blue-700 border border-blue-500/20 cursor-default' : 'glass-btn text-brand-dark')}
                        >
                            <Send className="w-4 h-4" /> {clarificationSent ? t({ es: 'Enviado', en: 'Sent' }) : t({ es: 'Solicitar aclaración', en: 'Request Clarification' })}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

function KpiDetailModal({ kpi, resident, onClose }) {
    const { t } = useLanguage()
    const [showChart, setShowChart] = useState(false)
    const isGood = kpi.label.es === 'Escalación Hospitalaria' ? kpi.value === 0 : kpi.value >= kpi.target
    const isWarn = !isGood && kpi.value >= kpi.target * 0.85
    const colorClass = isGood ? 'text-emerald-600' : isWarn ? 'text-amber-600' : 'text-red-600'
    const strokeColor = isGood ? '#059669' : isWarn ? '#d97706' : '#dc2626'
    const bgClass = isGood ? 'bg-emerald-500/10 border-emerald-500/20' : isWarn ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'

    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + bgClass}>
                <div className="flex items-center gap-3">
                    <BarChart3 className={'w-5 h-5 ' + colorClass} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(kpi.label)}</h3>
                        <p className="text-[11px] text-brand-muted">{resident}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="text-center py-4">
                    <p className={'font-display text-5xl font-bold ' + colorClass}>{kpi.value}{kpi.unit === '%' ? '%' : ''}</p>
                    <p className="text-sm text-brand-muted mt-1">{t({ es: 'Objetivo:', en: 'Target:' })} {kpi.target}{kpi.unit === '%' ? '%' : ' ' + t(UNIT_LABEL[kpi.unit] || kpi.unit)}</p>
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                        {kpi.trend === 'up' && <TrendingUp className="w-4 h-4 text-emerald-500" />}
                        {kpi.trend === 'down' && <TrendingDown className="w-4 h-4 text-red-500" />}
                        {kpi.trend === 'stable' && <Minus className="w-4 h-4 text-brand-muted" />}
                        <span className="text-xs text-brand-muted capitalize">{t({ es: 'Tendencia:', en: 'Trend:' })} {t(TREND_LABEL[kpi.trend])}</span>
                    </div>
                </div>
                {!isGood && (
                    <div className="h-2.5 bg-black/[0.06] rounded-full">
                        <div className={'h-2.5 rounded-full transition-all ' + (isWarn ? 'bg-amber-400' : 'bg-red-400')} style={{ width: Math.min(100, (kpi.value / kpi.target) * 100) + '%' }} />
                    </div>
                )}
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Detalle', en: 'Detail' })}</p>
                    <div className="p-4 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(kpi.detail)}</p>
                    </div>
                </div>

                {/* Historical Trend Toggle */}
                <button
                    onClick={() => setShowChart(v => !v)}
                    className={'w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ' + (showChart ? 'btn-primary' : 'glass-btn text-brand-dark rounded-xl')}
                >
                    <Eye className="w-4 h-4" /> {showChart ? t({ es: 'Ocultar tendencia histórica', en: 'Hide Historical Trend' }) : t({ es: 'Ver tendencia histórica', en: 'View Historical Trend' })}
                </button>

                {showChart && kpi.history && kpi.history.length > 0 && (
                    <div className="pt-2 space-y-3" style={{ animation: 'modalIn 0.2s cubic-bezier(0.32, 0.72, 0, 1)' }}>
                        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider">{t({ es: 'Tendencia histórica', en: 'Historical Trend' })}</p>
                        <div className="h-48">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={kpi.history} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={kpi.unit === '%' ? [0, 100] : ['auto', 'auto']} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} formatter={(val) => [val + (kpi.unit === '%' ? '%' : ' ' + t(UNIT_LABEL[kpi.unit] || kpi.unit)), t(kpi.label)]} />
                                    <Line type="monotone" dataKey="value" stroke={strokeColor} strokeWidth={2.5} dot={{ r: 4, fill: strokeColor }} activeDot={{ r: 6 }} name={t(kpi.label)} />
                                    {kpi.target > 0 && (
                                        <Line type="monotone" dataKey={() => kpi.target} stroke="#9ca3af" strokeWidth={1} strokeDasharray="5 5" dot={false} name={t({ es: 'Objetivo', en: 'Target' }) + ' (' + kpi.target + (kpi.unit === '%' ? '%' : '') + ')'} />
                                    )}
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex items-center justify-center gap-4 text-[10px] text-brand-muted">
                            <div className="flex items-center gap-1">
                                <div className="w-3 h-0.5 rounded" style={{ backgroundColor: strokeColor }} />
                                <span>{t({ es: 'Real', en: 'Actual' })}</span>
                            </div>
                            {kpi.target > 0 && (
                                <div className="flex items-center gap-1">
                                    <div className="w-3 h-0.5 rounded bg-gray-400 border-dashed" />
                                    <span>{t({ es: 'Objetivo', en: 'Target' })} ({kpi.target}{kpi.unit === '%' ? '%' : ''})</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

function ProfileField({ icon: Icon, label, value, valueColor }) {
    const { t } = useLanguage()
    return (
        <div className="glass-panel flex items-start gap-2.5 p-3">
            <Icon className="w-4 h-4 text-brand-muted flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{t(label)}</p>
                <p className={'text-xs font-medium mt-0.5 ' + (valueColor || 'text-brand-dark')}>{t(value)}</p>
            </div>
        </div>
    )
}

function ProfileEditModal({ profile, onClose, onSave }) {
    const { t } = useLanguage()
    // Bilingual default fields are flattened to the current language for editing;
    // saving persists a plain string for that field.
    const [form, setForm] = useState(() => {
        const base = { ...profile }
        ;['title', 'specialization', 'office', 'institution', 'education', 'certifications', 'bio'].forEach(k => {
            if (base[k] && typeof base[k] === 'object') base[k] = t(base[k])
        })
        return base
    })
    const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

    const fields = [
        { key: 'name', label: { es: 'Nombre completo', en: 'Full Name' }, type: 'text' },
        { key: 'title', label: { es: 'Título / Cargo', en: 'Title / Role' }, type: 'text' },
        { key: 'license', label: { es: 'Número de Licencia', en: 'License Number' }, type: 'text' },
        { key: 'specialization', label: { es: 'Especialización', en: 'Specialization' }, type: 'text' },
        { key: 'email', label: { es: 'Correo', en: 'Email' }, type: 'email' },
        { key: 'phone', label: { es: 'Teléfono', en: 'Phone' }, type: 'tel' },
        { key: 'office', label: { es: 'Ubicación de Oficina', en: 'Office Location' }, type: 'text' },
        { key: 'institution', label: { es: 'Institución', en: 'Institution' }, type: 'text' },
        { key: 'education', label: { es: 'Formación', en: 'Education' }, type: 'text' },
        { key: 'certifications', label: { es: 'Certificaciones', en: 'Certifications' }, type: 'text' },
        { key: 'shiftStart', label: { es: 'Inicio de Turno', en: 'Shift Start' }, type: 'time' },
        { key: 'shiftEnd', label: { es: 'Fin de Turno', en: 'Shift End' }, type: 'time' },
    ]

    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between bg-white/40">
                <div className="flex items-center gap-3">
                    <Pencil className="w-5 h-5 text-brand-accent" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t({ es: 'Editar Perfil', en: 'Edit Profile' })}</h3>
                        <p className="text-[11px] text-brand-muted">{t({ es: 'Actualiza tu información personal y profesional', en: 'Update your personal and professional information' })}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-xl hover:bg-white/50 transition-colors">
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
                    onClick={() => onSave(form)}
                    className="btn-primary flex items-center gap-2 px-5 py-2 text-sm"
                >
                    <Save className="w-4 h-4" /> {t({ es: 'Guardar cambios', en: 'Save Changes' })}
                </button>
            </div>
        </div>
    )
}
