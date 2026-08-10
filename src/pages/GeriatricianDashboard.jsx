import { useState, useEffect } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts'
import {
    UserCheck, FileText, Pill, ShieldAlert, BarChart3, Users2, Download,
    ChevronDown, Clock, CheckCircle2, AlertTriangle, X, ChevronRight,
    Activity, Calendar, AlertCircle, Info, TrendingUp, Stethoscope,
    Clipboard, Plus, Send, Eye, FlaskConical,
    CalendarDays, UserCircle, Pencil, GraduationCap, Briefcase, Building2, Globe, Phone, Mail, Save, FileDown
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import AlertsPanel from '../components/AlertsPanel'
import OverviewPanel from '../components/OverviewPanel'
import CareCyclePanel from '../components/CareCyclePanel'
import QuadrantPanel from '../components/QuadrantPanel'
import { useAlertNotifications } from '../data/notifications'
import CapturePanel from '../components/forms/CapturePanel'
import { F05 } from '../forms/f05-geriatria'



// -- PER-RESIDENT DATA --

const RESIDENTS_LIST = [
    { id: 1, name: 'Elena Rodriguez', room: '101', age: 78, admission: 'Dec 15, 2025', currentWeek: 12, lastEval: 'Mar 12, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Diabetes T2', en: 'Type 2 diabetes' }] },
    { id: 2, name: 'Carlos Mendez', room: '102', age: 82, admission: 'Jan 5, 2026', currentWeek: 8, lastEval: 'Mar 20, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Osteoartritis', en: 'Osteoarthritis' }, { es: 'Deterioro cognitivo leve', en: 'Mild cognitive impairment' }] },
    { id: 3, name: 'María Silva', room: '103', age: 85, admission: 'Nov 20, 2025', currentWeek: 15, lastEval: 'Mar 25, 2026', doctor: 'Dr. Torres', conditions: [{ es: 'Depresión', en: 'Depression' }, { es: 'Dolor crónico', en: 'Chronic pain' }] },
    { id: 4, name: 'Jorge Navarro', room: '104', age: 74, admission: 'Feb 10, 2026', currentWeek: 5, lastEval: 'Mar 18, 2026', doctor: 'Dr. Gomez', conditions: [{ es: 'Dislipidemia', en: 'Dyslipidemia' }] },
]

