import { useState, useEffect } from 'react'
import DashboardShell from '../components/DashboardShell'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ReferenceLine
} from 'recharts'
import {
    UserCheck, ChevronDown, HeartPulse, BarChart3, Users2, AlertTriangle,
    CalendarDays, ClipboardList, Activity, Pill, Thermometer, Droplets, Wind,
    Weight, Brain, Dumbbell, Salad, ChevronRight, X, Info, AlertCircle,
    CheckCircle2, Clock, TrendingUp, TrendingDown, Minus, ShieldAlert, Send,
    Trash2, FileText, Stethoscope, Flag, Milestone, User, MapPin
} from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { flags } from '../lib/config'
import UnifiedRecordPanel from '../components/UnifiedRecordPanel'
import ResidentDataPanel from '../components/ResidentDataPanel'
import AssessmentPanel from '../components/AssessmentPanel'
import CareCyclePanel from '../components/CareCyclePanel'
import { useAlertNotifications } from '../data/notifications'

/* ================================================================
   MODULE-SCOPE MOCK DATA — single source of truth per resident
   (plain strings at module scope; user-facing labels wrapped with
    the hook-scoped `t` inside the component)
   ================================================================ */

const RESIDENTS = [
    {
        id: 1, name: 'Elena Rodriguez', room: '101', age: 78, week: 12, status: 'stable',
        conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Diabetes T2', en: 'Type 2 diabetes' }],
        careTeam: { doctor: 'Dr. Gomez', psychologist: 'Lic. Ferrer', physio: 'Ft. Salas', nutrition: 'Nut. Vidal', nurse: 'Enf. Garcia' },
        riskFlags: [
            { level: 'warning', label: { es: 'Edema leve en tobillo (Amlodipino)', en: 'Mild ankle edema (Amlodipino)' } },
            { level: 'info', label: { es: 'Insomnio ocasional', en: 'Occasional insomnia' } },
        ],
        vitals: {
            latest: { systolic: 130, diastolic: 80, hr: 72, temp: 36.5, spo2: 97, weight: 64.2 },
            bp: [{ week: 'S1', systolic: 148, diastolic: 92 }, { week: 'S2', systolic: 145, diastolic: 90 }, { week: 'S4', systolic: 140, diastolic: 88 }, { week: 'S6', systolic: 138, diastolic: 86 }, { week: 'S8', systolic: 135, diastolic: 84 }, { week: 'S10', systolic: 132, diastolic: 82 }, { week: 'S12', systolic: 130, diastolic: 80 }],
            hr: [{ week: 'S1', hr: 78 }, { week: 'S4', hr: 76 }, { week: 'S8', hr: 74 }, { week: 'S12', hr: 72 }],
            weight: [{ week: 'S1', weight: 66.0 }, { week: 'S4', weight: 65.2 }, { week: 'S8', weight: 64.6 }, { week: 'S12', weight: 64.2 }],
        },
        medications: [
            { id: 1, drug: 'Amlodipino', dose: '10mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Ene 10', type: 'maintain', purpose: { es: 'Control de PA', en: 'BP control' }, interaction: false },
            { id: 2, drug: 'Metformina', dose: '750mg', freq: { es: '2x/día', en: '2x/day' }, since: 'Feb 20', type: 'increase', purpose: { es: 'Control glucémico', en: 'Glycemic control' }, interaction: false },
            { id: 3, drug: 'Omeprazol', dose: '20mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Dic 15', type: 'maintain', purpose: { es: 'Protección gástrica', en: 'Gastric protection' }, interaction: false },
            { id: 4, drug: 'Vitamina D', dose: '800UI', freq: { es: '1x/día', en: '1x/day' }, since: 'Dic 15', type: 'maintain', purpose: { es: 'Suplementación', en: 'Supplementation' }, interaction: false },
        ],
        assessments: {
            barthel: 74, gds: 7, whoqol: 68, tug: 14,
            trend: [
                { week: 'S1', barthel: 62, gds: 12, tug: 18 },
                { week: 'S2', barthel: 63, gds: 12, tug: 18 },
                { week: 'S4', barthel: 65, gds: 11, tug: 17 },
                { week: 'S6', barthel: 66, gds: 10, tug: 16 },
                { week: 'S8', barthel: 68, gds: 9, tug: 15 },
                { week: 'S10', barthel: 71, gds: 8, tug: 15 },
                { week: 'S12', barthel: 74, gds: 7, tug: 14 },
            ],
            whoqolDomains: [
                { domain: 'Física', baseline: 45, current: 66, ideal: 85 },
                { domain: 'Psicológica', baseline: 48, current: 70, ideal: 85 },
                { domain: 'Social', baseline: 45, current: 62, ideal: 85 },
                { domain: 'Ambiente', baseline: 58, current: 74, ideal: 85 },
            ],
        },
        therapies: {
            psychology: { gds: 7, gdsBaseline: 12, whoqol: 68, lastSession: 'Mar 15', note: { es: 'GDS mejoró de 12 a 8. Participación social en aumento. Continuar enfoque actual.', en: 'GDS improved from 12 to 8. Social participation increasing. Continue current approach.' } },
            physio: { tug: 14, tugBaseline: 18, mobility: 78, adherence: 90, lastSession: 'Mar 28', note: { es: 'TUG mejoró de 18s a 14s. Ejercicios de equilibrio dando resultados. Riesgo de caídas bajando.', en: 'TUG improved from 18s to 14s. Balance exercises paying off. Fall risk decreasing.' } },
            nutrition: { adherence: 88, weight: 64.2, restrictions: [{ es: 'Baja en sodio', en: 'Low sodium' }, { es: 'Control de carbohidratos', en: 'Carbohydrate control' }], lastSession: 'Mar 25', note: { es: 'Adherencia 88%. Peso estable. Modificaciones para glucosa funcionando bien.', en: 'Adherence 88%. Weight stable. Glucose modifications working well.' } },
        },
        alerts: [
            { id: 1, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: 'Semana 12 — todos los signos vitales en rango objetivo', en: 'Week 12 — all vital signs within target range' }, time: { es: 'hace 3d', en: '3d ago' }, detail: { es: 'Elena completó la revisión de la semana 12 con PA 130/80, glucosa en rango y adherencia del 94%. Progreso alineado con el plan de cuidado.', en: 'Elena completed the week 12 review with BP 130/80, glucose in range and 94% adherence. Progress aligned with the care plan.' } },
            { id: 2, severity: 'warning', area: { es: 'Farmacológico', en: 'Pharmacological' }, message: { es: 'Edema leve en tobillo asociado a Amlodipino', en: 'Mild ankle edema associated with Amlodipino' }, time: { es: 'hace 5d', en: '5d ago' }, detail: { es: 'Enfermería reporta edema leve bilateral en tobillos. Sin cambio de dosis por ahora; monitoreo diario. Reevaluar en S14.', en: 'Nursing reports mild bilateral ankle edema. No dose change for now; daily monitoring. Reassess at W14.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 22', type: { es: 'Caída', en: 'Fall' }, severity: 'moderate', stage: 'resolved', summary: { es: 'Caída en el baño, sin lesión. Hielo aplicado en cadera derecha.', en: 'Fall in the bathroom, no injury. Ice applied to right hip.' }, escalation: ['reported', 'reviewed', 'escalated', 'resolved'] },
            { id: 2, date: 'Mar 15', type: { es: 'Reacción adversa', en: 'Adverse reaction' }, severity: 'minor', stage: 'resolved', summary: { es: 'Náusea tras Ciprofloxacino. Antiemético administrado.', en: 'Nausea after Ciprofloxacino. Antiemetic administered.' }, escalation: ['reported', 'reviewed', 'resolved'] },
        ],
        timeline: [
            { week: 1, title: { es: 'Ingreso y evaluación basal', en: 'Admission and baseline assessment' }, type: 'milestone', done: true, detail: { es: 'Historia médica, Barthel 62, GDS 12, evaluación nutricional completadas.', en: 'Medical history, Barthel 62, GDS 12, nutritional assessment completed.' } },
            { week: 4, title: { es: 'Ajuste de antihipertensivo', en: 'Antihypertensive adjustment' }, type: 'clinical', done: true, detail: { es: 'Amlodipino aumentado a 10mg. PA respondiendo al tratamiento.', en: 'Amlodipino increased to 10mg. BP responding to treatment.' } },
            { week: 8, title: { es: 'Evaluación integral de medio ciclo', en: 'Comprehensive mid-cycle assessment' }, type: 'milestone', done: true, detail: { es: 'Barthel 68, GDS 9. Todas las áreas reportan progreso positivo.', en: 'Barthel 68, GDS 9. All areas report positive progress.' } },
            { week: 12, title: { es: 'Revisión de la semana 12', en: 'Week 12 review' }, type: 'milestone', done: true, detail: { es: 'Signos vitales en objetivo. Adherencia terapéutica del 94%.', en: 'Vital signs on target. Treatment adherence of 94%.' } },
            { week: 16, title: { es: 'Evaluación de cierre de ciclo', en: 'Cycle close assessment' }, type: 'upcoming', done: false, detail: { es: 'Reporte integral y discusión de renovación de ciclo con la familia.', en: 'Comprehensive report and cycle renewal discussion with the family.' } },
        ],
        events: [
            { date: 'Mar 28', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, text: { es: 'Sesión de equilibrio completada. TUG 14s.', en: 'Balance session completed. TUG 14s.' } },
            { date: 'Mar 25', area: { es: 'Nutrición', en: 'Nutrition' }, text: { es: 'Revisión de plan alimentario. Adherencia 88%.', en: 'Meal plan review. Adherence 88%.' } },
            { date: 'Mar 22', area: { es: 'Enfermería', en: 'Nursing' }, text: { es: 'Incidente de caída documentado y escalado a médico.', en: 'Fall incident documented and escalated to physician.' } },
            { date: 'Mar 15', area: { es: 'Psicología', en: 'Psychology' }, text: { es: 'Sesión individual. GDS estable en 8.', en: 'Individual session. GDS stable at 8.' } },
        ],
        seedNotes: [
            { id: 101, author: 'Dr. Gomez', role: 'Médico Familiar', date: 'Mar 30', text: { es: 'PA en objetivo por 4 semanas. Mantener Amlodipino. Próxima revisión S14.', en: 'BP on target for 4 weeks. Maintain Amlodipino. Next review W14.' } },
            { id: 102, author: 'Lic. Ferrer', role: 'Psicología', date: 'Mar 15', text: { es: 'Ánimo estable. Recomiendo continuar musicoterapia grupal 2x/semana.', en: 'Stable mood. I recommend continuing group music therapy 2x/week.' } },
        ],
    },
    {
        id: 2, name: 'Carlos Mendez', room: '102', age: 82, week: 8, status: 'monitor',
        conditions: [{ es: 'Osteoartritis', en: 'Osteoarthritis' }, { es: 'Deterioro cognitivo leve', en: 'Mild cognitive impairment' }],
        careTeam: { doctor: 'Dr. Gomez', psychologist: 'Lic. Ferrer', physio: 'Ft. Salas', nutrition: 'Nut. Vidal', nurse: 'Enf. Martinez' },
        riskFlags: [
            { level: 'warning', label: { es: 'Adherencia terapéutica en descenso (88%)', en: 'Declining treatment adherence (88%)' } },
            { level: 'warning', label: { es: 'Dolor de rodilla limita movilidad', en: 'Knee pain limits mobility' } },
        ],
        vitals: {
            latest: { systolic: 125, diastolic: 75, hr: 68, temp: 36.4, spo2: 97, weight: 78.5 },
            bp: [{ week: 'S1', systolic: 128, diastolic: 78 }, { week: 'S2', systolic: 130, diastolic: 80 }, { week: 'S4', systolic: 126, diastolic: 76 }, { week: 'S6', systolic: 128, diastolic: 78 }, { week: 'S8', systolic: 125, diastolic: 75 }],
            hr: [{ week: 'S1', hr: 70 }, { week: 'S4', hr: 69 }, { week: 'S8', hr: 68 }],
            weight: [{ week: 'S1', weight: 79.0 }, { week: 'S4', weight: 78.7 }, { week: 'S8', weight: 78.5 }],
        },
        medications: [
            { id: 1, drug: 'Ibuprofeno', dose: '400mg', freq: { es: 'PRN', en: 'PRN' }, since: 'Ene 5', type: 'review', purpose: { es: 'Manejo del dolor', en: 'Pain management' }, interaction: true },
            { id: 2, drug: 'Donepezilo', dose: '5mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Ene 5', type: 'start', purpose: { es: 'Deterioro cognitivo', en: 'Cognitive impairment' }, interaction: false },
            { id: 3, drug: 'Omeprazol', dose: '20mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Ene 5', type: 'maintain', purpose: { es: 'Protección gástrica', en: 'Gastric protection' }, interaction: false },
        ],
        assessments: {
            barthel: 66, gds: 8, whoqol: 58, tug: 16,
            trend: [
                { week: 'S1', barthel: 68, gds: 8, tug: 16 },
                { week: 'S2', barthel: 68, gds: 8, tug: 16 },
                { week: 'S4', barthel: 67, gds: 8, tug: 16 },
                { week: 'S6', barthel: 66, gds: 8, tug: 16 },
                { week: 'S8', barthel: 66, gds: 8, tug: 16 },
            ],
            whoqolDomains: [
                { domain: 'Física', baseline: 50, current: 52, ideal: 85 },
                { domain: 'Psicológica', baseline: 58, current: 60, ideal: 85 },
                { domain: 'Social', baseline: 55, current: 58, ideal: 85 },
                { domain: 'Ambiente', baseline: 60, current: 62, ideal: 85 },
            ],
        },
        therapies: {
            psychology: { gds: 8, gdsBaseline: 8, whoqol: 58, lastSession: 'Mar 22', note: { es: 'GDS estable en 8. Frustración por movilidad limitada. Sin ideación suicida.', en: 'GDS stable at 8. Frustration from limited mobility. No suicidal ideation.' } },
            physio: { tug: 16, tugBaseline: 16, mobility: 55, adherence: 78, lastSession: 'Mar 28', note: { es: 'TUG estable 16s. Dolor de rodilla limita progreso. Rutina adaptada con hidroterapia.', en: 'TUG stable at 16s. Knee pain limits progress. Routine adapted with hydrotherapy.' } },
            nutrition: { adherence: 85, weight: 78.5, restrictions: [{ es: 'Dieta antiinflamatoria', en: 'Anti-inflammatory diet' }], lastSession: 'Mar 26', note: { es: 'IMC 25.2. Adherencia 85%. Dieta antiinflamatoria introducida.', en: 'BMI 25.2. Adherence 85%. Anti-inflammatory diet introduced.' } },
        },
        alerts: [
            { id: 1, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Adherencia terapéutica bajó a 88%', en: 'Treatment adherence dropped to 88%' }, time: { es: 'hace 2d', en: '2d ago' }, detail: { es: 'Carlos omite ocasionalmente la dosis nocturna de Donepezilo. Sistema de recordatorio de enfermería ajustado.', en: 'Carlos occasionally skips the evening Donepezilo dose. Nursing reminder system adjusted.' } },
            { id: 2, severity: 'warning', area: { es: 'Farmacológico', en: 'Pharmacological' }, message: { es: 'Uso de Ibuprofeno — monitoreo renal trimestral', en: 'Ibuprofeno use — quarterly renal monitoring' }, time: { es: 'hace 3d', en: '3d ago' }, detail: { es: 'Uso de AINE dentro de límites aceptables con protección gástrica. Monitorear función renal trimestralmente.', en: 'NSAID use within acceptable limits with gastric protection. Monitor renal function quarterly.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 10', type: { es: 'Casi caída', en: 'Near fall' }, severity: 'minor', stage: 'resolved', summary: { es: 'Tropezó en el pasillo, sujetado por barandal. Sin lesión.', en: 'Tripped in the hallway, held by handrail. No injury.' }, escalation: ['reported', 'reviewed', 'resolved'] },
        ],
        timeline: [
            { week: 1, title: { es: 'Ingreso y evaluación basal', en: 'Admission and baseline assessment' }, type: 'milestone', done: true, detail: { es: 'Barthel 68, GDS 8, MMSE 24/30. Donepezilo iniciado.', en: 'Barthel 68, GDS 8, MMSE 24/30. Donepezilo started.' } },
            { week: 4, title: { es: 'Revisión de fisioterapia', en: 'Physiotherapy review' }, type: 'clinical', done: true, detail: { es: 'Rutina adaptada por dolor de rodilla. Hidroterapia 2x/semana.', en: 'Routine adapted for knee pain. Hydrotherapy 2x/week.' } },
            { week: 8, title: { es: 'Evaluación integral de medio ciclo', en: 'Comprehensive mid-cycle assessment' }, type: 'milestone', done: true, detail: { es: 'Progreso limitado por dolor. Enfoque en manejo del dolor.', en: 'Progress limited by pain. Focus on pain management.' } },
            { week: 12, title: { es: 'Revisión de la semana 12', en: 'Week 12 review' }, type: 'upcoming', done: false, detail: { es: 'Reevaluar adherencia y control del dolor.', en: 'Reassess adherence and pain control.' } },
            { week: 16, title: { es: 'Evaluación de cierre de ciclo', en: 'Cycle close assessment' }, type: 'upcoming', done: false, detail: { es: 'Reporte integral y plan de continuidad.', en: 'Comprehensive report and continuity plan.' } },
        ],
        events: [
            { date: 'Mar 28', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, text: { es: 'Hidroterapia. TUG 16s sin cambio.', en: 'Hydrotherapy. TUG 16s unchanged.' } },
            { date: 'Mar 26', area: { es: 'Nutrición', en: 'Nutrition' }, text: { es: 'Dieta antiinflamatoria. Adherencia 85%.', en: 'Anti-inflammatory diet. Adherence 85%.' } },
            { date: 'Mar 22', area: { es: 'Psicología', en: 'Psychology' }, text: { es: 'Sesión individual. Ánimo estable.', en: 'Individual session. Stable mood.' } },
            { date: 'Mar 10', area: { es: 'Enfermería', en: 'Nursing' }, text: { es: 'Casi caída en pasillo documentada.', en: 'Near fall in hallway documented.' } },
        ],
        seedNotes: [
            { id: 201, author: 'Ft. Salas', role: 'Fisioterapia', date: 'Mar 28', text: { es: 'Recomiendo analgesia 30-60 min antes de sesión para mejorar tolerancia.', en: 'I recommend analgesia 30-60 min before the session to improve tolerance.' } },
        ],
    },
    {
        id: 3, name: 'María Silva', room: '103', age: 85, week: 15, status: 'urgent',
        conditions: [{ es: 'Depresión', en: 'Depression' }, { es: 'Dolor crónico', en: 'Chronic pain' }],
        careTeam: { doctor: 'Dr. Torres', psychologist: 'Lic. Ferrer', physio: 'Ft. Salas', nutrition: 'Nut. Vidal', nurse: 'Enf. Garcia' },
        riskFlags: [
            { level: 'critical', label: { es: 'GDS empeoró 4+ puntos — revisión urgente', en: 'GDS worsened 4+ points — urgent review' } },
            { level: 'critical', label: { es: 'Pérdida de apetito — 3 desayunos rechazados', en: 'Appetite loss — 3 breakfasts refused' } },
            { level: 'warning', label: { es: 'Sertralina + Tramadol — riesgo de serotonina', en: 'Sertralina + Tramadol — serotonin risk' } },
        ],
        vitals: {
            latest: { systolic: 118, diastolic: 74, hr: 78, temp: 36.4, spo2: 96, weight: 58.1 },
            bp: [{ week: 'S1', systolic: 118, diastolic: 72 }, { week: 'S4', systolic: 120, diastolic: 74 }, { week: 'S8', systolic: 116, diastolic: 70 }, { week: 'S12', systolic: 115, diastolic: 72 }, { week: 'S15', systolic: 118, diastolic: 74 }],
            hr: [{ week: 'S1', hr: 74 }, { week: 'S8', hr: 76 }, { week: 'S15', hr: 78 }],
            weight: [{ week: 'S1', weight: 60.5 }, { week: 'S8', weight: 59.2 }, { week: 'S15', weight: 58.1 }],
        },
        medications: [
            { id: 1, drug: 'Sertralina', dose: '50mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Nov 20', type: 'review', purpose: { es: 'Depresión', en: 'Depression' }, interaction: true },
            { id: 2, drug: 'Tramadol', dose: '50mg', freq: { es: 'PRN', en: 'PRN' }, since: 'Nov 20', type: 'maintain', purpose: { es: 'Dolor crónico', en: 'Chronic pain' }, interaction: true },
            { id: 3, drug: 'Calcio + Vit D', dose: '600mg/800UI', freq: { es: '1x/día', en: '1x/day' }, since: 'Nov 20', type: 'maintain', purpose: { es: 'Salud ósea', en: 'Bone health' }, interaction: false },
        ],
        assessments: {
            barthel: 70, gds: 12, whoqol: 42, tug: 22,
            trend: [
                { week: 'S1', barthel: 68, gds: 14, tug: 24 },
                { week: 'S4', barthel: 69, gds: 11, tug: 23 },
                { week: 'S8', barthel: 70, gds: 10, tug: 22 },
                { week: 'S12', barthel: 70, gds: 10, tug: 22 },
                { week: 'S15', barthel: 70, gds: 12, tug: 22 },
            ],
            whoqolDomains: [
                { domain: 'Física', baseline: 40, current: 42, ideal: 85 },
                { domain: 'Psicológica', baseline: 38, current: 35, ideal: 85 },
                { domain: 'Social', baseline: 42, current: 40, ideal: 85 },
                { domain: 'Ambiente', baseline: 52, current: 50, ideal: 85 },
            ],
        },
        therapies: {
            psychology: { gds: 12, gdsBaseline: 14, whoqol: 42, lastSession: 'Mar 25', note: { es: 'GDS empeoró a 12. Aislamiento en aumento. Revisión urgente y frecuencia 3x/semana.', en: 'GDS worsened to 12. Increasing isolation. Urgent review and 3x/week frequency.' } },
            physio: { tug: 22, tugBaseline: 24, mobility: 40, adherence: 55, lastSession: 'Mar 20', note: { es: 'Progreso limitado por dolor y baja motivación. TUG 22s. Ejercicios de silla suaves.', en: 'Progress limited by pain and low motivation. TUG 22s. Gentle chair exercises.' } },
            nutrition: { adherence: 62, weight: 58.1, restrictions: [{ es: 'Comidas pequeñas y frecuentes', en: 'Small frequent meals' }], lastSession: 'Mar 25', note: { es: 'Pérdida de apetito correlaciona con empeoramiento de GDS. Opciones alternativas ofrecidas.', en: 'Appetite loss correlates with worsening GDS. Alternative options offered.' } },
        },
        alerts: [
            { id: 1, severity: 'critical', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'GDS empeoró de 8 a 12 — revisión de Sertralina', en: 'GDS worsened from 8 to 12 — Sertralina review' }, time: { es: 'hace 2h', en: '2h ago' }, detail: { es: 'GDS aumentó de 10 a 12 en 3 semanas. Aumento de dosis a 75mg en evaluación con psicología. Monitoreo de ideación suicida diario.', en: 'GDS rose from 10 to 12 over 3 weeks. Dose increase to 75mg under review with psychology. Daily suicidal ideation monitoring.' } },
            { id: 2, severity: 'critical', area: { es: 'Nutrición', en: 'Nutrition' }, message: { es: 'Pérdida de apetito — 3 desayunos rechazados', en: 'Appetite loss — 3 breakfasts refused' }, time: { es: 'hace 1d', en: '1d ago' }, detail: { es: 'María rechazó el desayuno por 3 días consecutivos. Correlaciona con empeoramiento del ánimo. Nutrición y médico notificados.', en: 'María refused breakfast for 3 consecutive days. Correlates with worsening mood. Nutrition and physician notified.' } },
            { id: 3, severity: 'warning', area: { es: 'Farmacológico', en: 'Pharmacological' }, message: { es: 'Sertralina + Tramadol — monitoreo de serotonina activo', en: 'Sertralina + Tramadol — active serotonin monitoring' }, time: { es: 'hace 2d', en: '2d ago' }, detail: { es: 'Cribado de síndrome serotoninérgico semanal. Sin síntomas hasta la fecha. Continuar vigilancia estrecha.', en: 'Weekly serotonin syndrome screening. No symptoms to date. Continue close surveillance.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 25', type: { es: 'Pérdida de apetito', en: 'Appetite loss' }, severity: 'moderate', stage: 'escalated', summary: { es: 'Rechazo de desayuno 3 días. Nutrición y médico notificados.', en: 'Breakfast refusal 3 days. Nutrition and physician notified.' }, escalation: ['reported', 'reviewed', 'escalated'] },
            { id: 2, date: 'Feb 10', type: { es: 'Episodio de insomnio', en: 'Insomnia episode' }, severity: 'minor', stage: 'resolved', summary: { es: 'Paciente despierta y angustiada. Técnicas de calma aplicadas.', en: 'Patient awake and distressed. Calming techniques applied.' }, escalation: ['reported', 'reviewed', 'resolved'] },
        ],
        timeline: [
            { week: 1, title: { es: 'Ingreso y evaluación basal', en: 'Admission and baseline assessment' }, type: 'milestone', done: true, detail: { es: 'Barthel 68, GDS 14. Sertralina y Tramadol continuados desde fractura de cadera.', en: 'Barthel 68, GDS 14. Sertralina and Tramadol continued since hip fracture.' } },
            { week: 4, title: { es: 'Respuesta inicial positiva', en: 'Positive initial response' }, type: 'clinical', done: true, detail: { es: 'GDS mejoró a 11. Participación en actividades grupales.', en: 'GDS improved to 11. Participation in group activities.' } },
            { week: 8, title: { es: 'Evaluación integral de medio ciclo', en: 'Comprehensive mid-cycle assessment' }, type: 'milestone', done: true, detail: { es: 'GDS 10. Estabilidad funcional. Dolor bajo control con Tramadol.', en: 'GDS 10. Functional stability. Pain under control with Tramadol.' } },
            { week: 15, title: { es: 'Deterioro del ánimo — alerta', en: 'Mood deterioration — alert' }, type: 'clinical', done: true, detail: { es: 'GDS empeoró a 12. Pérdida de apetito. Escalado a revisión urgente.', en: 'GDS worsened to 12. Appetite loss. Escalated to urgent review.' } },
            { week: 16, title: { es: 'Evaluación de cierre de ciclo', en: 'Cycle close assessment' }, type: 'upcoming', done: false, detail: { es: 'Requiere ajuste de plan antes del cierre. Discusión familiar prioritaria.', en: 'Requires plan adjustment before close. Family discussion prioritized.' } },
        ],
        events: [
            { date: 'Mar 25', area: { es: 'Psicología', en: 'Psychology' }, text: { es: 'Sesión urgente. GDS 12. Frecuencia aumentada a 3x/semana.', en: 'Urgent session. GDS 12. Frequency increased to 3x/week.' } },
            { date: 'Mar 25', area: { es: 'Nutrición', en: 'Nutrition' }, text: { es: 'Alerta de apetito. Comidas pequeñas y frecuentes.', en: 'Appetite alert. Small frequent meals.' } },
            { date: 'Mar 20', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, text: { es: 'Sesión rechazada por fatiga. Ejercicios de silla.', en: 'Session declined due to fatigue. Chair exercises.' } },
            { date: 'Feb 10', area: { es: 'Enfermería', en: 'Nursing' }, text: { es: 'Episodio de insomnio nocturno documentado.', en: 'Nighttime insomnia episode documented.' } },
        ],
        seedNotes: [
            { id: 301, author: 'Dr. Torres', role: 'Médico', date: 'Mar 25', text: { es: 'Evaluar aumento de Sertralina a 75mg en coordinación con psicología. Monitoreo serotoninérgico.', en: 'Evaluate increasing Sertralina to 75mg in coordination with psychology. Serotonergic monitoring.' } },
            { id: 302, author: 'Lic. Ferrer', role: 'Psicología', date: 'Mar 25', text: { es: 'Riesgo elevado. Monitoreo diario de ánimo por enfermería. Contactar familia.', en: 'Elevated risk. Daily mood monitoring by nursing. Contact family.' } },
        ],
    },
    {
        id: 4, name: 'Roberto Díaz', room: '106', age: 77, week: 3, status: 'monitor',
        conditions: [{ es: 'Hipertensión', en: 'Hypertension' }, { es: 'Obesidad', en: 'Obesity' }],
        careTeam: { doctor: 'Dr. Gomez', psychologist: 'Lic. Ferrer', physio: 'Ft. Salas', nutrition: 'Nut. Vidal', nurse: 'Enf. Martinez' },
        riskFlags: [
            { level: 'warning', label: { es: 'PA por encima de objetivo en S3', en: 'BP above target at W3' } },
            { level: 'info', label: { es: 'Picos de PA inducidos por ejercicio', en: 'Exercise-induced BP spikes' } },
        ],
        vitals: {
            latest: { systolic: 148, diastolic: 90, hr: 80, temp: 36.5, spo2: 96, weight: 95.8 },
            bp: [{ week: 'S1', systolic: 155, diastolic: 95 }, { week: 'S2', systolic: 152, diastolic: 93 }, { week: 'S3', systolic: 148, diastolic: 90 }],
            hr: [{ week: 'S1', hr: 82 }, { week: 'S2', hr: 81 }, { week: 'S3', hr: 80 }],
            weight: [{ week: 'S1', weight: 96.5 }, { week: 'S2', weight: 96.1 }, { week: 'S3', weight: 95.8 }],
        },
        medications: [
            { id: 1, drug: 'Losartán', dose: '50mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Mar 1', type: 'start', purpose: { es: 'Hipertensión', en: 'Hypertension' }, interaction: false },
            { id: 2, drug: 'Atorvastatina', dose: '20mg', freq: { es: '1x/día', en: '1x/day' }, since: 'Mar 1', type: 'start', purpose: { es: 'Riesgo cardiovascular', en: 'Cardiovascular risk' }, interaction: false },
        ],
        assessments: {
            barthel: 82, gds: 6, whoqol: 60, tug: 13,
            trend: [
                { week: 'S1', barthel: 80, gds: 7, tug: 14 },
                { week: 'S2', barthel: 81, gds: 6, tug: 13 },
                { week: 'S3', barthel: 82, gds: 6, tug: 13 },
            ],
            whoqolDomains: [
                { domain: 'Física', baseline: 55, current: 58, ideal: 85 },
                { domain: 'Psicológica', baseline: 62, current: 64, ideal: 85 },
                { domain: 'Social', baseline: 58, current: 60, ideal: 85 },
                { domain: 'Ambiente', baseline: 60, current: 62, ideal: 85 },
            ],
        },
        therapies: {
            psychology: { gds: 6, gdsBaseline: 7, whoqol: 60, lastSession: 'Mar 20', note: { es: 'Ánimo positivo. Motivado con el programa. Sin preocupaciones psicológicas.', en: 'Positive mood. Motivated with the program. No psychological concerns.' } },
            physio: { tug: 13, tugBaseline: 14, mobility: 68, adherence: 85, lastSession: 'Mar 25', note: { es: 'Programa cardiovascular de baja intensidad. Monitoreo de PA en ejercicio.', en: 'Low-intensity cardiovascular program. BP monitoring during exercise.' } },
            nutrition: { adherence: 72, weight: 95.8, restrictions: [{ es: 'Dieta mediterránea', en: 'Mediterranean diet' }, { es: '1800 kcal/día', en: '1800 kcal/day' }], lastSession: 'Mar 28', note: { es: 'Dieta mediterránea iniciada. Objetivo -5kg en 16 semanas. Adherencia 72% y mejorando.', en: 'Mediterranean diet started. Target -5kg in 16 weeks. Adherence 72% and improving.' } },
        },
        alerts: [
            { id: 1, severity: 'warning', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'PA aún por encima de objetivo en S3 — ajuste de dosis', en: 'BP still above target at W3 — dose adjustment' }, time: { es: 'hace 1d', en: '1d ago' }, detail: { es: 'PA promedio 148/90. Losartán iniciado hace 3 semanas, respuesta construyéndose. Probable aumento de dosis en S4.', en: 'Average BP 148/90. Losartán started 3 weeks ago, response building. Likely dose increase at W4.' } },
            { id: 2, severity: 'info', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, message: { es: 'Pico de PA inducido por ejercicio manejado', en: 'Exercise-induced BP spike managed' }, time: { es: 'hace 3d', en: '3d ago' }, detail: { es: 'PA 172/102 tras ejercicio. Intensidad reducida. Protocolo de monitoreo pre/post ejercicio activo.', en: 'BP 172/102 after exercise. Intensity reduced. Pre/post exercise monitoring protocol active.' } },
        ],
        incidents: [
            { id: 1, date: 'Mar 8', type: { es: 'Pico de presión arterial', en: 'Blood pressure spike' }, severity: 'moderate', stage: 'resolved', summary: { es: 'PA 172/102 tras ejercicio. Reposo 45 min, recuperó a 150/92.', en: 'BP 172/102 after exercise. Rest 45 min, recovered to 150/92.' }, escalation: ['reported', 'reviewed', 'resolved'] },
        ],
        timeline: [
            { week: 1, title: { es: 'Ingreso y evaluación basal', en: 'Admission and baseline assessment' }, type: 'milestone', done: true, detail: { es: 'PA 155/95, IMC 32.4. Losartán y Atorvastatina iniciados.', en: 'BP 155/95, BMI 32.4. Losartán and Atorvastatina started.' } },
            { week: 3, title: { es: 'Semana actual', en: 'Current week' }, type: 'clinical', done: true, detail: { es: 'PA respondiendo pero por encima de objetivo. Programa de peso iniciado.', en: 'BP responding but above target. Weight program started.' } },
            { week: 4, title: { es: 'Revisión de antihipertensivo', en: 'Antihypertensive review' }, type: 'upcoming', done: false, detail: { es: 'Posible aumento de dosis de Losartán si PA >140/90.', en: 'Possible Losartán dose increase if BP >140/90.' } },
            { week: 8, title: { es: 'Evaluación integral de medio ciclo', en: 'Comprehensive mid-cycle assessment' }, type: 'upcoming', done: false, detail: { es: 'Reevaluar control de PA y pérdida de peso.', en: 'Reassess BP control and weight loss.' } },
            { week: 16, title: { es: 'Evaluación de cierre de ciclo', en: 'Cycle close assessment' }, type: 'upcoming', done: false, detail: { es: 'Reporte integral y plan de continuidad.', en: 'Comprehensive report and continuity plan.' } },
        ],
        events: [
            { date: 'Mar 28', area: { es: 'Nutrición', en: 'Nutrition' }, text: { es: 'Dieta mediterránea. Adherencia 72% y subiendo.', en: 'Mediterranean diet. Adherence 72% and rising.' } },
            { date: 'Mar 25', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, text: { es: 'Caminata 20 min. Monitoreo de PA pre/post.', en: '20-min walk. Pre/post BP monitoring.' } },
            { date: 'Mar 20', area: { es: 'Psicología', en: 'Psychology' }, text: { es: 'Sesión inicial. Ánimo positivo y motivado.', en: 'Initial session. Positive and motivated mood.' } },
            { date: 'Mar 8', area: { es: 'Enfermería', en: 'Nursing' }, text: { es: 'Pico de PA en sala de ejercicio documentado.', en: 'BP spike in exercise room documented.' } },
        ],
        seedNotes: [
            { id: 401, author: 'Nut. Vidal', role: 'Nutrición', date: 'Mar 28', text: { es: 'Reto principal: porciones y snacks. Sesiones educativas en curso.', en: 'Main challenge: portions and snacks. Educational sessions underway.' } },
        ],
    },
    {
        id: 5, name: 'Isabel Moreno', room: '107', age: 83, week: 16, status: 'stable',
        conditions: [{ es: 'EPOC', en: 'EPOC' }],
        careTeam: { doctor: 'Dr. Torres', psychologist: 'Lic. Ferrer', physio: 'Ft. Salas', nutrition: 'Nut. Vidal', nurse: 'Enf. Garcia' },
        riskFlags: [
            { level: 'info', label: { es: 'Cierre de ciclo — evaluación integral pendiente', en: 'Cycle close — comprehensive assessment pending' } },
        ],
        vitals: {
            latest: { systolic: 128, diastolic: 78, hr: 74, temp: 36.6, spo2: 93, weight: 61.4 },
            bp: [{ week: 'S1', systolic: 132, diastolic: 82 }, { week: 'S4', systolic: 130, diastolic: 80 }, { week: 'S8', systolic: 129, diastolic: 79 }, { week: 'S12', systolic: 128, diastolic: 78 }, { week: 'S16', systolic: 128, diastolic: 78 }],
            hr: [{ week: 'S1', hr: 78 }, { week: 'S8', hr: 76 }, { week: 'S16', hr: 74 }],
            weight: [{ week: 'S1', weight: 60.0 }, { week: 'S8', weight: 60.8 }, { week: 'S16', weight: 61.4 }],
        },
        medications: [
            { id: 1, drug: 'Tiotropio', dose: '18mcg', freq: { es: '1x/día', en: '1x/day' }, since: 'Nov 1', type: 'maintain', purpose: { es: 'EPOC', en: 'EPOC' }, interaction: false },
            { id: 2, drug: 'Salbutamol', dose: '100mcg', freq: { es: 'PRN', en: 'PRN' }, since: 'Nov 1', type: 'maintain', purpose: { es: 'Rescate respiratorio', en: 'Respiratory rescue' }, interaction: false },
        ],
        assessments: {
            barthel: 80, gds: 5, whoqol: 74, tug: 12,
            trend: [
                { week: 'S1', barthel: 62, gds: 11, tug: 16 },
                { week: 'S4', barthel: 68, gds: 9, tug: 15 },
                { week: 'S8', barthel: 73, gds: 7, tug: 14 },
                { week: 'S12', barthel: 77, gds: 6, tug: 13 },
                { week: 'S16', barthel: 80, gds: 5, tug: 12 },
            ],
            whoqolDomains: [
                { domain: 'Física', baseline: 48, current: 72, ideal: 85 },
                { domain: 'Psicológica', baseline: 55, current: 76, ideal: 85 },
                { domain: 'Social', baseline: 50, current: 70, ideal: 85 },
                { domain: 'Ambiente', baseline: 60, current: 78, ideal: 85 },
            ],
        },
        therapies: {
            psychology: { gds: 5, gdsBaseline: 11, whoqol: 74, lastSession: 'Mar 27', note: { es: 'GDS mejoró de 11 a 5. Excelente evolución del ánimo. Lista para cierre de ciclo.', en: 'GDS improved from 11 to 5. Excellent mood evolution. Ready for cycle close.' } },
            physio: { tug: 12, tugBaseline: 16, mobility: 82, adherence: 95, lastSession: 'Mar 29', note: { es: 'TUG mejoró a 12s. Fuerza respiratoria mejorada. Ejercicios de respiración efectivos.', en: 'TUG improved to 12s. Improved respiratory strength. Breathing exercises effective.' } },
            nutrition: { adherence: 94, weight: 61.4, restrictions: [{ es: 'Alta en proteína', en: 'High protein' }], lastSession: 'Mar 26', note: { es: 'Ganancia de peso saludable +1.4kg. Adherencia 94%. Excelente cumplimiento.', en: 'Healthy weight gain +1.4kg. Adherence 94%. Excellent compliance.' } },
        },
        alerts: [
            { id: 1, severity: 'info', area: { es: 'Hito', en: 'Milestone' }, message: { es: 'Semana 16 — ciclo completo, evaluación de cierre pendiente', en: 'Week 16 — full cycle, closing assessment pending' }, time: { es: 'hace 3d', en: '3d ago' }, detail: { es: 'Isabel completó el ciclo de 16 semanas con mejoría integral. Todas las evaluaciones deben enviarse para el reporte integral final.', en: 'Isabel completed the 16-week cycle with comprehensive improvement. All assessments must be submitted for the final comprehensive report.' } },
        ],
        incidents: [],
        timeline: [
            { week: 1, title: { es: 'Ingreso y evaluación basal', en: 'Admission and baseline assessment' }, type: 'milestone', done: true, detail: { es: 'Barthel 62, GDS 11. EPOC estable con Tiotropio.', en: 'Barthel 62, GDS 11. EPOC stable with Tiotropio.' } },
            { week: 4, title: { es: 'Ejercicios respiratorios iniciados', en: 'Breathing exercises started' }, type: 'clinical', done: true, detail: { es: 'Programa de rehabilitación pulmonar. SpO2 mejorando.', en: 'Pulmonary rehabilitation program. SpO2 improving.' } },
            { week: 8, title: { es: 'Evaluación integral de medio ciclo', en: 'Comprehensive mid-cycle assessment' }, type: 'milestone', done: true, detail: { es: 'Barthel 73, GDS 7. Progreso excelente en todas las áreas.', en: 'Barthel 73, GDS 7. Excellent progress in all areas.' } },
            { week: 12, title: { es: 'Revisión de la semana 12', en: 'Week 12 review' }, type: 'milestone', done: true, detail: { es: 'Barthel 77, GDS 6. Continuidad del plan de cuidado.', en: 'Barthel 77, GDS 6. Care plan continuity.' } },
            { week: 16, title: { es: 'Cierre de ciclo — evaluación integral', en: 'Cycle close — comprehensive assessment' }, type: 'milestone', done: true, detail: { es: 'Ciclo completo. Barthel 80, GDS 5. Discusión de renovación con familia.', en: 'Full cycle. Barthel 80, GDS 5. Renewal discussion with family.' } },
        ],
        events: [
            { date: 'Mar 29', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, text: { es: 'Sesión final del ciclo. TUG 12s.', en: 'Final session of the cycle. TUG 12s.' } },
            { date: 'Mar 27', area: { es: 'Psicología', en: 'Psychology' }, text: { es: 'Evaluación de cierre. GDS 5.', en: 'Closing assessment. GDS 5.' } },
            { date: 'Mar 26', area: { es: 'Nutrición', en: 'Nutrition' }, text: { es: 'Cierre nutricional. Adherencia 94%.', en: 'Nutritional close. Adherence 94%.' } },
            { date: 'Mar 20', area: { es: 'Médico', en: 'Doctor' }, text: { es: 'Programada evaluación integral de cierre.', en: 'Comprehensive closing assessment scheduled.' } },
        ],
        seedNotes: [
            { id: 501, author: 'Dr. Torres', role: 'Médico', date: 'Mar 27', text: { es: 'Ciclo completado con éxito. Recomiendo discusión de renovación con la familia.', en: 'Cycle completed successfully. I recommend a renewal discussion with the family.' } },
        ],
    },
    {
        id: 6, name: 'Fernando López', room: '108', age: 79, week: 7, status: 'stable',
        conditions: [{ es: 'Diabetes T2', en: 'Type 2 diabetes' }],
        careTeam: { doctor: 'Dr. Gomez', psychologist: 'Lic. Ferrer', physio: 'Ft. Salas', nutrition: 'Nut. Vidal', nurse: 'Enf. Martinez' },
        riskFlags: [
            { level: 'info', label: { es: 'Buen compromiso social', en: 'Good social engagement' } },
        ],
        vitals: {
            latest: { systolic: 126, diastolic: 78, hr: 70, temp: 36.5, spo2: 97, weight: 72.3 },
            bp: [{ week: 'S1', systolic: 130, diastolic: 82 }, { week: 'S4', systolic: 128, diastolic: 80 }, { week: 'S7', systolic: 126, diastolic: 78 }],
            hr: [{ week: 'S1', hr: 72 }, { week: 'S4', hr: 71 }, { week: 'S7', hr: 70 }],
            weight: [{ week: 'S1', weight: 72.8 }, { week: 'S4', weight: 72.5 }, { week: 'S7', weight: 72.3 }],
        },
        medications: [
            { id: 1, drug: 'Metformina', dose: '850mg', freq: { es: '2x/día', en: '2x/day' }, since: 'Ene 20', type: 'maintain', purpose: { es: 'Control glucémico', en: 'Glycemic control' }, interaction: false },
            { id: 2, drug: 'Vitamina B12', dose: '1000mcg', freq: { es: '1x/día', en: '1x/day' }, since: 'Ene 20', type: 'maintain', purpose: { es: 'Suplementación', en: 'Supplementation' }, interaction: false },
        ],
        assessments: {
            barthel: 84, gds: 5, whoqol: 72, tug: 11,
            trend: [
                { week: 'S1', barthel: 80, gds: 7, tug: 13 },
                { week: 'S4', barthel: 82, gds: 6, tug: 12 },
                { week: 'S7', barthel: 84, gds: 5, tug: 11 },
            ],
            whoqolDomains: [
                { domain: 'Física', baseline: 60, current: 70, ideal: 85 },
                { domain: 'Psicológica', baseline: 62, current: 74, ideal: 85 },
                { domain: 'Social', baseline: 64, current: 76, ideal: 85 },
                { domain: 'Ambiente', baseline: 62, current: 72, ideal: 85 },
            ],
        },
        therapies: {
            psychology: { gds: 5, gdsBaseline: 7, whoqol: 72, lastSession: 'Mar 24', note: { es: 'Ánimo estable y positivo. Buen compromiso social en actividades grupales.', en: 'Stable and positive mood. Good social engagement in group activities.' } },
            physio: { tug: 11, tugBaseline: 13, mobility: 85, adherence: 92, lastSession: 'Mar 27', note: { es: 'TUG mejoró a 11s. Buena movilidad. Rutina de fuerza en progreso.', en: 'TUG improved to 11s. Good mobility. Strength routine in progress.' } },
            nutrition: { adherence: 90, weight: 72.3, restrictions: [{ es: 'Control de carbohidratos', en: 'Carbohydrate control' }], lastSession: 'Mar 25', note: { es: 'Peso estable. Adherencia 90%. Buen control glucémico con dieta.', en: 'Weight stable. Adherence 90%. Good glycemic control with diet.' } },
        },
        alerts: [
            { id: 1, severity: 'info', area: { es: 'Clínico', en: 'Clinical' }, message: { es: 'Glucemia bien controlada — sin ajustes', en: 'Blood glucose well controlled — no adjustments' }, time: { es: 'hace 4d', en: '4d ago' }, detail: { es: 'Glucosa en ayunas dentro de objetivo. HbA1c 6.6%. Continuar plan actual.', en: 'Fasting glucose within target. HbA1c 6.6%. Continue current plan.' } },
        ],
        incidents: [],
        timeline: [
            { week: 1, title: { es: 'Ingreso y evaluación basal', en: 'Admission and baseline assessment' }, type: 'milestone', done: true, detail: { es: 'Barthel 80, GDS 7. Metformina continuada.', en: 'Barthel 80, GDS 7. Metformina continued.' } },
            { week: 4, title: { es: 'Revisión intermedia', en: 'Interim review' }, type: 'clinical', done: true, detail: { es: 'Buen progreso. Glucemia estable.', en: 'Good progress. Blood glucose stable.' } },
            { week: 7, title: { es: 'Semana actual', en: 'Current week' }, type: 'clinical', done: true, detail: { es: 'Barthel 84. Excelente compromiso social.', en: 'Barthel 84. Excellent social engagement.' } },
            { week: 8, title: { es: 'Evaluación integral de medio ciclo', en: 'Comprehensive mid-cycle assessment' }, type: 'upcoming', done: false, detail: { es: 'Evaluación de todas las áreas.', en: 'Assessment of all areas.' } },
            { week: 16, title: { es: 'Evaluación de cierre de ciclo', en: 'Cycle close assessment' }, type: 'upcoming', done: false, detail: { es: 'Reporte integral final.', en: 'Final comprehensive report.' } },
        ],
        events: [
            { date: 'Mar 27', area: { es: 'Fisioterapia', en: 'Physiotherapy' }, text: { es: 'Rutina de fuerza. TUG 11s.', en: 'Strength routine. TUG 11s.' } },
            { date: 'Mar 25', area: { es: 'Nutrición', en: 'Nutrition' }, text: { es: 'Control glucémico con dieta. Adherencia 90%.', en: 'Glycemic control with diet. Adherence 90%.' } },
            { date: 'Mar 24', area: { es: 'Psicología', en: 'Psychology' }, text: { es: 'Sesión grupal. Buen compromiso social.', en: 'Group session. Good social engagement.' } },
        ],
        seedNotes: [
            { id: 601, author: 'Dr. Gomez', role: 'Médico Familiar', date: 'Mar 24', text: { es: 'Glucemia bien controlada. Sin cambios de medicación. Paciente motivado.', en: 'Blood glucose well controlled. No medication changes. Motivated patient.' } },
        ],
    },
]

/* ================================================================
   STYLE CONFIGS  (module scope — plain strings, mapped in component)
   ================================================================ */
const STATUS_META = {
    stable: { key: 'stable', dot: 'bg-emerald-500', text: 'text-emerald-700', chip: 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-700' },
    monitor: { key: 'monitor', dot: 'bg-amber-500', text: 'text-amber-700', chip: 'bg-amber-500/10 border border-amber-500/20 text-amber-700' },
    urgent: { key: 'urgent', dot: 'bg-red-500', text: 'text-red-700', chip: 'bg-red-500/10 border border-red-500/20 text-red-700' },
}

const SEVERITY_STYLE = {
    critical: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-500/10', border: 'border-red-500/20', badge: 'bg-red-500/10 text-red-700 border border-red-500/20' },
    warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/20', badge: 'bg-amber-500/10 text-amber-700 border border-amber-500/20' },
    info: { icon: Info, color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', badge: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' },
    moderate: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/20', badge: 'bg-amber-500/10 text-amber-700 border border-amber-500/20' },
    minor: { icon: Info, color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', badge: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' },
}

const FLAG_STYLE = {
    critical: { color: 'text-red-600', bg: 'bg-red-500/10', border: 'border-red-500/20', icon: ShieldAlert },
    warning: { color: 'text-amber-600', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: AlertTriangle },
    info: { color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: Info },
}

const MED_TYPE_STYLE = {
    start: { label: { es: 'Iniciado', en: 'Started' }, color: 'text-emerald-700', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    increase: { label: { es: 'Aumentado', en: 'Increased' }, color: 'text-amber-700', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    decrease: { label: { es: 'Reducido', en: 'Reduced' }, color: 'text-blue-700', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    maintain: { label: { es: 'Mantenido', en: 'Maintained' }, color: 'text-brand-muted', bg: 'bg-black/[0.06]', border: 'border-black/10' },
    review: { label: { es: 'En revisión', en: 'Under review' }, color: 'text-brand-primary', bg: 'bg-brand-primary/10', border: 'border-brand-primary/20' },
}

// Display labels for values that also serve as logic keys (never mutate the keys themselves)
const SEVERITY_LABELS = {
    critical: { es: 'Crítico', en: 'Critical' },
    warning: { es: 'Vigilar', en: 'Watch' },
    info: { es: 'Info', en: 'Info' },
    moderate: { es: 'Moderado', en: 'Moderate' },
    minor: { es: 'Menor', en: 'Minor' },
}

const STAGE_LABELS = {
    reported: { es: 'Reportado', en: 'Reported' },
    reviewed: { es: 'Revisado', en: 'Reviewed' },
    escalated: { es: 'Escalado', en: 'Escalated' },
    resolved: { es: 'Resuelto', en: 'Resolved' },
}

const ROLE_LABELS = {
    'Médico': { es: 'Médico', en: 'Doctor' },
    'Médico Familiar': { es: 'Médico familiar', en: 'Family physician' },
    'Psicología': { es: 'Psicología', en: 'Psychology' },
    'Fisioterapia': { es: 'Fisioterapia', en: 'Physiotherapy' },
    'Nutrición': { es: 'Nutrición', en: 'Nutrition' },
    'Enfermería': { es: 'Enfermería', en: 'Nursing' },
    'Gerontología': { es: 'Gerontología', en: 'Gerontology' },
}

const DOMAIN_LABELS = {
    'Física': { es: 'Física', en: 'Physical' },
    'Psicológica': { es: 'Psicológica', en: 'Psychological' },
    'Social': { es: 'Social', en: 'Social' },
    'Ambiente': { es: 'Ambiente', en: 'Environment' },
}

const ESCALATION_STEPS = ['reported', 'reviewed', 'escalated', 'resolved']

const TOOLTIP_STYLE = { fontSize: 12, background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.7)', borderRadius: 16, boxShadow: '0 8px 22px rgba(36,20,82,0.12)', backdropFilter: 'blur(20px)' }

const NOTES_STORAGE_KEY = 'patient360_notes'

function loadStoredNotes() {
    try {
        const data = localStorage.getItem(NOTES_STORAGE_KEY)
        return data ? JSON.parse(data) : {}
    } catch { return {} }
}

/* ================================================================
   MAIN COMPONENT
   ================================================================ */
export default function Patient360Dashboard() {
    const { t } = useLanguage()
    const [activeSection, setActiveSection] = useState('overview')
    const [selectedResident, setSelectedResident] = useState(RESIDENTS[0])
    const [selectedMed, setSelectedMed] = useState(null)
    const [selectedAlert, setSelectedAlert] = useState(null)
    const [selectedIncident, setSelectedIncident] = useState(null)
    const [selectedMilestone, setSelectedMilestone] = useState(null)

    // Team notes: seeded per resident, extra notes persisted to localStorage
    const [extraNotes, setExtraNotes] = useState(() => loadStoredNotes())
    const [noteForm, setNoteForm] = useState({ author: '', role: 'Médico', text: '' })
    const [noteSaved, setNoteSaved] = useState(false)

    useEffect(() => {
        try { localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(extraNotes)) } catch { /* ignore quota */ }
    }, [extraNotes])

    const r = selectedResident
    const st = STATUS_META[r.status]
    const statusLabel = t({ es: { stable: 'Estable', monitor: 'Monitoreo', urgent: 'Urgente' }[r.status], en: { stable: 'Stable', monitor: 'Monitor', urgent: 'Urgent' }[r.status] })

    const residentNotes = [...(extraNotes[r.id] || []), ...r.seedNotes]

    const handleAddNote = () => {
        if (!noteForm.text.trim()) return
        const entry = {
            id: Date.now(),
            author: noteForm.author.trim() || t({ es: 'Clínico', en: 'Clinician' }),
            role: noteForm.role,
            date: new Date().toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
            text: noteForm.text.trim(),
        }
        setExtraNotes(prev => ({ ...prev, [r.id]: [entry, ...(prev[r.id] || [])] }))
        setNoteForm({ author: '', role: noteForm.role, text: '' })
        setNoteSaved(true)
        setTimeout(() => setNoteSaved(false), 2500)
    }

    const handleDeleteNote = (id) => {
        setExtraNotes(prev => ({ ...prev, [r.id]: (prev[r.id] || []).filter(n => n.id !== id) }))
    }

    const useLive = flags.api.alerts && !flags.demoMode
    const alertNotifs = useAlertNotifications(useLive)

    return (
        <DashboardShell
            roleId="patient-360"
            roleTag={t({ es: 'Paciente 360° — Expediente unificado', en: 'Patient 360° — Unified Record' })}
            title={t({ es: 'Expediente clínico 360°', en: '360° Clinical Record' })}
            tagline={t({ es: 'La fuente única de verdad de cada residente', en: 'The single source of truth for each resident' })}
            badges={[]}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            notifications={useLive ? alertNotifs : r.alerts.map(a => ({ ...a, message: t(a.message), area: t(a.area), time: t(a.time) }))}
        >
            {/* ── RESIDENT SELECTOR BAR ── */}
            <div className="glass-card p-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-brand-accent" />
                        <span className="text-sm font-semibold text-brand-dark">{t({ es: 'Residente:', en: 'Resident:' })}</span>
                    </div>
                    <div className="relative">
                        <select
                            value={r.id}
                            onChange={e => setSelectedResident(RESIDENTS.find(x => x.id === Number(e.target.value)))}
                            className="appearance-none glass-input px-4 py-2 pr-8 text-sm font-medium text-brand-dark focus:outline-none"
                        >
                            {RESIDENTS.map(x => (
                                <option key={x.id} value={x.id}>{x.name} ({t({ es: 'Hab.', en: 'Room' })} {x.room})</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                        <span>{t({ es: 'Edad:', en: 'Age:' })} <strong className="text-brand-dark">{r.age}</strong></span>
                        <span>{t({ es: 'Semana:', en: 'Week:' })} <strong className="text-brand-dark">{r.week}/16</strong></span>
                        <span>{t({ es: 'Médico:', en: 'Doctor:' })} <strong className="text-brand-dark">{r.careTeam.doctor}</strong></span>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <span className={'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ' + st.chip}>
                            <span className={'w-2 h-2 rounded-full ' + st.dot} /> {statusLabel}
                        </span>
                    </div>
                </div>
            </div>

            {useLive && activeSection === 'overview' && <UnifiedRecordPanel />}
            {useLive && activeSection === 'overview' && <CareCyclePanel />}
            {activeSection === 'overview' && <OverviewSection t={t} r={r} statusLabel={statusLabel} st={st} onOpenAlerts={() => setActiveSection('alerts')} />}
            {useLive && activeSection === 'clinical' && <ResidentDataPanel show="vitals" />}
            {useLive && activeSection === 'clinical' && <ResidentDataPanel show="medications" />}
            {activeSection === 'clinical' && <ClinicalSection t={t} r={r} onSelectMed={setSelectedMed} />}
            {useLive && activeSection === 'assessments' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <AssessmentPanel show="barthel" />
                    <AssessmentPanel show="gds" />
                </div>
            )}
            {activeSection === 'assessments' && <AssessmentsSection t={t} r={r} />}
            {activeSection === 'therapies' && <TherapiesSection t={t} r={r} />}
            {useLive && activeSection === 'alerts' && <ResidentDataPanel show="alerts" />}
            {useLive && activeSection === 'alerts' && <ResidentDataPanel show="incidents" />}
            {activeSection === 'alerts' && <AlertsSection t={t} r={r} onSelectAlert={setSelectedAlert} onSelectIncident={setSelectedIncident} />}
            {activeSection === 'timeline' && <TimelineSection t={t} r={r} onSelectMilestone={setSelectedMilestone} />}
            {useLive && activeSection === 'notes' && <ResidentDataPanel show="notes" />}
            {activeSection === 'notes' && (
                <NotesSection
                    t={t}
                    notes={residentNotes}
                    form={noteForm}
                    setForm={setNoteForm}
                    onAdd={handleAddNote}
                    onDelete={handleDeleteNote}
                    saved={noteSaved}
                    persistedIds={(extraNotes[r.id] || []).map(n => n.id)}
                />
            )}

            {/* ── MODALS ── */}
            {selectedMed && (
                <Modal onClose={() => setSelectedMed(null)}>
                    <MedDetailModal t={t} med={selectedMed} onClose={() => setSelectedMed(null)} />
                </Modal>
            )}
            {selectedAlert && (
                <Modal onClose={() => setSelectedAlert(null)}>
                    <AlertDetailModal t={t} alert={selectedAlert} onClose={() => setSelectedAlert(null)} />
                </Modal>
            )}
            {selectedIncident && (
                <Modal onClose={() => setSelectedIncident(null)}>
                    <IncidentDetailModal t={t} incident={selectedIncident} onClose={() => setSelectedIncident(null)} />
                </Modal>
            )}
            {selectedMilestone && (
                <Modal onClose={() => setSelectedMilestone(null)}>
                    <MilestoneDetailModal t={t} milestone={selectedMilestone} onClose={() => setSelectedMilestone(null)} />
                </Modal>
            )}
        </DashboardShell>
    )
}

/* ================================================================
   SECTION: OVERVIEW
   ================================================================ */
function OverviewSection({ t, r, statusLabel, st, onOpenAlerts }) {
    const a = r.assessments
    const adherence = Math.round((r.therapies.psychology.whoqol * 0 + r.therapies.nutrition.adherence + r.therapies.physio.adherence) / 2)
    const kpis = [
        { label: 'Barthel', value: a.barthel, suffix: '/100', accent: 'text-violeta-txt', hint: t({ es: 'Independencia funcional', en: 'Functional independence' }) },
        { label: 'GDS', value: a.gds, suffix: '/15', accent: 'text-turquesa-txt', hint: t({ es: 'Escala de depresión', en: 'Depression scale' }) },
        { label: 'WHOQOL', value: a.whoqol, suffix: '/100', accent: 'text-azul-txt', hint: t({ es: 'Calidad de vida', en: 'Quality of life' }) },
        { label: t({ es: 'Adherencia', en: 'Adherence' }), value: adherence, suffix: '%', accent: 'text-violeta-txt', hint: t({ es: 'Promedio terapias', en: 'Therapy average' }) },
    ]
    const progress = Math.round((r.week / 16) * 100)

    return (
        <div className="space-y-6">
            {/* Resident header hero */}
            <div className="glass-card overflow-hidden relative">
                <div className="lv-aura lv-aura--violeta" style={{ width: 220, height: 220, top: -80, right: -40 }} />
                <div className="lv-aura lv-aura--turquesa" style={{ width: 180, height: 180, bottom: -70, left: -30 }} />
                <div className="relative px-6 py-5">
                    <div className="flex items-start gap-4 flex-wrap">
                        <div className={'w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 ' + st.chip}>
                            <User className={'w-8 h-8 ' + st.text} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 flex-wrap">
                                <h3 className="text-xl font-bold font-display text-brand-dark">{r.name}</h3>
                                <span className={'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ' + st.chip}>
                                    <span className={'w-2 h-2 rounded-full ' + st.dot} /> {statusLabel}
                                </span>
                            </div>
                            <p className="text-sm text-brand-muted mt-1 flex items-center gap-3 flex-wrap">
                                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {t({ es: 'Habitación', en: 'Room' })} {r.room}</span>
                                <span>{t({ es: 'Edad', en: 'Age' })} {r.age}</span>
                                <span className="flex items-center gap-1"><Stethoscope className="w-3.5 h-3.5" /> {r.careTeam.doctor}</span>
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                                {r.conditions.map((c, i) => (
                                    <span key={i} className="text-[11px] font-medium px-2.5 py-1 glass-chip text-brand-dark">{t(c)}</span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 16-week progress bar */}
                    <div className="mt-5">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">{t({ es: 'Progreso del ciclo', en: 'Cycle progress' })}</span>
                            <span className="text-[11px] font-semibold text-brand-dark">{t({ es: 'Semana', en: 'Week' })} {r.week} / 16</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-black/[0.06] overflow-hidden">
                            <div className="h-2.5 rounded-full bg-lv-gradient transition-all" style={{ width: progress + '%' }} />
                        </div>
                        <div className="flex justify-between mt-1 text-[9px] text-brand-muted">
                            <span>{t({ es: 'S1', en: 'W1' })}</span><span>{t({ es: 'S4', en: 'W4' })}</span><span>{t({ es: 'S8', en: 'W8' })}</span><span>{t({ es: 'S12', en: 'W12' })}</span><span>{t({ es: 'S16', en: 'W16' })}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* KPI tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {kpis.map((k, i) => (
                    <div key={i} className="glass-card p-4">
                        <p className="text-[11px] text-brand-muted uppercase font-semibold tracking-wider">{k.label}</p>
                        <p className={'text-3xl font-bold font-display mt-1 ' + k.accent}>{k.value}<span className="text-base text-brand-muted font-normal">{k.suffix}</span></p>
                        <p className="text-[10px] text-brand-muted mt-1">{k.hint}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Risk flags */}
                <SectionCard title={t({ es: 'Banderas de riesgo', en: 'Risk flags' })} icon={ShieldAlert} subtitle={r.riskFlags.length + ' ' + t({ es: 'activas', en: 'active' })}>
                    {r.riskFlags.length === 0 ? (
                        <div className="text-center py-6">
                            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                            <p className="text-sm font-medium text-brand-dark">{t({ es: 'Sin banderas de riesgo', en: 'No risk flags' })}</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {r.riskFlags.map((f, i) => {
                                const cfg = FLAG_STYLE[f.level]
                                const Icon = cfg.icon
                                return (
                                    <div key={i} className={'flex items-start gap-2.5 p-3 rounded-2xl border ' + cfg.bg + ' ' + cfg.border}>
                                        <Icon className={'w-4 h-4 mt-0.5 flex-shrink-0 ' + cfg.color} />
                                        <p className="text-xs font-medium text-brand-dark">{t(f.label)}</p>
                                    </div>
                                )
                            })}
                            <button onClick={onOpenAlerts} className="w-full mt-1 flex items-center justify-center gap-1.5 px-3 py-2 glass-btn text-brand-dark text-xs font-medium">
                                <AlertTriangle className="w-3.5 h-3.5 text-brand-accent" /> {t({ es: 'Ver alertas e incidentes', en: 'View alerts & incidents' })}
                            </button>
                        </div>
                    )}
                </SectionCard>

                {/* Care team */}
                <SectionCard title={t({ es: 'Equipo de cuidado', en: 'Care team' })} icon={Users2} subtitle={t({ es: 'Disciplinas asignadas', en: 'Assigned disciplines' })}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <TeamMember icon={Stethoscope} role={t({ es: 'Médico', en: 'Doctor' })} name={r.careTeam.doctor} />
                        <TeamMember icon={Brain} role={t({ es: 'Psicología', en: 'Psychology' })} name={r.careTeam.psychologist} />
                        <TeamMember icon={Dumbbell} role={t({ es: 'Fisioterapia', en: 'Physio' })} name={r.careTeam.physio} />
                        <TeamMember icon={Salad} role={t({ es: 'Nutrición', en: 'Nutrition' })} name={r.careTeam.nutrition} />
                        <TeamMember icon={HeartPulse} role={t({ es: 'Enfermería', en: 'Nursing' })} name={r.careTeam.nurse} />
                    </div>
                </SectionCard>
            </div>
        </div>
    )
}

function TeamMember({ icon: Icon, role, name }) {
    return (
        <div className="glass-panel flex items-center gap-2.5 p-3">
            <div className="w-9 h-9 rounded-xl bg-white/50 border border-white/60 flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4 text-brand-accent" />
            </div>
            <div className="min-w-0">
                <p className="text-[10px] text-brand-muted uppercase tracking-wider">{role}</p>
                <p className="text-xs font-medium text-brand-dark truncate">{name}</p>
            </div>
        </div>
    )
}

/* ================================================================
   SECTION: CLINICAL
   ================================================================ */
function ClinicalSection({ t, r, onSelectMed }) {
    const v = r.vitals.latest
    const bpOk = v.systolic < 140 && v.diastolic < 90
    const spo2Ok = v.spo2 >= 95
    const tempOk = v.temp >= 36.0 && v.temp <= 37.5
    const hrOk = v.hr >= 60 && v.hr <= 100
    const bpData = r.vitals.bp.map(d => ({ ...d, week: t({ es: d.week, en: d.week.replace('S', 'W') }) }))
    const weightData = r.vitals.weight.map(d => ({ ...d, week: t({ es: d.week, en: d.week.replace('S', 'W') }) }))

    return (
        <div className="space-y-6">
            {/* Vital sign cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <VitalCard icon={HeartPulse} label={t({ es: 'Presión', en: 'BP' })} value={v.systolic + '/' + v.diastolic} unit="mmHg" ok={bpOk} target="<140/90" />
                <VitalCard icon={Activity} label={t({ es: 'F. Cardíaca', en: 'HR' })} value={v.hr} unit="bpm" ok={hrOk} target="60-100" />
                <VitalCard icon={Thermometer} label={t({ es: 'Temp', en: 'Temp' })} value={v.temp} unit="°C" ok={tempOk} target="36-37.5" />
                <VitalCard icon={Wind} label="SpO2" value={v.spo2} unit="%" ok={spo2Ok} target=">95%" />
                <VitalCard icon={Weight} label={t({ es: 'Peso', en: 'Weight' })} value={v.weight} unit="kg" ok={true} target="" />
                <VitalCard icon={Droplets} label={t({ es: 'Diastólica', en: 'Diastolic' })} value={v.diastolic} unit="mmHg" ok={v.diastolic < 90} target="<90" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Vitals trend */}
                <SectionCard title={t({ es: 'Tendencia de presión arterial', en: 'Blood pressure trend' })} icon={HeartPulse} subtitle={r.name}>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={bpData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={[60, 180]} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <ReferenceLine y={140} stroke="#ef4444" strokeDasharray="4 4" label={{ value: t({ es: 'Máx sistólica', en: 'Systolic max' }), position: 'insideTopLeft', fontSize: 10, fill: '#ef4444' }} />
                                <Line type="monotone" dataKey="systolic" stroke="#8B3FD9" strokeWidth={2} name={t({ es: 'Sistólica', en: 'Systolic' })} dot={{ r: 3 }} />
                                <Line type="monotone" dataKey="diastolic" stroke="#2FD4C6" strokeWidth={2} name={t({ es: 'Diastólica', en: 'Diastolic' })} dot={{ r: 3 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </SectionCard>

                {/* Weight trend */}
                <SectionCard title={t({ es: 'Tendencia de peso', en: 'Weight trend' })} icon={Weight} subtitle={r.name}>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={weightData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={['dataMin - 2', 'dataMax + 2']} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <Line type="monotone" dataKey="weight" stroke="#5B8DE5" strokeWidth={2} name={t({ es: 'Peso (kg)', en: 'Weight (kg)' })} dot={{ r: 3 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </SectionCard>
            </div>

            {/* Conditions chips + Medications */}
            <SectionCard title={t({ es: 'Condiciones activas', en: 'Active conditions' })} icon={ClipboardList} subtitle={r.conditions.length + ' ' + t({ es: 'diagnósticos', en: 'diagnoses' })}>
                <div className="flex flex-wrap gap-2">
                    {r.conditions.map((c, i) => (
                        <span key={i} className="text-xs font-medium px-3 py-1.5 glass-chip text-brand-dark">{t(c)}</span>
                    ))}
                </div>
            </SectionCard>

            <SectionCard title={t({ es: 'Medicación actual', en: 'Current medications' })} icon={Pill} subtitle={r.name + ' — ' + r.medications.length + ' ' + t({ es: 'medicamentos', en: 'medications' })}>
                <div className="space-y-2">
                    {r.medications.map(m => {
                        const ms = MED_TYPE_STYLE[m.type] || MED_TYPE_STYLE.maintain
                        return (
                            <div key={m.id} onClick={() => onSelectMed(m)} className="flex items-center gap-3 p-3 glass-panel glass-hover cursor-pointer group">
                                <div className={'w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border ' + ms.bg + ' ' + ms.border}>
                                    <Pill className={'w-4 h-4 ' + ms.color} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm font-semibold text-brand-dark">{m.drug}</span>
                                        <span className="text-[10px] text-brand-muted">{m.dose} · {t(m.freq)}</span>
                                        <span className={'text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full border ' + ms.bg + ' ' + ms.border + ' ' + ms.color}>{t(ms.label)}</span>
                                    </div>
                                    <p className="text-xs text-brand-muted mt-0.5">{t(m.purpose)} · {t({ es: 'desde', en: 'since' })} {m.since}</p>
                                </div>
                                {m.interaction && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20">{t({ es: 'Interacción', en: 'Interaction' })}</span>
                                )}
                                <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        )
                    })}
                </div>
            </SectionCard>
        </div>
    )
}

function VitalCard({ icon: Icon, label, value, unit, ok, target }) {
    return (
        <div className={'p-3 text-center ' + (ok ? 'glass-card' : 'rounded-3xl border bg-red-500/10 border-red-500/20')}>
            <Icon className={'w-4 h-4 mx-auto mb-1 ' + (ok ? 'text-brand-accent' : 'text-red-500')} />
            <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider">{label}</p>
            <p className={'font-display text-lg font-bold mt-0.5 ' + (ok ? 'text-brand-dark' : 'text-red-600')}>{value}</p>
            {unit && <p className="text-[10px] text-brand-muted">{unit}</p>}
            {target && <p className="text-[9px] text-brand-muted mt-0.5">{target}</p>}
        </div>
    )
}

/* ================================================================
   SECTION: ASSESSMENTS
   ================================================================ */
function AssessmentsSection({ t, r }) {
    const a = r.assessments
    const barthelDelta = a.trend.length > 1 ? a.trend[a.trend.length - 1].barthel - a.trend[0].barthel : 0
    const gdsDelta = a.trend.length > 1 ? a.trend[a.trend.length - 1].gds - a.trend[0].gds : 0
    const tugDelta = a.trend.length > 1 ? a.trend[a.trend.length - 1].tug - a.trend[0].tug : 0
    const trendData = a.trend.map(d => ({ ...d, week: t({ es: d.week, en: d.week.replace('S', 'W') }) }))
    const whoqolData = a.whoqolDomains.map(d => ({ ...d, domain: t(DOMAIN_LABELS[d.domain] || d.domain) }))

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Barthel & GDS line chart */}
                <SectionCard title={t({ es: 'Barthel y GDS · 16 semanas', en: 'Barthel & GDS · 16 weeks' })} icon={BarChart3} subtitle={t({ es: 'Independencia funcional y ánimo', en: 'Functional independence & mood' })}>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trendData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                                <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <ReferenceLine y={10} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: t({ es: 'Riesgo GDS', en: 'GDS risk' }), position: 'insideBottomLeft', fontSize: 10, fill: '#f59e0b' }} />
                                <Line type="monotone" dataKey="barthel" stroke="#8B3FD9" strokeWidth={2} name="Barthel" dot={{ r: 3 }} />
                                <Line type="monotone" dataKey="gds" stroke="#2FD4C6" strokeWidth={2} name="GDS" dot={{ r: 3 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                        <DeltaTile t={t} label="Barthel" value={a.barthel} delta={barthelDelta} higherBetter accent="text-violeta-txt" />
                        <DeltaTile t={t} label="GDS" value={a.gds} delta={gdsDelta} higherBetter={false} accent="text-turquesa-txt" />
                    </div>
                </SectionCard>

                {/* WHOQOL radar */}
                <SectionCard title={t({ es: 'WHOQOL-BREF · dominios', en: 'WHOQOL-BREF · domains' })} icon={Brain} subtitle={t({ es: 'Basal vs actual vs ideal', en: 'Baseline vs current vs ideal' })}>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart data={whoqolData} margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
                                <PolarGrid stroke="rgba(36,20,82,0.12)" />
                                <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11, fill: '#6B5B95' }} />
                                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9, fill: '#9ca3af' }} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <Radar name={t({ es: 'Basal', en: 'Baseline' })} dataKey="baseline" stroke="#5B8DE5" fill="#5B8DE5" fillOpacity={0.12} strokeWidth={2} />
                                <Radar name={t({ es: 'Actual', en: 'Current' })} dataKey="current" stroke="#8B3FD9" fill="#8B3FD9" fillOpacity={0.22} strokeWidth={2} />
                                <Radar name={t({ es: 'Ideal', en: 'Ideal' })} dataKey="ideal" stroke="#2FD4C6" fill="#2FD4C6" fillOpacity={0.06} strokeWidth={2} strokeDasharray="4 4" />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </SectionCard>
            </div>

            {/* TUG / mobility line */}
            <SectionCard title={t({ es: 'TUG y movilidad · 16 semanas', en: 'TUG & mobility · 16 weeks' })} icon={Dumbbell} subtitle={t({ es: 'Timed Up & Go (segundos, menor es mejor)', en: 'Timed Up & Go (seconds, lower is better)' })}>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(36,20,82,0.08)" />
                            <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                            <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" domain={['dataMin - 2', 'dataMax + 2']} />
                            <Tooltip contentStyle={TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <ReferenceLine y={20} stroke="#ef4444" strokeDasharray="4 4" label={{ value: t({ es: 'Riesgo de caída', en: 'Fall risk' }), position: 'insideTopLeft', fontSize: 10, fill: '#ef4444' }} />
                            <Line type="monotone" dataKey="tug" stroke="#8B3FD9" strokeWidth={2} name={t({ es: 'TUG (s)', en: 'TUG (s)' })} dot={{ r: 3 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-3">
                    <DeltaTile t={t} label={t({ es: 'TUG actual', en: 'Current TUG' })} value={a.tug + 's'} delta={tugDelta} higherBetter={false} accent="text-violeta-txt" />
                </div>
            </SectionCard>
        </div>
    )
}

function DeltaTile({ t, label, value, delta, higherBetter, accent }) {
    const improved = higherBetter ? delta > 0 : delta < 0
    const flat = delta === 0
    const TrendIcon = flat ? Minus : (improved ? TrendingUp : TrendingDown)
    const trendColor = flat ? 'text-brand-muted' : (improved ? 'text-emerald-600' : 'text-red-600')
    const sign = delta > 0 ? '+' : ''
    return (
        <div className="glass-panel p-3">
            <p className="text-[10px] text-brand-muted uppercase font-semibold tracking-wider">{label}</p>
            <p className={'text-2xl font-bold font-display mt-0.5 ' + accent}>{value}</p>
            <p className={'text-[11px] font-medium mt-0.5 flex items-center gap-1 ' + trendColor}>
                <TrendIcon className="w-3 h-3" /> {sign}{delta} {label.includes('TUG') ? 's' : 'pts'} {t({ es: 'vs basal', en: 'vs baseline' })}
            </p>
        </div>
    )
}

/* ================================================================
   SECTION: THERAPIES
   ================================================================ */
function TherapiesSection({ t, r }) {
    const th = r.therapies
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Psychology */}
                <TherapyCard
                    icon={Brain}
                    title={t({ es: 'Psicología', en: 'Psychology' })}
                    specialist={r.careTeam.psychologist}
                    lastSession={th.psychology.lastSession}
                    note={t(th.psychology.note)}
                    metrics={[
                        { label: 'GDS', value: th.psychology.gds, sub: t({ es: 'basal', en: 'baseline' }) + ' ' + th.psychology.gdsBaseline, improved: th.psychology.gds < th.psychology.gdsBaseline },
                        { label: 'WHOQOL', value: th.psychology.whoqol, sub: '/100', improved: th.psychology.whoqol >= 60 },
                    ]}
                />
                {/* Physio */}
                <TherapyCard
                    icon={Dumbbell}
                    title={t({ es: 'Fisioterapia', en: 'Physiotherapy' })}
                    specialist={r.careTeam.physio}
                    lastSession={th.physio.lastSession}
                    note={t(th.physio.note)}
                    metrics={[
                        { label: 'TUG', value: th.physio.tug + 's', sub: t({ es: 'basal', en: 'baseline' }) + ' ' + th.physio.tugBaseline + 's', improved: th.physio.tug < th.physio.tugBaseline },
                        { label: t({ es: 'Movilidad', en: 'Mobility' }), value: th.physio.mobility, sub: '/100', improved: th.physio.mobility >= 60 },
                        { label: t({ es: 'Adherencia', en: 'Adherence' }), value: th.physio.adherence + '%', sub: t({ es: 'sesiones', en: 'sessions' }), improved: th.physio.adherence >= 80 },
                    ]}
                />
                {/* Nutrition */}
                <TherapyCard
                    icon={Salad}
                    title={t({ es: 'Nutrición', en: 'Nutrition' })}
                    specialist={r.careTeam.nutrition}
                    lastSession={th.nutrition.lastSession}
                    note={t(th.nutrition.note)}
                    metrics={[
                        { label: t({ es: 'Adherencia', en: 'Adherence' }), value: th.nutrition.adherence + '%', sub: t({ es: 'comidas', en: 'meals' }), improved: th.nutrition.adherence >= 80 },
                        { label: t({ es: 'Peso', en: 'Weight' }), value: th.nutrition.weight + 'kg', sub: t({ es: 'actual', en: 'current' }), improved: true },
                    ]}
                    restrictions={th.nutrition.restrictions.map(x => t(x))}
                    restrictionsLabel={t({ es: 'Restricciones', en: 'Restrictions' })}
                />
            </div>
        </div>
    )
}

function TherapyCard({ icon: Icon, title, specialist, lastSession, note, metrics, restrictions, restrictionsLabel }) {
    return (
        <div className="glass-card overflow-hidden">
            <div className="px-5 py-4 border-b hairline flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/50 border border-white/60 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-brand-accent" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-brand-dark">{title}</h3>
                    <p className="text-[11px] text-brand-muted">{specialist}</p>
                </div>
            </div>
            <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                    {metrics.map((m, i) => (
                        <div key={i} className="glass-panel p-3">
                            <p className="text-[10px] text-brand-muted uppercase tracking-wider">{m.label}</p>
                            <p className={'text-xl font-bold font-display mt-0.5 ' + (m.improved ? 'text-emerald-600' : 'text-amber-600')}>{m.value}</p>
                            <p className="text-[9px] text-brand-muted">{m.sub}</p>
                        </div>
                    ))}
                </div>
                {restrictions && restrictions.length > 0 && (
                    <div>
                        <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1.5">{restrictionsLabel}</p>
                        <div className="flex flex-wrap gap-1.5">
                            {restrictions.map((c, i) => (
                                <span key={i} className="text-[10px] font-medium px-2 py-0.5 glass-chip text-brand-dark">{c}</span>
                            ))}
                        </div>
                    </div>
                )}
                <div>
                    <p className="text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {lastSession}
                    </p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-xs text-brand-dark leading-relaxed">{note}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

/* ================================================================
   SECTION: ALERTS & INCIDENTS
   ================================================================ */
function AlertsSection({ t, r, onSelectAlert, onSelectIncident }) {
    const severityRank = { critical: 0, warning: 1, info: 2 }
    const sortedAlerts = [...r.alerts].sort((a, b) => (severityRank[a.severity] ?? 3) - (severityRank[b.severity] ?? 3))

    return (
        <div className="space-y-6">
            {/* Consolidated alert feed */}
            <SectionCard title={t({ es: 'Alertas consolidadas', en: 'Consolidated alerts' })} icon={AlertTriangle} subtitle={r.name + ' — ' + t({ es: 'ordenadas por severidad', en: 'sorted by severity' })}>
                {sortedAlerts.length === 0 ? (
                    <EmptyState t={t} label={t({ es: 'Sin alertas activas', en: 'No active alerts' })} />
                ) : (
                    <div className="space-y-2">
                        {sortedAlerts.map(a => {
                            const cfg = SEVERITY_STYLE[a.severity]
                            const Icon = cfg.icon
                            return (
                                <div key={a.id} onClick={() => onSelectAlert(a)} className={'flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer glass-hover ' + cfg.bg + ' ' + cfg.border}>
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
                )}
            </SectionCard>

            {/* Incidents timeline with escalation */}
            <SectionCard title={t({ es: 'Línea de incidentes', en: 'Incident timeline' })} icon={ShieldAlert} subtitle={r.incidents.length + ' ' + t({ es: 'registrados', en: 'recorded' })}>
                {r.incidents.length === 0 ? (
                    <EmptyState t={t} label={t({ es: 'Sin incidentes registrados', en: 'No incidents recorded' })} />
                ) : (
                    <div className="space-y-3">
                        {r.incidents.map(inc => {
                            const ss = SEVERITY_STYLE[inc.severity] || SEVERITY_STYLE.minor
                            return (
                                <div key={inc.id} onClick={() => onSelectIncident(inc)} className={'p-4 rounded-2xl border cursor-pointer glass-hover ' + ss.bg + ' ' + ss.border}>
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className={'text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ' + ss.badge}>{t(SEVERITY_LABELS[inc.severity] || inc.severity)}</span>
                                            <span className="text-sm font-semibold text-brand-dark">{t(inc.type)}</span>
                                        </div>
                                        <span className="text-[10px] text-brand-muted">{inc.date}</span>
                                    </div>
                                    <p className="text-xs text-brand-muted mb-3">{t(inc.summary)}</p>
                                    <EscalationPipeline t={t} stages={inc.escalation} />
                                </div>
                            )
                        })}
                    </div>
                )}
            </SectionCard>
        </div>
    )
}

function EscalationPipeline({ t, stages }) {
    const labels = {
        reported: t({ es: 'Reportado', en: 'Reported' }),
        reviewed: t({ es: 'Revisado', en: 'Reviewed' }),
        escalated: t({ es: 'Escalado', en: 'Escalated' }),
        resolved: t({ es: 'Resuelto', en: 'Resolved' }),
    }
    const reached = new Set(stages)
    const isResolved = reached.has('resolved')
    return (
        <div className="flex items-center gap-1">
            {ESCALATION_STEPS.map((step, i) => {
                const active = reached.has(step)
                const isEscalatedStuck = step === 'escalated' && active && !isResolved
                const dotColor = active
                    ? (isEscalatedStuck ? 'bg-amber-500' : (isResolved ? 'bg-emerald-500' : 'bg-brand-primary'))
                    : 'bg-black/[0.12]'
                const textColor = active ? (isEscalatedStuck ? 'text-amber-700' : (isResolved ? 'text-emerald-700' : 'text-brand-dark')) : 'text-brand-muted'
                return (
                    <div key={step} className="flex items-center gap-1 flex-1">
                        <div className="flex flex-col items-center gap-1 min-w-0">
                            <span className={'w-3 h-3 rounded-full flex-shrink-0 ' + dotColor} />
                            <span className={'text-[9px] font-medium truncate ' + textColor}>{labels[step]}</span>
                        </div>
                        {i < ESCALATION_STEPS.length - 1 && (
                            <div className={'h-0.5 flex-1 rounded-full ' + (reached.has(ESCALATION_STEPS[i + 1]) ? 'bg-brand-primary/40' : 'bg-black/[0.08]')} />
                        )}
                    </div>
                )
            })}
        </div>
    )
}

/* ================================================================
   SECTION: TIMELINE
   ================================================================ */
function TimelineSection({ t, r, onSelectMilestone }) {
    const typeStyle = {
        milestone: { icon: Milestone, color: 'text-brand-primary', bg: 'bg-brand-primary/10', border: 'border-brand-primary/20' },
        clinical: { icon: Stethoscope, color: 'text-azul-txt', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
        upcoming: { icon: Flag, color: 'text-brand-muted', bg: 'bg-black/[0.04]', border: 'border-black/10' },
    }
    return (
        <div className="space-y-6">
            {/* Milestone tiles across the 16-week journey */}
            <SectionCard title={t({ es: 'Recorrido de 16 semanas', en: '16-week journey' })} icon={CalendarDays} subtitle={r.name + ' — ' + t({ es: 'hitos del ciclo', en: 'cycle milestones' })}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {r.timeline.map((m, i) => {
                        const cfg = typeStyle[m.type] || typeStyle.clinical
                        const Icon = cfg.icon
                        return (
                            <div key={i} onClick={() => onSelectMilestone(m)} className={'p-4 rounded-2xl border cursor-pointer glass-hover ' + cfg.bg + ' ' + cfg.border}>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-muted">{t({ es: 'Semana', en: 'Week' })} {m.week}</span>
                                    {m.done
                                        ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                        : <Clock className="w-4 h-4 text-brand-muted" />}
                                </div>
                                <div className="flex items-start gap-2">
                                    <Icon className={'w-4 h-4 mt-0.5 flex-shrink-0 ' + cfg.color} />
                                    <p className="text-sm font-medium text-brand-dark leading-snug">{t(m.title)}</p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </SectionCard>

            {/* Recent events list */}
            <SectionCard title={t({ es: 'Eventos recientes', en: 'Recent events' })} icon={Activity} subtitle={t({ es: 'Actividad cross-disciplina', en: 'Cross-discipline activity' })}>
                <div className="space-y-2">
                    {r.events.map((e, i) => (
                        <div key={i} className="flex items-start gap-3 p-3 glass-panel relative">
                            {i < r.events.length - 1 && <div className="absolute left-[26px] top-11 bottom-0 w-px bg-black/10" />}
                            <div className="w-3 h-3 rounded-full bg-brand-accent-light mt-1 flex-shrink-0 ring-4 ring-brand-accent/10" />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-semibold text-brand-dark">{t(e.area)}</span>
                                    <span className="text-[10px] text-brand-muted">{e.date}</span>
                                </div>
                                <p className="text-xs text-brand-muted mt-0.5">{t(e.text)}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </SectionCard>
        </div>
    )
}

/* ================================================================
   SECTION: NOTES
   ================================================================ */
const NOTE_ROLES = ['Médico', 'Psicología', 'Fisioterapia', 'Nutrición', 'Enfermería', 'Gerontología']

function NotesSection({ t, notes, form, setForm, onAdd, onDelete, saved, persistedIds }) {
    return (
        <div className="space-y-6">
            {/* Add note form */}
            <SectionCard title={t({ es: 'Nueva nota del equipo', en: 'New team note' })} icon={ClipboardList} subtitle={t({ es: 'Registro cross-disciplina compartido', en: 'Shared cross-discipline record' })}>
                {saved && (
                    <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-sm font-medium text-emerald-700">{t({ es: 'Nota guardada correctamente', en: 'Note saved successfully' })}</span>
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div>
                        <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Autor', en: 'Author' })}</label>
                        <input
                            type="text"
                            value={form.author}
                            onChange={e => setForm({ ...form, author: e.target.value })}
                            placeholder={t({ es: 'Tu nombre', en: 'Your name' })}
                            className="w-full px-3 py-2 text-sm glass-input focus:outline-none text-brand-dark placeholder-brand-muted/50"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Disciplina', en: 'Discipline' })}</label>
                        <div className="relative">
                            <select
                                value={form.role}
                                onChange={e => setForm({ ...form, role: e.target.value })}
                                className="w-full appearance-none glass-input px-3 py-2 pr-8 text-sm text-brand-dark focus:outline-none"
                            >
                                {NOTE_ROLES.map(role => <option key={role} value={role}>{t(ROLE_LABELS[role] || role)}</option>)}
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
                        </div>
                    </div>
                </div>
                <label className="block text-[10px] font-semibold text-brand-muted uppercase tracking-wider mb-1">{t({ es: 'Nota', en: 'Note' })}</label>
                <textarea
                    rows={3}
                    value={form.text}
                    onChange={e => setForm({ ...form, text: e.target.value })}
                    placeholder={t({ es: 'Escribe una observación para el equipo...', en: 'Write an observation for the team...' })}
                    className="w-full px-3 py-2 text-sm glass-input focus:outline-none resize-none text-brand-dark placeholder-brand-muted/50"
                />
                <div className="flex justify-end mt-3">
                    <button onClick={onAdd} className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-semibold">
                        <Send className="w-4 h-4" /> {t({ es: 'Agregar nota', en: 'Add note' })}
                    </button>
                </div>
            </SectionCard>

            {/* Notes list */}
            <SectionCard title={t({ es: 'Notas del equipo', en: 'Team notes' })} icon={FileText} subtitle={notes.length + ' ' + t({ es: 'notas', en: 'notes' })}>
                {notes.length === 0 ? (
                    <EmptyState t={t} label={t({ es: 'Aún no hay notas', en: 'No notes yet' })} />
                ) : (
                    <div className="space-y-3">
                        {notes.map(n => {
                            const canDelete = persistedIds.includes(n.id)
                            return (
                                <div key={n.id} className="glass-panel p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <div className="w-8 h-8 rounded-full bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center flex-shrink-0">
                                                <User className="w-4 h-4 text-brand-primary" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold text-brand-dark">{n.author}</p>
                                                <p className="text-[10px] text-brand-muted">{t(ROLE_LABELS[n.role] || n.role)} · {n.date}</p>
                                            </div>
                                        </div>
                                        {canDelete && (
                                            <button
                                                onClick={() => onDelete(n.id)}
                                                className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                                title={t({ es: 'Eliminar nota', en: 'Delete note' })}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm text-brand-dark leading-relaxed">{t(n.text)}</p>
                                </div>
                            )
                        })}
                    </div>
                )}
            </SectionCard>
        </div>
    )
}

/* ================================================================
   SHARED SUB-COMPONENTS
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

function EmptyState({ label }) {
    return (
        <div className="text-center py-8">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-brand-dark">{label}</p>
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

function ModalHeader({ icon: Icon, title, subtitle, onClose, cfgBg }) {
    return (
        <div className={'px-6 py-4 border-b hairline flex items-center justify-between ' + (cfgBg || 'bg-white/40')}>
            <div className="flex items-center gap-3">
                <Icon className="w-5 h-5 text-brand-accent" />
                <div>
                    <h3 className="text-sm font-bold text-brand-dark">{title}</h3>
                    {subtitle && <p className="text-[11px] text-brand-muted">{subtitle}</p>}
                </div>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors">
                <X className="w-5 h-5 text-gray-400" />
            </button>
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

function MedDetailModal({ t, med, onClose }) {
    const ms = MED_TYPE_STYLE[med.type] || MED_TYPE_STYLE.maintain
    return (
        <div>
            <ModalHeader icon={Pill} title={med.drug} subtitle={med.dose + ' · ' + t(med.freq)} onClose={onClose} />
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={'text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ' + ms.bg + ' ' + ms.border + ' ' + ms.color}>{t(ms.label)}</span>
                    {med.interaction && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20">{t({ es: 'Interacción detectada', en: 'Interaction detected' })}</span>
                    )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <InfoRow icon={Activity} label={t({ es: 'Propósito', en: 'Purpose' })} value={t(med.purpose)} />
                    <InfoRow icon={CalendarDays} label={t({ es: 'Desde', en: 'Since' })} value={med.since} />
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Notas', en: 'Notes' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">
                            {med.interaction
                                ? t({ es: 'Este medicamento requiere monitoreo de interacciones. Revisar con el médico responsable antes de cambios de dosis.', en: 'This medication requires interaction monitoring. Review with the responsible physician before dose changes.' })
                                : t({ es: 'Sin interacciones detectadas. Continuar según indicación.', en: 'No interactions detected. Continue as prescribed.' })}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function AlertDetailModal({ t, alert, onClose }) {
    const cfg = SEVERITY_STYLE[alert.severity]
    const Icon = cfg.icon
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + cfg.bg + ' ' + cfg.border}>
                <div className="flex items-center gap-3">
                    <Icon className={'w-5 h-5 ' + cfg.color} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(alert.area)}</h3>
                        <p className="text-[11px] text-brand-muted">{t(alert.time)}</p>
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
                <button onClick={onClose} className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> {t({ es: 'Reconocer', en: 'Acknowledge' })}
                </button>
            </div>
        </div>
    )
}

function IncidentDetailModal({ t, incident, onClose }) {
    const ss = SEVERITY_STYLE[incident.severity] || SEVERITY_STYLE.minor
    return (
        <div>
            <div className={'px-6 py-4 border-b flex items-center justify-between ' + ss.bg + ' ' + ss.border}>
                <div className="flex items-center gap-3">
                    <ShieldAlert className={'w-5 h-5 ' + ss.color} />
                    <div>
                        <h3 className="text-sm font-bold text-brand-dark">{t(incident.type)}</h3>
                        <p className="text-[11px] text-brand-muted">{incident.date}</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-white/50 transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
            </div>
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <span className={'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ' + ss.badge}>{t(SEVERITY_LABELS[incident.severity] || incident.severity)}</span>
                    <span className="text-[11px] text-brand-muted capitalize">{t(STAGE_LABELS[incident.stage] || incident.stage)}</span>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Descripción', en: 'Description' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(incident.summary)}</p>
                    </div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-3">{t({ es: 'Escalación', en: 'Escalation' })}</p>
                    <EscalationPipeline t={t} stages={incident.escalation} />
                </div>
            </div>
        </div>
    )
}

function MilestoneDetailModal({ t, milestone, onClose }) {
    return (
        <div>
            <ModalHeader icon={Milestone} title={t(milestone.title)} subtitle={t({ es: 'Semana', en: 'Week' }) + ' ' + milestone.week + ' / 16'} onClose={onClose} />
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    {milestone.done
                        ? <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t({ es: 'Completado', en: 'Completed' })}</span>
                        : <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20 flex items-center gap-1"><Clock className="w-3 h-3" /> {t({ es: 'Pendiente', en: 'Upcoming' })}</span>}
                </div>
                <div>
                    <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">{t({ es: 'Detalle', en: 'Detail' })}</p>
                    <div className="p-3 rounded-xl bg-white/40 border border-white/60">
                        <p className="text-sm text-brand-dark leading-relaxed">{t(milestone.detail)}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