const RESIDENT_DATA = {
    1: {
        quadrant: [
            { dimension: { es: 'Físico', en: 'Physical' }, baseline: 45, current: 68, target: 75 },
            { dimension: { es: 'Nutricional', en: 'Nutritional' }, baseline: 55, current: 72, target: 80 },
            { dimension: { es: 'Emocional', en: 'Emotional' }, baseline: 40, current: 62, target: 70 },
            { dimension: { es: 'Clínico', en: 'Clinical' }, baseline: 60, current: 78, target: 85 },
        ],
        evolution: [
            { week: 'W1', physical: 45, nutritional: 55, emotional: 40, clinical: 60 },
            { week: 'W2', physical: 47, nutritional: 56, emotional: 42, clinical: 62 },
            { week: 'W4', physical: 52, nutritional: 60, emotional: 45, clinical: 65 },
            { week: 'W6', physical: 56, nutritional: 63, emotional: 50, clinical: 68 },
            { week: 'W8', physical: 60, nutritional: 66, emotional: 55, clinical: 72 },
            { week: 'W10', physical: 63, nutritional: 68, emotional: 58, clinical: 74 },
            { week: 'W12', physical: 68, nutritional: 72, emotional: 62, clinical: 78 },
        ],
        history: [
            { id: 1, date: 'Dec 15, 2025', event: { es: 'Ingreso -- Evaluación inicial registrada', en: 'Admission -- Baseline assessment recorded' }, type: 'intake', detail: { es: 'Valoración de ingreso completada por el Dr. Gomez. Barthel 62, GDS 10, IMC 24.8. Hipertensión controlada con Amlodipine 5mg. Diabetes manejada con Metformin 500mg.', en: 'Initial intake completed by Dr. Gomez. Barthel 62, GDS 10, BMI 24.8. Hypertension controlled with Amlodipine 5mg. Diabetes managed with Metformin 500mg.' } },
            { id: 2, date: 'Jan 10, 2026', event: { es: 'Ajuste de medicamento para hipertensión (Amlodipine de 5mg a 10mg)', en: 'Hypertension medication adjusted (Amlodipine 5mg to 10mg)' }, type: 'medication', detail: { es: 'Cifras de presión arterial constantemente por encima de 150/90 durante las semanas 2-4. Dosis aumentada a 10mg. Seguimiento en 2 semanas. La paciente tolera bien, sin efectos secundarios reportados.', en: 'BP readings consistently above 150/90 during weeks 2-4. Dose increased to 10mg. Follow-up in 2 weeks. Patient tolerating well, no side effects reported.' } },
            { id: 3, date: 'Feb 01, 2026', event: { es: 'Evaluación de fisioterapia de la semana 4 -- TUG mejoró 2s', en: 'Week 4 physiotherapy evaluation -- TUG improved 2s' }, type: 'evaluation', detail: { es: 'El tiempo de TUG disminuyó de 18s a 16s. El puntaje SPPB mejoró de 6 a 7. Los ejercicios de equilibrio muestran efecto. Se recomienda continuar la rutina actual.', en: 'TUG time decreased from 18s to 16s. SPPB score improved from 6 to 7. Balance exercises showing effect. Recommend continuation of current routine.' } },
            { id: 4, date: 'Mar 12, 2026', event: { es: 'Punto medio de la semana 8 -- Reporte clínico integral generado', en: 'Week 8 midpoint -- Integral clinical report generated' }, type: 'report', detail: { es: 'Los 4 cuadrantes muestran mejoría. Físico +23pts, Nutricional +17pts, Emocional +22pts, Clínico +18pts. Trayectoria general positiva. Reporte enviado a la familia.', en: 'All 4 quadrants showing improvement. Physical +23pts, Nutritional +17pts, Emotional +22pts, Clinical +18pts. Overall positive trajectory. Family report sent.' } },
            { id: 5, date: 'Mar 20, 2026', event: { es: 'IVU leve -- antibiótico prescrito (Ciprofloxacin 3d)', en: 'Mild UTI -- antibiotics prescribed (Ciprofloxacin 3d)' }, type: 'incident', detail: { es: 'La paciente refirió molestias urinarias. El examen de orina confirmó infección bacteriana. Se prescribió Ciprofloxacin 500mg cada 12 horas por 3 días. Los síntomas se resolvieron el 23 de marzo.', en: 'Patient reported urinary discomfort. Urinalysis confirmed bacterial infection. Ciprofloxacin 500mg BID for 3 days prescribed. Symptoms resolved by Mar 23.' } },
        ],
        medications: [
            { id: 1, name: 'Amlodipine', dose: '10mg', frequency: { es: 'Diario', en: 'Daily' }, purpose: { es: 'Hipertensión', en: 'Hypertension' }, since: 'Jan 2026', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Dosis aumentada desde 5mg el 10 de enero. Presión arterial ahora bien controlada.', en: 'Dose increased from 5mg on Jan 10. BP now well controlled.' } },
            { id: 2, name: 'Metformin', dose: '500mg', frequency: { es: '2 veces al día', en: '2x daily' }, purpose: { es: 'Diabetes T2', en: 'Type 2 diabetes' }, since: 'Dec 2025', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Niveles de glucosa dentro del rango. HbA1c 6.8% en el último control.', en: 'Glucose levels within range. HbA1c 6.8% at last check.' } },
            { id: 3, name: 'Omeprazole', dose: '20mg', frequency: { es: 'Mañana', en: 'Morning' }, purpose: { es: 'Protección gástrica', en: 'Gastric protection' }, since: 'Dec 2025', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Profiláctico. Sin molestias gastrointestinales.', en: 'Prophylactic. No GI complaints.' } },
            { id: 4, name: 'Vitamin D3', dose: '2000 IU', frequency: { es: 'Diario', en: 'Daily' }, purpose: { es: 'Salud ósea', en: 'Bone health' }, since: 'Dec 2025', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'La vitamina D estaba baja al ingreso (18 ng/mL). Revalorar en la semana 16.', en: 'Vitamin D was low at admission (18 ng/mL). Recheck at W16.' } },
            { id: 5, name: 'Paracetamol', dose: '500mg', frequency: { es: 'Según se requiera', en: 'As needed' }, purpose: { es: 'Manejo del dolor', en: 'Pain management' }, since: 'Jan 2026', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Uso promedio: 1-2 tabletas por semana. Sin datos de afectación hepática.', en: 'Average use: 1-2 tablets/week. No hepatic concerns.' } },
        ],
        risks: [
            { id: 1, risk: { es: 'Riesgo de caídas', en: 'Fall risk' }, level: 'moderate', detail: { es: 'Antecedente de 1 caída. TUG mejorando pero aún >12s. Se instalaron barras de apoyo en el baño.', en: 'History of 1 fall. TUG improving but still >12s. Bathroom grab bars installed.' }, interventions: [{ es: 'Fisioterapia 3 veces por semana', en: 'Physiotherapy 3x/week' }, { es: 'Calzado antiderrapante proporcionado', en: 'Non-slip footwear provided' }, { es: 'Luz nocturna en la habitación', en: 'Night light in room' }] },
            { id: 2, risk: { es: 'Desnutrición', en: 'Malnutrition' }, level: 'low', detail: { es: 'IMC estable en 24.1. Ingesta adecuada. Sin pérdida de peso en las últimas 4 semanas.', en: 'BMI stable at 24.1. Intake adequate. No weight loss in last 4 weeks.' }, interventions: [{ es: 'Monitoreo de peso semanal', en: 'Weekly weight monitoring' }, { es: 'Revisión mensual con nutriólogo', en: 'Monthly nutritionist review' }] },
            { id: 3, risk: { es: 'Depresión', en: 'Depression' }, level: 'moderate', detail: { es: 'GDS 8 en la última evaluación. Mejoró desde 10 al ingreso pero aún por encima del umbral clínico.', en: 'GDS 8 at last eval. Improved from 10 at intake but still above clinical threshold.' }, interventions: [{ es: 'Sesiones de psicología semanales', en: 'Weekly psychology sessions' }, { es: 'Musicoterapia grupal', en: 'Group music therapy' }, { es: 'Se fomentan actividades sociales', en: 'Social activities encouraged' }] },
            { id: 4, risk: { es: 'Polifarmacia', en: 'Polypharmacy' }, level: 'low', detail: { es: '5 medicamentos activos. Sin interacciones detectadas. Todos en dosis apropiadas.', en: '5 active medications. No interactions detected. All within appropriate dosing.' }, interventions: [{ es: 'Revisión trimestral de medicamentos', en: 'Quarterly medication review' }, { es: 'Tamizaje de interacciones farmacológicas', en: 'Drug interaction screening' }] },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, lastUpdate: 'Mar 28, 2026', status: 'current', summary: { es: 'TUG mejoró de 18s a 14s. Puntaje SPPB 8/12. Buen avance en ejercicios de equilibrio.', en: 'TUG improved from 18s to 14s. SPPB score 8/12. Good progress on balance exercises.' }, fullReport: { es: 'Elena ha tenido un avance excelente en su programa de movilidad. El tiempo de TUG disminuyó de 18s al ingreso a 14s en la semana 12. El puntaje SPPB mejoró de 6 a 8/12. Ahora puede mantener la postura en tándem durante 8 segundos (antes 3s). Los ejercicios de equilibrio muestran mejoría constante. Se recomienda continuar la rutina actual con incremento gradual de intensidad. El riesgo de caídas se mantiene moderado por la edad, pero con tendencia a la baja.', en: 'Elena has made excellent progress in her mobility program. TUG time decreased from 18s at intake to 14s at W12. SPPB score improved from 6 to 8/12. She is now able to perform tandem stance for 8 seconds (up from 3s). Balance exercises are showing consistent improvement. Recommend continuing current routine with gradual intensity increase. Fall risk remains moderate due to age but trending downward.' } },
            { id: 2, specialist: { es: 'Nutriólogo', en: 'Nutritionist' }, lastUpdate: 'Mar 25, 2026', status: 'current', summary: { es: 'IMC estable en 24.1. Apetito mejorado. Adherencia a comidas 88%. Sin conflictos dietéticos.', en: 'BMI stable at 24.1. Appetite improved. Meal adherence 88%. No dietary conflicts.' }, fullReport: { es: 'Peso: 64.2kg (estable). IMC: 24.1. Adherencia a comidas del 88%, arriba del 75% al ingreso. Elena ahora desayuna de forma constante. Ingesta de proteína adecuada en 1.2g/kg/día. Continúa la suplementación con vitamina D. Glucosa en sangre bien controlada con la dieta actual y Metformin. Sin alergias ni intolerancias alimentarias. Se recomienda mantener el plan de alimentación actual.', en: 'Weight: 64.2kg (stable). BMI: 24.1. Meal adherence at 88%, up from 75% at intake. Elena now eats breakfast consistently. Protein intake adequate at 1.2g/kg/day. Vitamin D supplementation continues. Blood glucose well controlled with current diet and Metformin. No food allergies or intolerances noted. Recommend maintaining current meal plan.' } },
            { id: 3, specialist: { es: 'Psicólogo', en: 'Psychologist' }, lastUpdate: 'Mar 15, 2026', status: 'overdue', summary: { es: 'GDS 8 (mejoró desde 10 al ingreso). WHOQOL muestra mejoría en el dominio social.', en: 'GDS 8 (improved from 10 at intake). WHOQOL shows improvement in social domain.' }, fullReport: { es: 'El GDS disminuyó de 10 a 8 a lo largo de 12 semanas. Aunque mejoró, el puntaje permanece por encima del umbral clínico de 5. Elena refiere mejor estado de ánimo desde que inició la musicoterapia grupal. El puntaje del dominio social del WHOQOL-BREF mejoró de 45 a 62. Ha entablado amistad con otras 3 residentes. La calidad del sueño mejoró, pero persiste insomnio ocasional. Se recomienda continuar las sesiones semanales y evaluar antidepresivo si el GDS no mejora más para la semana 16.', en: 'GDS decreased from 10 to 8 over 12 weeks. While improved, score remains above the clinical threshold of 5. Elena reports improved mood since starting group music therapy. WHOQOL-BREF social domain score improved from 45 to 62. She has formed friendships with 3 other residents. Sleep quality improved but occasional insomnia persists. Recommend continued weekly sessions and evaluation of antidepressant if GDS does not improve further by W16.' } },
            { id: 4, specialist: { es: 'Médico familiar', en: 'Family Doctor' }, lastUpdate: 'Mar 30, 2026', status: 'current', summary: { es: 'Presión arterial bien controlada tras el ajuste de dosis. Glucosa dentro del rango. IVU resuelta.', en: 'BP well controlled post dose adjustment. Glucose within range. UTI resolved.' }, fullReport: { es: 'Presión arterial: 132/82 (bien controlada tras el aumento de dosis de Amlodipine). Glucosa en ayuno: 112 mg/dL. HbA1c: 6.8%. La IVU del 20 de marzo se resolvió por completo tras un ciclo de 3 días de Ciprofloxacin. Examen de orina sin alteraciones en el seguimiento. Sin nuevas molestias. Próxima revisión programada para la semana 14. Considerar reducción del medicamento antihipertensivo si las cifras permanecen por debajo de 130/80 durante 4 semanas consecutivas.', en: 'Blood pressure: 132/82 (well controlled post Amlodipine dose increase). Fasting glucose: 112 mg/dL. HbA1c: 6.8%. UTI from Mar 20 fully resolved after 3-day Ciprofloxacin course. Urinalysis clear on follow-up. No new complaints. Next review scheduled for W14. Consider BP medication reduction if readings remain below 130/80 for 4 consecutive weeks.' } },
        ],
    },
    2: {
        quadrant: [
            { dimension: { es: 'Físico', en: 'Physical' }, baseline: 50, current: 55, target: 70 },
            { dimension: { es: 'Nutricional', en: 'Nutritional' }, baseline: 60, current: 68, target: 75 },
            { dimension: { es: 'Emocional', en: 'Emotional' }, baseline: 55, current: 60, target: 72 },
            { dimension: { es: 'Clínico', en: 'Clinical' }, baseline: 58, current: 65, target: 78 },
        ],
        evolution: [
            { week: 'W1', physical: 50, nutritional: 60, emotional: 55, clinical: 58 },
            { week: 'W2', physical: 51, nutritional: 61, emotional: 55, clinical: 59 },
            { week: 'W4', physical: 52, nutritional: 63, emotional: 56, clinical: 61 },
            { week: 'W6', physical: 53, nutritional: 65, emotional: 58, clinical: 63 },
            { week: 'W8', physical: 55, nutritional: 68, emotional: 60, clinical: 65 },
        ],
        history: [
            { id: 1, date: 'Jan 5, 2026', event: { es: 'Ingreso -- Evaluación inicial registrada', en: 'Admission -- Baseline assessment recorded' }, type: 'intake', detail: { es: 'Barthel 66, GDS 8, IMC 25.2. Osteoartritis en ambas rodillas. Deterioro cognitivo leve (MMSE 24/30).', en: 'Barthel 66, GDS 8, BMI 25.2. Osteoarthritis in both knees. Mild cognitive impairment (MMSE 24/30).' } },
            { id: 2, date: 'Feb 5, 2026', event: { es: 'Evaluación de la semana 4 -- Movilidad con ligero deterioro', en: 'Week 4 eval -- Mobility slightly declined' }, type: 'evaluation', detail: { es: 'Barthel bajó a 64. Aumentó el dolor de rodilla. El fisioterapeuta ajustó la rutina de ejercicios.', en: 'Barthel dropped to 64. Knee pain increased. Physiotherapist adjusted exercise routine.' } },
            { id: 3, date: 'Mar 20, 2026', event: { es: 'Punto medio de la semana 8 -- Resultados mixtos', en: 'Week 8 midpoint -- Mixed results' }, type: 'report', detail: { es: 'Dominio físico rezagado. Nutricional y clínico estables. Barthel se recuperó a 66. Tamizaje cognitivo estable.', en: 'Physical domain lagging. Nutritional and clinical stable. Barthel recovered to 66. Cognitive screening stable.' } },
        ],
        medications: [
            { id: 1, name: 'Ibuprofen', dose: '400mg', frequency: { es: 'Según se requiera', en: 'As needed' }, purpose: { es: 'Dolor por osteoartritis', en: 'Osteoarthritis pain' }, since: 'Jan 2026', status: 'active', interactions: { es: 'Vigilar con medicamentos gástricos', en: 'Monitor with gastric meds' }, notes: { es: 'Máximo 3 veces al día. Uso promedio 1-2 veces.', en: 'Max 3x/day. Average use 1-2x.' } },
            { id: 2, name: 'Omeprazole', dose: '20mg', frequency: { es: 'Mañana', en: 'Morning' }, purpose: { es: 'Protección gástrica', en: 'Gastric protection' }, since: 'Jan 2026', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Requerido por el uso de AINE.', en: 'Required due to NSAID use.' } },
            { id: 3, name: 'Donepezil', dose: '5mg', frequency: { es: 'Noche', en: 'Evening' }, purpose: { es: 'Apoyo cognitivo', en: 'Cognitive support' }, since: 'Jan 2026', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Para deterioro cognitivo leve. MMSE estable en 24.', en: 'For mild cognitive impairment. MMSE stable at 24.' } },
        ],
        risks: [
            { id: 1, risk: { es: 'Riesgo de caídas', en: 'Fall risk' }, level: 'high', detail: { es: 'La osteoartritis limita la movilidad. Barthel bajó y luego se recuperó. Requiere vigilancia estrecha.', en: 'Osteoarthritis limits mobility. Barthel declined then recovered. Requires close monitoring.' }, interventions: [{ es: 'Fisioterapia 4 veces por semana', en: 'Physiotherapy 4x/week' }, { es: 'Auxiliar de marcha proporcionado', en: 'Walking aid provided' }, { es: 'Evaluación de riesgos en la habitación', en: 'Room hazard assessment' }] },
            { id: 2, risk: { es: 'Deterioro cognitivo', en: 'Cognitive decline' }, level: 'moderate', detail: { es: 'MMSE 24/30. Estable pero en riesgo. Se inició Donepezil.', en: 'MMSE 24/30. Stable but at risk. Donepezil started.' }, interventions: [{ es: 'Ejercicios cognitivos diarios', en: 'Daily cognitive exercises' }, { es: 'Reevaluación neuropsicológica en la semana 12', en: 'Neuropsych reassessment at W12' }, { es: 'Educación a la familia', en: 'Family education' }] },
            { id: 3, risk: { es: 'Desnutrición', en: 'Malnutrition' }, level: 'low', detail: { es: 'IMC 25.2. Come bien. Sin pérdida de peso.', en: 'BMI 25.2. Eating well. No weight loss.' }, interventions: [{ es: 'Control de peso mensual', en: 'Monthly weight check' }] },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, lastUpdate: 'Mar 28, 2026', status: 'current', summary: { es: 'TUG 16s. SPPB 6/12. El dolor de rodilla limita el avance. Rutina adaptada.', en: 'TUG 16s. SPPB 6/12. Knee pain limiting progress. Routine adapted.' }, fullReport: { es: 'Carlos tiene dificultad con los ejercicios estándar de miembros inferiores debido a osteoartritis bilateral de rodilla. Tiempo de TUG: 16s (sin mejoría respecto a la basal). SPPB: 6/12. Rutina adaptada enfocada en fortalecimiento sentado e hidroterapia. El manejo del dolor es esencial para lograr avances en movilidad.', en: 'Carlos has difficulty with standard lower-limb exercises due to bilateral knee osteoarthritis. TUG time: 16s (no improvement from baseline). SPPB: 6/12. Adapted routine focusing on seated strengthening and aquatherapy. Pain management essential for mobility gains.' } },
            { id: 2, specialist: { es: 'Nutriólogo', en: 'Nutritionist' }, lastUpdate: 'Mar 26, 2026', status: 'current', summary: { es: 'IMC 25.2. Adherencia 85%. Dieta antiinflamatoria introducida.', en: 'BMI 25.2. Adherence 85%. Anti-inflammatory diet introduced.' }, fullReport: { es: 'Peso estable. Se introdujeron modificaciones dietéticas antiinflamatorias para apoyar el manejo de la artritis. Se recomienda suplementación con omega-3. Adherencia del 85%.', en: 'Weight stable. Anti-inflammatory dietary modifications introduced to support arthritis management. Omega-3 supplementation recommended. Adherence at 85%.' } },
            { id: 3, specialist: { es: 'Psicólogo', en: 'Psychologist' }, lastUpdate: 'Mar 22, 2026', status: 'current', summary: { es: 'GDS 8. Estado de ánimo estable. Frustración por movilidad notada.', en: 'GDS 8. Mood stable. Frustration over mobility noted.' }, fullReport: { es: 'Carlos expresa frustración por la movilidad limitada y la dependencia del auxiliar de marcha. GDS 8, estable. Se discutieron estrategias de afrontamiento. Se recomienda continuar sesiones quincenales.', en: 'Carlos expresses frustration about limited mobility and dependence on walking aid. GDS 8, stable. Coping strategies discussed. Recommend continued bi-weekly sessions.' } },
            { id: 4, specialist: { es: 'Médico familiar', en: 'Family Doctor' }, lastUpdate: 'Mar 30, 2026', status: 'current', summary: { es: 'MMSE 24 estable. Inflamación articular controlada. Sin problemas agudos.', en: 'MMSE 24 stable. Joint inflammation managed. No acute issues.' }, fullReport: { es: 'MMSE 24/30 estable desde el ingreso. Sin problemas médicos agudos. Uso de Ibuprofen dentro de límites aceptables. Se recomienda continuar Donepezil. Próximo tamizaje cognitivo en la semana 12.', en: 'MMSE 24/30 stable since admission. No acute medical issues. Ibuprofen use within acceptable limits. Recommend continued Donepezil. Next cognitive screen at W12.' } },
        ],
    },
    3: {
        quadrant: [
            { dimension: { es: 'Físico', en: 'Physical' }, baseline: 42, current: 50, target: 65 },
            { dimension: { es: 'Nutricional', en: 'Nutritional' }, baseline: 48, current: 55, target: 70 },
            { dimension: { es: 'Emocional', en: 'Emotional' }, baseline: 30, current: 35, target: 60 },
            { dimension: { es: 'Clínico', en: 'Clinical' }, baseline: 50, current: 58, target: 72 },
        ],
        evolution: [
            { week: 'W1', physical: 42, nutritional: 48, emotional: 30, clinical: 50 },
            { week: 'W4', physical: 44, nutritional: 50, emotional: 32, clinical: 52 },
            { week: 'W8', physical: 46, nutritional: 52, emotional: 33, clinical: 54 },
            { week: 'W12', physical: 48, nutritional: 54, emotional: 34, clinical: 56 },
            { week: 'W15', physical: 50, nutritional: 55, emotional: 35, clinical: 58 },
        ],
        history: [
            { id: 1, date: 'Nov 20, 2025', event: { es: 'Ingreso -- Perfil psicológico de alto riesgo', en: 'Admission -- High-risk psychological profile' }, type: 'intake', detail: { es: 'GDS 14 (depresión grave). Dolor crónico. Barthel 58. Referida del hospital tras recuperación de fractura de cadera.', en: 'GDS 14 (severe depression). Chronic pain. Barthel 58. Referred from hospital post hip fracture recovery.' } },
            { id: 2, date: 'Dec 10, 2025', event: { es: 'Inicio de antidepresivo (Sertraline 50mg)', en: 'Antidepressant started (Sertraline 50mg)' }, type: 'medication', detail: { es: 'El GDS permaneció en 13 después de 3 semanas. Se inició Sertraline. Sesiones de psicología aumentadas a 2 veces por semana.', en: 'GDS remained at 13 after 3 weeks. Sertraline initiated. Psychology sessions increased to 2x/week.' } },
            { id: 3, date: 'Feb 15, 2026', event: { es: 'GDS mejoró a 10 -- aún por encima del umbral', en: 'GDS improved to 10 -- still above threshold' }, type: 'evaluation', detail: { es: 'Mejoría lenta pero constante. Manejo del dolor ajustado. Participación social mínima.', en: 'Slow but steady improvement. Pain management adjusted. Social engagement minimal.' } },
            { id: 4, date: 'Mar 25, 2026', event: { es: 'GDS empeoró a 12 -- referencia urgente a psicología', en: 'GDS worsened to 12 -- urgent psych referral' }, type: 'incident', detail: { es: 'Tras un periodo de mejoría, el GDS volvió a subir. La paciente refiere sentirse aislada. Sueño alterado. Apetito disminuido. Se programó sesión de psicología urgente.', en: 'After a period of improvement, GDS has risen again. Patient reports feeling isolated. Sleep disrupted. Appetite decreased. Urgent psychology session scheduled.' } },
        ],
        medications: [
            { id: 1, name: 'Sertraline', dose: '50mg', frequency: { es: 'Mañana', en: 'Morning' }, purpose: { es: 'Depresión', en: 'Depression' }, since: 'Dec 2025', status: 'active', interactions: { es: 'Vigilar con Tramadol', en: 'Monitor with Tramadol' }, notes: { es: 'El GDS mejoró de 14 a 10 y luego empeoró a 12. Se considera aumento de dosis.', en: 'GDS improved from 14 to 10, then worsened to 12. Dose increase under consideration.' } },
            { id: 2, name: 'Tramadol', dose: '50mg', frequency: { es: 'Según se requiera', en: 'As needed' }, purpose: { es: 'Dolor crónico', en: 'Chronic pain' }, since: 'Nov 2025', status: 'active', interactions: { es: 'Riesgo de serotonina con Sertraline', en: 'Serotonin risk with Sertraline' }, notes: { es: 'Máximo 2 veces al día. Uso promedio 1 vez. Vigilar síndrome serotoninérgico.', en: 'Max 2x daily. Average use 1x. Monitor for serotonin syndrome.' } },
            { id: 3, name: 'Calcium + Vit D', dose: '600mg/800IU', frequency: { es: 'Diario', en: 'Daily' }, purpose: { es: 'Salud ósea', en: 'Bone health' }, since: 'Nov 2025', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Suplementación tras fractura de cadera.', en: 'Post hip fracture supplementation.' } },
        ],
        risks: [
            { id: 1, risk: { es: 'Depresión', en: 'Depression' }, level: 'high', detail: { es: 'El GDS empeoró de 10 a 12. Sertraline podría requerir aumento de dosis. Revisión psicológica urgente.', en: 'GDS worsened from 10 to 12. Sertraline may need dose increase. Urgent psych review.' }, interventions: [{ es: 'Sesión de psicología urgente', en: 'Urgent psychology session' }, { es: 'Revisión de medicamentos', en: 'Medication review' }, { es: 'Monitoreo diario del estado de ánimo', en: 'Daily mood monitoring' }] },
            { id: 2, risk: { es: 'Riesgo de caídas', en: 'Fall risk' }, level: 'high', detail: { es: 'Antecedente de fractura de cadera. Barthel 58. Movilidad limitada.', en: 'History of hip fracture. Barthel 58. Limited mobility.' }, interventions: [{ es: 'Fisioterapia 3 veces por semana', en: 'Physiotherapy 3x/week' }, { es: 'Deambulación supervisada', en: 'Supervised ambulation' }, { es: 'Protector de cadera', en: 'Hip protector' }] },
            { id: 3, risk: { es: 'Interacción farmacológica', en: 'Drug interaction' }, level: 'moderate', detail: { es: 'Sertraline + Tramadol -- riesgo de síndrome serotoninérgico. Se requiere vigilancia estrecha.', en: 'Sertraline + Tramadol -- serotonin syndrome risk. Close monitoring required.' }, interventions: [{ es: 'Revisión semanal de síntomas serotoninérgicos', en: 'Weekly serotonin symptom check' }, { es: 'Revisión de manejo alterno del dolor', en: 'Alternative pain management review' }] },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Psicólogo', en: 'Psychologist' }, lastUpdate: 'Mar 25, 2026', status: 'current', summary: { es: 'GDS empeoró a 12. Se requiere revisión urgente. Preocupa el aislamiento.', en: 'GDS worsened to 12. Urgent review needed. Isolation concerns.' }, fullReport: { es: 'El GDS de María ha aumentado de 10 a 12 en las últimas 3 semanas. Refiere sentirse cada vez más aislada y se ha retirado de las actividades grupales. Sueño alterado (promedio de 4-5 horas). Apetito disminuido. Se recomienda revisión urgente de medicamentos y aumentar la frecuencia de sesiones.', en: 'Maria GDS has increased from 10 to 12 over the past 3 weeks. She reports feeling increasingly isolated and has withdrawn from group activities. Sleep disrupted (averaging 4-5 hours). Appetite decreased. Recommend urgent medication review and increased session frequency.' } },
            { id: 2, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, lastUpdate: 'Mar 20, 2026', status: 'current', summary: { es: 'Avance limitado por dolor y baja motivación. TUG 22s.', en: 'Limited progress due to pain and low motivation. TUG 22s.' }, fullReport: { es: 'El avance en la movilidad de María se ve limitado por el dolor crónico y la depresión. TUG 22s, mejoría mínima. Con frecuencia rechaza las sesiones de fisioterapia. Es esencial revisar el manejo del dolor antes de que la movilidad pueda mejorar.', en: 'Maria mobility progress is hampered by chronic pain and depression. TUG 22s, minimal improvement. She frequently declines physio sessions. Pain management review essential before mobility can improve.' } },
            { id: 3, specialist: { es: 'Médico familiar', en: 'Family Doctor' }, lastUpdate: 'Mar 28, 2026', status: 'current', summary: { es: 'Interacción Tramadol + Sertraline vigilada. Se considera ajuste de dosis.', en: 'Tramadol + Sertraline interaction monitored. Considering dose adjustment.' }, fullReport: { es: 'No se observan síntomas de síndrome serotoninérgico. El dolor sigue siendo un problema importante. Se considera aumentar la dosis de Sertraline a 75mg. Se coordinará con el psicólogo. Estudios de laboratorio normales.', en: 'No serotonin syndrome symptoms observed. Pain remains a significant issue. Considering Sertraline dose increase to 75mg. Will coordinate with psychologist. Blood work normal.' } },
        ],
    },
    4: {
        quadrant: [
            { dimension: { es: 'Físico', en: 'Physical' }, baseline: 60, current: 66, target: 78 },
            { dimension: { es: 'Nutricional', en: 'Nutritional' }, baseline: 50, current: 62, target: 75 },
            { dimension: { es: 'Emocional', en: 'Emotional' }, baseline: 65, current: 70, target: 80 },
            { dimension: { es: 'Clínico', en: 'Clinical' }, baseline: 62, current: 68, target: 82 },
        ],
        evolution: [
            { week: 'W1', physical: 60, nutritional: 50, emotional: 65, clinical: 62 },
            { week: 'W2', physical: 61, nutritional: 53, emotional: 66, clinical: 63 },
            { week: 'W4', physical: 64, nutritional: 58, emotional: 68, clinical: 66 },
            { week: 'W5', physical: 66, nutritional: 62, emotional: 70, clinical: 68 },
        ],
        history: [
            { id: 1, date: 'Feb 10, 2026', event: { es: 'Ingreso -- Buena basal, enfoque dietético', en: 'Admission -- Good baseline, dietary focus' }, type: 'intake', detail: { es: 'Barthel 72. GDS 5. IMC 28.4 (sobrepeso). Objetivo principal: control de peso y reducción del riesgo cardiovascular.', en: 'Barthel 72. GDS 5. BMI 28.4 (overweight). Primary goal: weight management and cardiovascular risk reduction.' } },
            { id: 2, date: 'Mar 1, 2026', event: { es: 'Plan de alimentación iniciado -- meta de 1800 kcal', en: 'Diet plan initiated -- 1800 kcal target' }, type: 'evaluation', detail: { es: 'El nutriólogo diseñó una dieta estilo mediterráneo saludable para el corazón. Meta calórica: 1800 kcal/día. Jorge es cooperador y está motivado.', en: 'Nutritionist designed a heart-healthy Mediterranean-style diet. Caloric target: 1800 kcal/day. Jorge is cooperative and motivated.' } },
            { id: 3, date: 'Mar 18, 2026', event: { es: 'Semana 5 -- Peso disminuido 1.2kg, lípidos mejorando', en: 'Week 5 -- Weight down 1.2kg, lipids improving' }, type: 'report', detail: { es: 'Peso de 86.2kg a 85.0kg. Colesterol total disminuyó de 242 a 218. LDL de 156 a 138. Excelente adherencia dietética del 92%.', en: 'Weight from 86.2kg to 85.0kg. Total cholesterol decreased from 242 to 218. LDL from 156 to 138. Excellent dietary adherence at 92%.' } },
        ],
        medications: [
            { id: 1, name: 'Atorvastatin', dose: '20mg', frequency: { es: 'Noche', en: 'Evening' }, purpose: { es: 'Dislipidemia', en: 'Dyslipidemia' }, since: 'Feb 2026', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Colesterol con tendencia a la baja. Revalorar en la semana 8.', en: 'Cholesterol trending down. Recheck at W8.' } },
            { id: 2, name: 'Aspirin', dose: '100mg', frequency: { es: 'Mañana', en: 'Morning' }, purpose: { es: 'Prevención cardiovascular', en: 'Cardiovascular prevention' }, since: 'Feb 2026', status: 'active', interactions: { es: 'Ninguna detectada', en: 'None detected' }, notes: { es: 'Profiláctico a dosis baja.', en: 'Low-dose prophylactic.' } },
        ],
        risks: [
            { id: 1, risk: { es: 'Cardiovascular', en: 'Cardiovascular' }, level: 'moderate', detail: { es: 'Dislipidemia. IMC 28.4. Antecedente familiar de enfermedad cardiovascular.', en: 'Dyslipidemia. BMI 28.4. Family history of CVD.' }, interventions: [{ es: 'Control dietético', en: 'Diet management' }, { es: 'Perfiles de lípidos regulares', en: 'Regular lipid panels' }, { es: 'Programa de ejercicio', en: 'Exercise program' }] },
            { id: 2, risk: { es: 'Desnutrición', en: 'Malnutrition' }, level: 'low', detail: { es: 'Sobrepeso pero bien nutrido. Restricción calórica en marcha.', en: 'Overweight but well-nourished. Caloric restriction in place.' }, interventions: [{ es: 'Supervisión del nutriólogo', en: 'Nutritionist oversight' }, { es: 'Registro de calorías', en: 'Calorie tracking' }] },
        ],
        specialists: [
            { id: 1, specialist: { es: 'Nutriólogo', en: 'Nutritionist' }, lastUpdate: 'Mar 28, 2026', status: 'current', summary: { es: 'Excelente adherencia 92%. Peso con tendencia a la baja. El plan de alimentación funciona.', en: 'Excellent adherence 92%. Weight trending down. Diet plan working.' }, fullReport: { es: 'Jorge ha sido el residente más apegado a las recomendaciones dietéticas. Bajó 1.2kg en 5 semanas. Ingesta calórica promedio de 1820 kcal/día. Dieta mediterránea bien aceptada. Colesterol mejorando. Se planea continuar y reevaluar en la semana 8.', en: 'Jorge has been the most compliant resident with dietary recommendations. Weight down 1.2kg in 5 weeks. Caloric intake averaging 1820 kcal/day. Mediterranean diet well accepted. Cholesterol improving. Plan to continue and reassess at W8.' } },
            { id: 2, specialist: { es: 'Fisioterapeuta', en: 'Physiotherapist' }, lastUpdate: 'Mar 25, 2026', status: 'current', summary: { es: 'Buena movilidad. Programa de ejercicio cardiovascular en marcha.', en: 'Good mobility. Cardiovascular exercise program in place.' }, fullReport: { es: 'Jorge participa activamente en las sesiones de ejercicio. Programa de caminata de 30 minutos 5 veces por semana. TUG 11s (bueno). SPPB 10/12. El enfoque es la condición cardiovascular más que la rehabilitación.', en: 'Jorge participates actively in exercise sessions. 30-min walking program 5x/week. TUG 11s (good). SPPB 10/12. Focus is on cardiovascular fitness rather than rehabilitation.' } },
            { id: 3, specialist: { es: 'Médico familiar', en: 'Family Doctor' }, lastUpdate: 'Mar 18, 2026', status: 'current', summary: { es: 'Lípidos mejorando. Sin problemas agudos. Próximos estudios de laboratorio en la semana 8.', en: 'Lipids improving. No acute issues. Next blood work at W8.' }, fullReport: { es: 'Colesterol total disminuyó de 242 a 218. LDL de 156 a 138. HDL estable en 48. Atorvastatin bien tolerado, sin molestias musculares. Presión arterial 128/78. Próximo perfil de lípidos programado para la semana 8.', en: 'Total cholesterol down from 242 to 218. LDL from 156 to 138. HDL stable at 48. Atorvastatin well tolerated, no muscle complaints. BP 128/78. Next lipid panel scheduled at W8.' } },
        ],
    },
}

// -- PROFILE DATA --
const PROFILE_STORAGE_KEY = 'longevai-geriatrician-profile'

const DEFAULT_PROFILE = {
    name: 'Dr. Sofia Navarro',
    title: 'Geriatra -- Especialista Clínica',
    license: 'MED-3291-GER',
    specialization: 'Medicina geriátrica, evaluaciones clínicas integrales y reportes de ciclo',
    email: 's.navarro@amatistalife.com',
    phone: '+34 611 456 789',
    office: 'Edificio A, Oficina 305',
    institution: 'Amatista Life -- Centro LongevAi',
    education: 'Médica Cirujana, Medicina Interna y Geriatría (Universidad de Barcelona)',
    certifications: 'Geriatra certificada por consejo, especialista en riesgo por polifarmacia',
    bio: 'Especialista en valoración geriátrica integral y evaluación clínica basada en ciclos de 16 semanas. Más de 15 años sintetizando datos de múltiples especialistas en retratos clínicos accionables que guían las decisiones de cuidado y la comunicación con las familias.',
    shiftStart: '08:00',
    shiftEnd: '16:00',
    yearsExperience: 15,
    residentsManaged: 4,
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

// -- GERIATRICIAN-SPECIFIC ALERTS --
const GERI_ALERTS = [
    { id: 1, severity: 'critical', area: { es: 'Psicológico', en: 'Psychological' }, message: { es: 'María Silva: GDS empeoró a 12 -- se requiere revisión urgente de medicamentos', en: 'Maria Silva: GDS worsened to 12 -- urgent medication review needed' }, time: { es: 'hace 2 h', en: '2h ago' }, resident: 'María Silva' },
    { id: 2, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Carlos Mendez: Índice de Barthel estancado en la semana 8 -- se recomienda ajuste del plan de fisioterapia', en: 'Carlos Mendez: Barthel Index stagnant at W8 -- physio plan adjustment recommended' }, time: { es: 'hace 1 d', en: '1d ago' }, resident: 'Carlos Mendez' },
    { id: 3, severity: 'warning', area: { es: 'Farmacológico', en: 'Pharmacological' }, message: { es: 'María Silva: interacción Sertraline + Tramadol -- monitoreo de serotonina activo', en: 'Maria Silva: Sertraline + Tramadol interaction -- serotonin monitoring active' }, time: { es: 'hace 2 d', en: '2d ago' }, resident: 'María Silva' },
    { id: 4, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: 'Elena Rodriguez: evaluación de la semana 12 completa -- en camino para el egreso en la semana 16', en: 'Elena Rodriguez: Week 12 eval complete -- on track for W16 graduation' }, time: { es: 'hace 3 d', en: '3d ago' }, resident: 'Elena Rodriguez' },
    { id: 5, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: 'Jorge Navarro: colesterol mejoró 10% -- plan de alimentación efectivo', en: 'Jorge Navarro: Cholesterol improved 10% -- diet plan effective' }, time: { es: 'hace 3 d', en: '3d ago' }, resident: 'Jorge Navarro' },
]

// -- STYLE CONFIG --
const RISK_LEVEL = {
    high: { label: { es: 'Alto', en: 'High' }, color: 'text-red-700', bg: 'bg-red-500/10', border: 'border-red-500/20', badge: 'bg-red-500/10 text-red-700 border border-red-500/20' },
    moderate: { label: { es: 'Moderado', en: 'Moderate' }, color: 'text-amber-700', bg: 'bg-amber-500/10', border: 'border-amber-500/20', badge: 'bg-amber-500/10 text-amber-700 border border-amber-500/20' },
    low: { label: { es: 'Bajo', en: 'Low' }, color: 'text-emerald-700', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', badge: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' },
}

const HISTORY_TYPE_STYLE = {
    intake: { dot: 'border-brand-primary bg-brand-primary/20' },
    medication: { dot: 'border-blue-400 bg-blue-100' },
    evaluation: { dot: 'border-emerald-400 bg-emerald-100' },
    report: { dot: 'border-brand-accent bg-brand-accent/20' },
    incident: { dot: 'border-red-400 bg-red-100' },
}

const HISTORY_TYPE_LABEL = {
    intake: { es: 'Ingreso', en: 'Intake' },
    medication: { es: 'Cambio de medicamento', en: 'Medication Change' },
    evaluation: { es: 'Evaluación', en: 'Evaluation' },
    report: { es: 'Reporte', en: 'Report' },
    incident: { es: 'Incidente', en: 'Incident' },
}

const MED_STATUS_LABEL = {
    active: { es: 'Activo', en: 'Active' },
}

const SPECIALIST_STATUS_LABEL = {
    current: { es: 'Al día', en: 'Current' },
    overdue: { es: 'Atrasado', en: 'Overdue' },
}

// -- MAIN COMPONENT --
export default function GeriatricianDashboard() {
  const { t, lang } = useLanguage()
    const [activeSection, setActiveSection] = useState('overview')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS_LIST[0])
    const [selectedHistoryItem, setSelectedHistoryItem] = useState(null)
    const [selectedMedication, setSelectedMedication] = useState(null)
    const [selectedRisk, setSelectedRisk] = useState(null)
    const [selectedSpecialist, setSelectedSpecialist] = useState(null)
    const [reportModal, setReportModal] = useState(null)
    const [profile, setProfile] = useState(() => loadProfile())
    const [editingProfile, setEditingProfile] = useState(false)
    const [recommendations, setRecommendations] = useState('')

    const data = RESIDENT_DATA[selectedResident.id]
    const highRisks = data.risks.filter(r => r.level === 'high').length
    const overdueSpecialists = data.specialists.filter(s => s.status === 'overdue').length
    const quadrantData = data.quadrant.map(q => ({ ...q, dimension: t(q.dimension) }))
    const alertNotifs = useAlertNotifications(flags.api.alerts && !flags.demoMode)
    const notifications = (flags.api.alerts && !flags.demoMode)
        ? alertNotifs
        : GERI_ALERTS.map(a => ({ ...a, area: t(a.area), message: t(a.message), time: t(a.time) }))

    return (
        <DashboardShell
            roleId="geriatrician"
            roleTag={t({ es: 'Geriatra -- Especialista Clínica', en: 'Geriatrician -- Clinical Specialist' })}
            title={t({ es: 'Reporte Clínico Integral de 16 Semanas', en: '16-Week Integral Clinical Report' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={notifications}
        >
            {/* Date Bar */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-accent" />
                    <span className="text-sm font-semibold text-brand-dark">{new Date().toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <button
                    onClick={() => setActiveSection('profile')}
                    className="flex items-center gap-1.5 px-2.5 py-1 glass-btn rounded-xl"
                >
                    <div className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center">
                        <UserCircle className="w-3.5 h-3.5 text-brand-primary" />
                    </div>
                    <span className="text-[11px] font-medium text-brand-dark hidden sm:inline">{profile.name.split(' ').slice(0, 2).join(' ')}</span>
                </button>
            </div>

            {/* Resident Selector -- always visible */}
            <div className="glass-card p-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-brand-accent" />
                        <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Residente:', en: 'Resident:' })}</span>
                    </div>
                    <div className="relative">
                        <select
                            value={selectedResident.id}
                            onChange={e => setSelectedResident(RESIDENTS_LIST.find(r => r.id === Number(e.target.value)))}
                            className="appearance-none glass-input px-4 py-2 pr-8 text-sm font-medium text-brand-dark focus:outline-none"
                        >
                            {RESIDENTS_LIST.map(r => (
                                <option key={r.id} value={r.id}>{r.name} (Rm {r.room})</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                        <span>{t({ es: 'Edad:', en: 'Age:' })} <strong className="text-brand-dark">{selectedResident.age}</strong></span>
                        <span>{t({ es: 'Semana:', en: 'Week:' })} <strong className="text-brand-dark">{selectedResident.currentWeek}/16</strong></span>
                        <span>{t({ es: 'Última Eval:', en: 'Last Eval:' })} <strong className="text-brand-dark">{selectedResident.lastEval}</strong></span>
                    </div>
                    <div className="ml-auto flex items-center gap-1.5">
                        <div className="bg-black/[0.06] rounded-full h-2 w-32">
                            <div className="bg-brand-primary h-2 rounded-full transition-all" style={{ width: (selectedResident.currentWeek / 16 * 100) + '%' }} />
                        </div>
                        <span className="text-[11px] font-semibold text-brand-primary">{Math.round(selectedResident.currentWeek / 16 * 100)}%</span>
                    </div>
                </div>
            </div>

            {/* SECTION: OVERVIEW */}
            {activeSection === 'captura' && <CapturePanel form={F05} />}

            {activeSection === 'overview' && (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <KpiCard icon={Activity} label={t({ es: 'Progreso del Ciclo', en: 'Cycle Progress' })} value={'W' + selectedResident.currentWeek + '/16'} color="text-brand-primary" onClick={() => setActiveSection('evolution')} />
                        <KpiCard icon={ShieldAlert} label={t({ es: 'Riesgos Altos', en: 'High Risks' })} value={highRisks} color={highRisks > 0 ? 'text-red-500' : 'text-emerald-500'} onClick={() => setActiveSection('risk')} />
                        <KpiCard icon={Users2} label={t({ es: 'Aportes de Especialistas', en: 'Specialist Inputs' })} value={data.specialists.length + ' ' + t({ es: 'registrados', en: 'filed' })} sub={overdueSpecialists > 0 ? overdueSpecialists + ' ' + t({ es: 'atrasados', en: 'overdue' }) : t({ es: 'Todos al día', en: 'All current' })} subColor={overdueSpecialists > 0 ? 'text-amber-500' : 'text-emerald-500'} color="text-brand-accent" onClick={() => setActiveSection('specialists')} />
                        <KpiCard icon={Pill} label={t({ es: 'Medicamentos Activos', en: 'Active Medications' })} value={data.medications.length} color="text-blue-500" onClick={() => setActiveSection('medications')} />
                    </div>

                    {/* Cross-role real-data (Week 2 A-4/A-10): the same facility overview
                        and alerts the nurse sees, so the picture is consistent across roles. */}
                    {flags.api.alerts && !flags.demoMode && <CareCyclePanel />}
                    {flags.api.alerts && !flags.demoMode && <OverviewPanel />}
                    {flags.api.alerts && !flags.demoMode && <AlertsPanel />}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <SectionCard title={t({ es: 'Vista de 4 Cuadrantes', en: '4-Quadrant Snapshot' })} icon={BarChart3}>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart data={quadrantData}>
                                        <PolarGrid gridType="polygon" stroke="rgba(36,20,82,0.08)" />
                                        <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#6B5B95' }} />
                                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                        <Radar name={t({ es: 'Línea Base', en: 'Baseline' })} dataKey="baseline" stroke="#9ca3af" fill="#9ca3af" fillOpacity={0.12} strokeWidth={1.5} />
                                        <Radar name={t({ es: 'Actual', en: 'Current' })} dataKey="current" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.22} strokeWidth={2} />
                                        <Radar name={t({ es: 'Objetivo', en: 'Target' })} dataKey="target" stroke="#2FD4C6" fill="#2FD4C6" fillOpacity={0.08} strokeWidth={1.5} strokeDasharray="4 4" />
                                        <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                        <Legend wrapperStyle={{ fontSize: 11 }} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </SectionCard>

                        <SectionCard title={t({ es: 'Resumen Clínico', en: 'Clinical Summary' })} icon={Stethoscope}>
                            <div className="space-y-4">
                                <div>
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Condiciones', en: 'Conditions' })}</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {selectedResident.conditions.map((c, i) => (
                                            <span key={i} className="text-[11px] font-medium px-2.5 py-1 glass-chip text-brand-dark">{t(c)}</span>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Riesgos Activos', en: 'Active Risks' })}</p>
                                    <div className="space-y-1.5">
                                        {data.risks.map(r => {
                                            const rl = RISK_LEVEL[r.level]
                                            return (
                                                <div key={r.id} onClick={() => { setActiveSection('risk') }} className={'flex items-center gap-2 p-2 rounded-xl border cursor-pointer hover:shadow-glass-sm transition-all ' + rl.bg + ' ' + rl.border}>
                                                    <span className={'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ' + rl.badge}>{t(rl.label)}</span>
                                                    <span className="text-xs text-brand-dark">{t(r.risk)}</span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Equipo de Cuidado', en: 'Care Team' })}</p>
                                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border hairline">
                                        <Stethoscope className="w-3.5 h-3.5 text-brand-muted" />
                                        <span className="text-xs font-medium text-brand-dark">{selectedResident.doctor}</span>
                                    </div>
                                </div>
                            </div>
                        </SectionCard>
                    </div>
                </div>
            )}

            {/* SECTION: CLINICAL HISTORY */}
            {activeSection === 'history' && (
                <SectionCard title={t({ es: 'Línea de Tiempo de Historia Clínica', en: 'Clinical History Timeline' })} icon={FileText} subtitle={selectedResident.name + ' -- ' + t({ es: 'eventos cronológicos', en: 'chronological events' })}>
                    <div className="space-y-1">
                        {data.history.map((item, i) => {
                            const style = HISTORY_TYPE_STYLE[item.type] || HISTORY_TYPE_STYLE.intake
                            return (
                                <div
                                    key={item.id}
                                    onClick={() => setSelectedHistoryItem(item)}
                                    className="flex gap-3 p-3 rounded-xl cursor-pointer hover:bg-white/50 hover:shadow-glass-sm transition-all relative group"
                                >
                                    {i < data.history.length - 1 && (
                                        <div className="absolute left-[22px] top-10 bottom-0 w-px bg-black/[0.08]" />
                                    )}
                                    <div className={'w-4 h-4 rounded-full flex-shrink-0 mt-0.5 border-2 ' + style.dot} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[11px] text-brand-muted">{item.date}</p>
                                        <p className="text-xs font-medium text-brand-dark">{t(item.event)}</p>
                                        <span className="text-[10px] font-semibold uppercase text-brand-muted/60 mt-0.5">{t(HISTORY_TYPE_LABEL[item.type])}</span>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* SECTION: MEDICATIONS */}
            {activeSection === 'medications' && (
                <SectionCard title={t({ es: 'Medicamentos Activos', en: 'Active Medications' })} icon={Pill} subtitle={selectedResident.name + ' -- ' + data.medications.length + ' ' + t({ es: 'activos', en: 'active' })}>
                    <div className="space-y-2">
                        {data.medications.map(m => (
                            <div
                                key={m.id}
                                onClick={() => setSelectedMedication(m)}
                                className="flex items-center gap-3 p-3 glass-panel hover:shadow-glass cursor-pointer transition-all"
                            >
                                <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                                    <Pill className="w-4 h-4 text-blue-500" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold text-brand-dark">{m.name}</span>
                                        <span className="text-[10px] text-brand-muted">{m.dose}</span>
                                    </div>
                                    <p className="text-xs text-brand-muted">{t(m.frequency)} -- {t(m.purpose)}</p>
                                </div>
                                {m.interactions.en !== 'None detected' && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20">{t({ es: 'Interacción', en: 'Interaction' })}</span>
                                )}
                                <span className="text-[10px] text-brand-muted">{m.since}</span>
                                <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* SECTION: RISK PROFILE */}
            {activeSection === 'risk' && (
                <SectionCard title={t({ es: 'Perfil de Riesgo (Triaje)', en: 'Risk Profile (Triage)' })} icon={ShieldAlert} subtitle={selectedResident.name + ' -- ' + t({ es: 'riesgos evaluados', en: 'assessed risks' })}>
                    <div className="space-y-3">
                        {data.risks.map(r => {
                            const rl = RISK_LEVEL[r.level]
                            return (
                                <div
                                    key={r.id}
                                    onClick={() => setSelectedRisk(r)}
                                    className={'p-4 rounded-2xl border cursor-pointer hover:shadow-glass transition-all ' + rl.bg + ' ' + rl.border}
                                >
                                    <div className="flex items-center gap-2 mb-1.5">
                                        <ShieldAlert className={'w-4 h-4 ' + rl.color} />
                                        <span className="text-sm font-semibold text-brand-dark">{t(r.risk)}</span>
                                        <span className={'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ml-auto ' + rl.badge}>{t(rl.label)}</span>
                                    </div>
                                    <p className="text-xs text-brand-muted">{t(r.detail)}</p>
                                    <div className="flex items-center gap-1 mt-2 text-[10px] text-brand-muted">
                                        <CheckCircle2 className="w-3 h-3" /> {r.interventions.length} {t({ es: 'intervenciones activas', en: 'active interventions' })}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* SECTION: EVOLUTION CHARTS */}
            {flags.api.alerts && !flags.demoMode && activeSection === 'evolution' && <QuadrantPanel />}
            {activeSection === 'evolution' && (
                <div className="space-y-6">
                    <SectionCard title={t({ es: 'Radar de 4 Cuadrantes', en: '4-Quadrant Radar' })} icon={BarChart3} subtitle={t({ es: 'Basal vs Actual vs Objetivo', en: 'Baseline vs Current vs Target' }) + ' -- ' + selectedResident.name}>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={quadrantData}>
                                    <PolarGrid gridType="polygon" stroke="rgba(36,20,82,0.08)" />
                                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#6B5B95' }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                    <Radar name={t({ es: 'Línea Base', en: 'Baseline' })} dataKey="baseline" stroke="#9ca3af" fill="#9ca3af" fillOpacity={0.15} strokeWidth={1.5} />
                                    <Radar name={t({ es: 'Actual', en: 'Current' })} dataKey="current" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.25} strokeWidth={2} />
                                    <Radar name={t({ es: 'Objetivo', en: 'Target' })} dataKey="target" stroke="#2FD4C6" fill="#2FD4C6" fillOpacity={0.1} strokeWidth={1.5} strokeDasharray="4 4" />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                            {quadrantData.map(q => {
                                const delta = q.current - q.baseline
                                const gap = q.target - q.current
                                return (
                                    <div key={q.dimension} className="p-3 glass-panel text-center">
                                        <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider">{q.dimension}</p>
                                        <p className="text-xl font-bold font-display text-brand-dark mt-1">{q.current}</p>
                                        <p className="text-[10px] text-emerald-600 font-medium flex items-center justify-center gap-0.5 mt-0.5">
                                            <TrendingUp className="w-3 h-3" /> +{delta} {t({ es: 'desde la basal', en: 'from baseline' })}
                                        </p>
                                        <p className="text-[10px] text-brand-muted mt-0.5">{gap} {t({ es: 'pts a la meta', en: 'pts to target' })}</p>
                                    </div>
                                )
                            })}
                        </div>
                    </SectionCard>

                    <SectionCard title={t({ es: 'Línea de Tiempo de Evolución de 16 Semanas', en: '16-Week Evolution Timeline' })} icon={BarChart3} subtitle={t({ es: 'Todos los dominios a lo largo del tiempo', en: 'All domains over time' }) + ' -- ' + selectedResident.name}>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.evolution} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                    <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                    <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Line type="monotone" dataKey="physical" stroke="#8B3FD9" strokeWidth={2} name={t({ es: 'Físico', en: 'Physical' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="nutritional" stroke="#2FD4C6" strokeWidth={2} name={t({ es: 'Nutricional', en: 'Nutritional' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="emotional" stroke="#5B8DE5" strokeWidth={2} name={t({ es: 'Emocional', en: 'Emotional' })} dot={{ r: 3 }} />
                                    <Line type="monotone" dataKey="clinical" stroke="#6E2CA5" strokeWidth={2} name={t({ es: 'Clínico', en: 'Clinical' })} dot={{ r: 3 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </SectionCard>
                </div>
            )}

            {/* SECTION: SPECIALIST INPUTS */}
            {activeSection === 'specialists' && (
                <SectionCard title={t({ es: 'Agregador de Aportes de Especialistas', en: 'Specialist Input Aggregator' })} icon={Users2} subtitle={selectedResident.name + ' -- ' + t({ es: 'todos los reportes de especialistas', en: 'all specialist reports' })}>
                    <div className="space-y-3">
                        {data.specialists.map(s => (
                            <div
                                key={s.id}
                                onClick={() => setSelectedSpecialist(s)}
                                className={'p-4 rounded-2xl border cursor-pointer hover:shadow-glass transition-all ' + (s.status === 'overdue' ? 'border-amber-500/20 bg-amber-500/10' : 'hairline bg-white/40')}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <Stethoscope className="w-4 h-4 text-brand-accent" />
                                        <span className="text-sm font-semibold text-brand-dark">{t(s.specialist)}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {s.status === 'overdue' ? (
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                                        ) : (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                        )}
                                        <span className={'text-[10px] font-semibold uppercase ' + (s.status === 'overdue' ? 'text-amber-600' : 'text-emerald-600')}>{t(SPECIALIST_STATUS_LABEL[s.status])}</span>
                                    </div>
                                </div>
                                <p className="text-xs text-brand-muted mb-2">{t(s.summary)}</p>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1 text-[10px] text-brand-muted">
                                        <Clock className="w-3 h-3" /> {t({ es: 'Última actualización:', en: 'Last updated:' })} {s.lastUpdate}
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

            {/* SECTION: CYCLE REPORT */}
            {activeSection === 'reports' && (
                <SectionCard title={t({ es: 'Generador de Reporte Integral del Ciclo', en: 'Integral Cycle Report Generator' })} icon={Download} subtitle={t({ es: 'Genera el retrato clínico definitivo', en: 'Generate definitive clinical portrait' })}>
                    <div className="space-y-4">
                        <div className="p-4 glass-panel">
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Reporte para', en: 'Report for' })}</p>
                            <p className="text-lg font-bold text-brand-dark">{selectedResident.name}</p>
                            <p className="text-xs text-brand-muted">{t({ es: 'Semana', en: 'Week' })} {selectedResident.currentWeek}/16 -- {t({ es: 'Ingresó', en: 'Admitted' })} {selectedResident.admission}</p>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Estado de Aportes de Especialistas', en: 'Specialist Input Status' })}</p>
                            <div className="space-y-1.5">
                                {data.specialists.map(s => (
                                    <div key={s.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border hairline">
                                        {s.status === 'current' ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                        ) : (
                                            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                        )}
                                        <span className="text-xs font-medium text-brand-dark flex-1">{t(s.specialist)}</span>
                                        <span className="text-[10px] text-brand-muted">{s.lastUpdate}</span>
                                        <span className={'text-[10px] font-semibold uppercase ' + (s.status === 'current' ? 'text-emerald-600' : 'text-amber-600')}>{t(SPECIALIST_STATUS_LABEL[s.status])}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Secciones Incluidas', en: 'Included Sections' })}</p>
                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    { es: 'Historia Clínica', en: 'Clinical History' },
                                    { es: 'Revisión de Medicamentos', en: 'Medication Review' },
                                    { es: 'Análisis de 4 Cuadrantes', en: '4-Quadrant Analysis' },
                                    { es: 'Evaluación de Riesgo', en: 'Risk Assessment' },
                                    { es: 'Reportes de Especialistas', en: 'Specialist Reports' },
                                    { es: 'Recomendaciones', en: 'Recommendations' },
                                ].map((section, i) => (
                                    <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-white/40 border hairline">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                        <span className="text-xs text-brand-dark">{t(section)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Recomendaciones del Geriatra', en: 'Geriatrician Recommendations' })}</p>
                            <textarea
                                rows={4}
                                value={recommendations}
                                onChange={e => setRecommendations(e.target.value)}
                                className="w-full glass-input px-3 py-2 text-sm focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                                placeholder={t({ es: 'Escribe recomendaciones clínicas, observaciones y próximos pasos para incluir en el reporte...', en: 'Enter clinical recommendations, observations, and next steps to include in the report...' })}
                            />
                            <p className="text-[10px] text-brand-muted mt-1">{t({ es: 'Esta narrativa se incluirá en el reporte final como la valoración firmada por el geriatra.', en: "This narrative will be included in the final report as the geriatrician's signed assessment." })}</p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            {selectedResident.currentWeek >= 8 && (
                                <button
                                    onClick={() => setReportModal('w8')}
                                    className="btn-primary flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm"
                                >
                                    <Download className="w-4 h-4" /> {t({ es: 'Generar Reporte de Semana 8', en: 'Generate Week 8 Report' })}
                                </button>
                            )}
                            {selectedResident.currentWeek >= 16 && (
                                <button
                                    onClick={() => setReportModal('w16')}
                                    className="btn-primary flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm"
                                >
                                    <Download className="w-4 h-4" /> {t({ es: 'Generar Reporte de Semana 16', en: 'Generate Week 16 Report' })}
                                </button>
                            )}
                            {selectedResident.currentWeek < 8 && (
                                <div className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-white/40 text-brand-muted text-sm font-medium rounded-xl border hairline">
                                    <Clock className="w-4 h-4" /> {t({ es: 'Reporte de la semana 8 disponible en la S8', en: 'Week 8 report available at W8' })} ({8 - selectedResident.currentWeek} {t({ es: 'semanas restantes', en: 'weeks remaining' })})
                                </div>
                            )}
                        </div>
                    </div>
                </SectionCard>
            )}

            {/* SECTION: MY PROFILE */}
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
                                        <span className="text-[10px] text-brand-muted flex items-center gap-1"><Users2 className="w-3 h-3" /> {profile.residentsManaged} {t({ es: 'residentes', en: 'residents' })}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setEditingProfile(true)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium glass-btn rounded-xl text-brand-dark"
                                >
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
                                <ProfileField icon={Activity} label={t({ es: 'Estatus', en: 'Status' })} value={t({ es: 'En turno', en: 'On Shift' })} valueColor="text-emerald-600" />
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

            {/* MODALS */}
            {selectedHistoryItem && (
                <Modal onClose={() => setSelectedHistoryItem(null)}>
                    <HistoryDetailModal item={selectedHistoryItem} onClose={() => setSelectedHistoryItem(null)} />
                </Modal>
            )}
            {selectedMedication && (
                <Modal onClose={() => setSelectedMedication(null)}>
                    <MedicationDetailModal med={selectedMedication} onClose={() => setSelectedMedication(null)} />
                </Modal>
            )}
            {selectedRisk && (
                <Modal onClose={() => setSelectedRisk(null)}>
                    <RiskDetailModal risk={selectedRisk} onClose={() => setSelectedRisk(null)} />
                </Modal>
            )}
            {selectedSpecialist && (
                <Modal onClose={() => setSelectedSpecialist(null)}>
                    <SpecialistDetailModal specialist={selectedSpecialist} resident={selectedResident.name} onClose={() => setSelectedSpecialist(null)} />
                </Modal>
            )}
            {reportModal && (
                <Modal onClose={() => setReportModal(null)}>
                    <ReportGeneratedModal type={reportModal} resident={selectedResident} onClose={() => setReportModal(null)} />
                </Modal>
            )}
        </DashboardShell>
    )
}

// -- SUB-COMPONENTS --

function KpiCard({ icon: Icon, label, value, color, sub, subColor, onClick }) {
    return (
        <div onClick={onClick} className="glass-card glass-hover p-4 flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-white/60 border border-white/70 shadow-glass-sm flex items-center justify-center flex-shrink-0">
                <Icon className={'w-5 h-5 ' + color} />
            </div>
            <div>
                <p className="text-2xl font-bold font-display text-brand-dark">{value}</p>
                <p className="text-xs text-brand-muted">{label}</p>
                {sub && <p className={'text-[10px] font-medium ' + (subColor || 'text-brand-muted')}>{sub}</p>}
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
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border hairline">
            <Icon className="w-3.5 h-3.5 text-brand-muted flex-shrink-0" />
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{label}</p>
                <p className="text-xs font-medium text-brand-dark truncate">{value}</p>
            </div>
        </div>
    )
}

// -- MODAL CONTENTS --

function HistoryDetailModal({ item, onClose }) {
    const { t } = useLanguage()
    const style = HISTORY_TYPE_STYLE[item.type] || HISTORY_TYPE_STYLE.intake
    return (
        <div>
            <div className="px-6 py-4 border-b hairline flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={'w-8 h-8 rounded-full flex items-center justify-center border-2 ' + style.dot}>
                        <FileText className="w-4 h-4 text-brand-dark" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(HISTORY_TYPE_LABEL[item.type] || { es: 'Evento', en: 'Event' })}</h3>
                        <p className="text-[11px] text-brand-muted">{item.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Resumen', en: 'Summary' })}</p>
                    <p className="text-sm font-medium text-brand-dark">{t(item.event)}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Detalle Clínico', en: 'Clinical Detail' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border hairline">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(item.detail)}</p>
                    </div>
                </div>
                <button className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm">
                    <Plus className="w-4 h-4" /> {t({ es: 'Agregar Nota de Seguimiento', en: 'Add Follow-up Note' })}
                </button>
            </div>
        </div>
    )
}

function MedicationDetailModal({ med, onClose }) {
    const { t } = useLanguage()
    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-blue-500/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/15 flex items-center justify-center">
                        <Pill className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{med.name}</h3>
                        <p className="text-[11px] text-brand-muted">{med.dose} -- {t(med.frequency)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={Activity} label={t({ es: 'Propósito', en: 'Purpose' })} value={t(med.purpose)} />
                    <InfoRow icon={Calendar} label={t({ es: 'Desde', en: 'Since' })} value={med.since} />
                    <InfoRow icon={FlaskConical} label={t({ es: 'Interacciones', en: 'Interactions' })} value={t(med.interactions)} />
                    <InfoRow icon={CheckCircle2} label={t({ es: 'Estatus', en: 'Status' })} value={t(MED_STATUS_LABEL[med.status] || med.status)} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas Clínicas', en: 'Clinical Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border hairline">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(med.notes)}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button className="btn-primary flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm">
                        <Clipboard className="w-4 h-4" /> {t({ es: 'Agregar Observación', en: 'Add Observation' })}
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 glass-btn text-brand-dark text-sm font-semibold">
                        <AlertTriangle className="w-4 h-4" /> {t({ es: 'Marcar Problema', en: 'Flag Issue' })}
                    </button>
                </div>
            </div>
        </div>
    )
}

function RiskDetailModal({ risk, onClose }) {
    const { t } = useLanguage()
    const rl = RISK_LEVEL[risk.level]
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + rl.bg + ' ' + rl.border}>
                <div className="flex items-center gap-3">
                    <ShieldAlert className={'w-5 h-5 ' + rl.color} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(risk.risk)}</h3>
                        <span className={'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ' + rl.badge}>{t(rl.label)} {t({ es: 'riesgo', en: 'risk' })}</span>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Evaluación', en: 'Assessment' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border hairline">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(risk.detail)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Intervenciones Activas', en: 'Active Interventions' })}</p>
                    <div className="space-y-1.5">
                        {risk.interventions.map((intv, i) => (
                            <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-white/40 border hairline">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                                <span className="text-xs text-brand-dark">{t(intv)}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <button className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm">
                    <Plus className="w-4 h-4" /> {t({ es: 'Agregar Intervención', en: 'Add Intervention' })}
                </button>
            </div>
        </div>
    )
}

function SpecialistDetailModal({ specialist, resident, onClose }) {
    const { t } = useLanguage()
    const isOverdue = specialist.status === 'overdue'
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + (isOverdue ? 'bg-amber-500/10 border-amber-500/20' : 'bg-white/40 hairline')}>
                <div className="flex items-center gap-3">
                    <Stethoscope className={'w-5 h-5 ' + (isOverdue ? 'text-amber-600' : 'text-brand-accent')} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(specialist.specialist)}</h3>
                        <p className="text-[11px] text-brand-muted">{t({ es: 'Reporte para', en: 'Report for' })} {resident}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        {isOverdue ? (
                            <AlertTriangle className="w-4 h-4 text-amber-500" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        )}
                        <span className={'text-xs font-semibold uppercase ' + (isOverdue ? 'text-amber-600' : 'text-emerald-600')}>{t(SPECIALIST_STATUS_LABEL[specialist.status])}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-brand-muted">
                        <Clock className="w-3 h-3" /> {specialist.lastUpdate}
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Resumen', en: 'Summary' })}</p>
                    <p className="text-sm font-medium text-brand-dark">{t(specialist.summary)}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Reporte Completo', en: 'Full Report' })}</p>
                    <div className="p-4 rounded-xl bg-white/40 border hairline">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(specialist.fullReport)}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {isOverdue && (
                        <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-amber-500/25 hover:bg-amber-600 transition-colors">
                            <Send className="w-4 h-4" /> {t({ es: 'Solicitar Actualización', en: 'Request Update' })}
                        </button>
                    )}
                    <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 glass-btn text-brand-dark text-sm font-semibold">
                        <Eye className="w-4 h-4" /> {t({ es: 'Imprimir Reporte', en: 'Print Report' })}
                    </button>
                </div>
            </div>
        </div>
    )
}

function ReportGeneratedModal({ type, resident, onClose }) {
    const { t } = useLanguage()
    const [generating, setGenerating] = useState(true)
    const [done, setDone] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => {
            setGenerating(false)
            setDone(true)
        }, 2000)
        return () => clearTimeout(timer)
    }, [])

    const weekTitle = type === 'w8'
        ? t({ es: 'Reporte de Punto Medio (Semana 8)', en: 'Week 8 Midpoint Report' })
        : t({ es: 'Reporte Final (Semana 16)', en: 'Week 16 Final Report' })
    const portraitReady = type === 'w8'
        ? t({ es: 'El retrato clínico integral del punto medio de la semana 8 está listo', en: 'The integral Week 8 Midpoint clinical portrait is ready' })
        : t({ es: 'El retrato clínico integral final de la semana 16 está listo', en: 'The integral Week 16 Final clinical portrait is ready' })

    return (
        <div>
            <div className="px-6 py-4 border-b hairline bg-white/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Download className="w-5 h-5 text-brand-primary" />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{weekTitle}</h3>
                        <p className="text-[11px] text-brand-muted">{resident.name}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                {generating && (
                    <div className="text-center py-8">
                        <div className="w-12 h-12 rounded-full border-4 border-brand-primary/20 border-t-brand-primary animate-spin mx-auto mb-4" />
                        <p className="text-sm font-semibold text-brand-dark">{t({ es: 'Generando reporte...', en: 'Generating report...' })}</p>
                        <p className="text-xs text-brand-muted mt-1">{t({ es: 'Agregando datos de todos los módulos de especialistas', en: 'Aggregating data from all specialist modules' })}</p>
                    </div>
                )}
                {done && (
                    <>
                        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-emerald-700">{t({ es: 'Reporte generado con éxito', en: 'Report generated successfully' })}</p>
                                <p className="text-xs text-emerald-600 mt-0.5">{portraitReady}</p>
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Contenido del Reporte', en: 'Report Contents' })}</p>
                            <div className="space-y-1.5">
                                {[
                                    { es: 'Resumen Ejecutivo', en: 'Executive Summary' },
                                    { es: 'Historia Clínica y Cronología', en: 'Clinical History & Timeline' },
                                    { es: 'Revisión de Medicamentos', en: 'Medication Review' },
                                    { es: 'Análisis de 4 Cuadrantes y Gráficas', en: '4-Quadrant Analysis & Charts' },
                                    { es: 'Evaluación de Riesgo', en: 'Risk Assessment' },
                                    { es: 'Reportes de Especialistas (Todos)', en: 'Specialist Reports (All)' },
                                    { es: 'Recomendaciones y Próximos Pasos', en: 'Recommendations & Next Steps' },
                                ].map((section, i) => (
                                    <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-white/40 border hairline">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                        <span className="text-xs text-brand-dark">{t(section)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button className="btn-primary flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm">
                                <Download className="w-4 h-4" /> {t({ es: 'Descargar PDF', en: 'Download PDF' })}
                            </button>
                            <button className="glass-btn flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-brand-dark text-sm font-semibold">
                                <FileDown className="w-4 h-4" /> {t({ es: 'Descargar Word', en: 'Download Word' })}
                            </button>
                            <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 glass-btn text-brand-dark text-sm font-semibold">
                                <Eye className="w-4 h-4" /> {t({ es: 'Vista previa', en: 'Preview' })}
                            </button>
                        </div>
                    </>
                )}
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
        { key: 'name', label: { es: 'Nombre Completo', en: 'Full Name' }, type: 'text' },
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
                    <Save className="w-4 h-4" /> {t({ es: 'Guardar Cambios', en: 'Save Changes' })}
                </button>
            </div>
        </div>
    )
}
