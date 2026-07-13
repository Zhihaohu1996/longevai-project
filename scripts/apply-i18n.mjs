/**
 * i18n transformation script for LongevAI
 * Wraps all hardcoded English strings with t({es, en}) calls
 * Run: node scripts/apply-i18n.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join } from 'path'

// Translation dictionary: English -> Spanish
const TRANSLATIONS = {
  // -- Common / Shared --
  'Occupancy': 'Ocupación',
  'Wellbeing Index': 'Índice de Bienestar',
  'Active Alerts': 'Alertas Activas',
  'Protocol Adherence': 'Adherencia a Protocolos',
  'Stable': 'Estable',
  'Monitor': 'Monitoreo',
  'Critical': 'Crítico',
  'Warning': 'Advertencia',
  'Info': 'Información',
  'Resolve': 'Resolver',
  'Resident': 'Residente',
  'Room': 'Habitación',
  'Search': 'Buscar',
  'Filter': 'Filtrar',
  'Export': 'Exportar',
  'Cancel': 'Cancelar',
  'View Details': 'Ver Detalles',
  'Active': 'Activo',
  'Completed': 'Completado',
  'Pending': 'Pendiente',
  'In Progress': 'En Progreso',
  'Total Tasks': 'Tareas Totales',
  'Completion': 'Completado',
  'Add Task': 'Agregar Tarea',
  'New Task': 'Nueva Tarea',
  'Title': 'Título',
  'Description': 'Descripción',
  'Priority': 'Prioridad',
  'Assignee': 'Asignado a',
  'Create Task': 'Crear Tarea',
  'No tasks here': 'Sin tareas aquí',
  'Move back': 'Mover atrás',
  'Move forward': 'Mover adelante',

  // -- Executive Dashboard --
  'Wellbeing Index — 16 Weeks': 'Índice de Bienestar — 16 Semanas',
  'Barthel · GDS · WHOQOL · Adherence · Activity': 'Barthel · GDS · WHOQOL · Adherencia · Actividad',
  'Cycle': 'Ciclo',
  'Monthly': 'Mensual',
  'Risk Distribution': 'Distribución de Riesgo',
  '24 active residents': '24 residentes activos',
  'Week-over-Week': 'Semana a Semana',
  '↑ 2 worsened': '↑ 2 empeoraron',
  '↓ 1 improved': '↓ 1 mejoró',
  '= 21 stable': '= 21 estables',
  'AI Insights — Morning Synthesis': 'Análisis IA — Síntesis Matutina',
  '3 residents require priority attention this week.': '3 residentes requieren atención prioritaria esta semana.',
  'Elena Morales (Rm. 12) shows low dietary adherence correlated with GDS deterioration.': 'Elena Morales (Hab. 12) muestra baja adherencia dietética correlacionada con deterioro GDS.',
  'Jorge Hernández (Rm. 5) has a pending functional assessment for 9 days.': 'Jorge Hernández (Hab. 5) tiene una evaluación funcional pendiente por 9 días.',
  'Rosa Jiménez (Rm. 8) shows a drop in WHOQOL social domain.': 'Rosa Jiménez (Hab. 8) muestra una caída en el dominio social WHOQOL.',
  'View at-risk residents': 'Ver residentes en riesgo',
  'Intervention plan': 'Plan de intervención',
  'General summary': 'Resumen general',
  'Detected Opportunities': 'Oportunidades Detectadas',
  '• Occupancy: 3 beds available — potential +$45,000 MXN/month': '• Ocupación: 3 camas disponibles — potencial +$45,000 MXN/mes',
  '• Nutritional adherence: 6 residents below 70% — menu adjustment recommended': '• Adherencia nutricional: 6 residentes por debajo del 70% — se recomienda ajuste de menú',
  'Satisfaction Scores': 'Puntuaciones de Satisfacción',
  'Per cycle survey · Q1 2025': 'Encuesta por ciclo · T1 2025',
  'Family Satisfaction': 'Satisfacción Familiar',
  'Resident Wellbeing': 'Bienestar del Residente',
  'Staff Climate': 'Clima Laboral',
  '↑ 0.2 pts': '↑ 0.2 pts',
  '↑ 0.1 pts': '↑ 0.1 pts',
  '= unchanged': '= sin cambio',
  'Overall: 4.0 / 5.0 · Target ≥ 4.2': 'General: 4.0 / 5.0 · Meta ≥ 4.2',
  'Staff on Duty': 'Personal en Turno',
  '8 active': '8 activos',
  'Available': 'Disponible',
  'In session': 'En sesión',
  'On visit': 'En visita',
  'Cooking': 'Cocinando',
  'Activity Timeline': 'Línea de Actividad',
  'Quick Actions': 'Acciones Rápidas',
  'New Assessment': 'Nueva Evaluación',
  'Schedule Visit': 'Agendar Visita',
  'Report Alert': 'Reportar Alerta',
  'Request Lab': 'Solicitar Laboratorio',
  'Team Message': 'Mensaje al Equipo',
  'AI Analysis': 'Análisis IA',
  'Index': 'Índice',

  // Staff
  'Gerontologist · 6 residents': 'Gerontólogo · 6 residentes',
  'Psychologist · 5 residents': 'Psicólogo · 5 residentes',
  'Nutritionist · 8 residents': 'Nutriólogo · 8 residentes',
  'Physiotherapist · 8 residents': 'Fisioterapeuta · 8 residentes',
  'Head Nurse · 24 residents': 'Jefa de Enfermería · 24 residentes',
  'Head Chef · Kitchen': 'Chef Principal · Cocina',

  // Timeline
  'Glucose alert — Elena Morales': 'Alerta de glucosa — Elena Morales',
  'Fasting glucose 142 mg/dL — above threshold': 'Glucosa en ayunas 142 mg/dL — por encima del umbral',
  'TUG assessment overdue': 'Evaluación TUG vencida',
  'Jorge Hernández — 9 days pending': 'Jorge Hernández — 9 días pendiente',
  'Meal plan approved': 'Plan de comidas aprobado',
  'Lic. Castillo validated 3 special diets': 'Lic. Castillo validó 3 dietas especiales',
  'Interdisciplinary briefing': 'Briefing interdisciplinario',
  'All specialists aligned for week 16': 'Todos los especialistas alineados para semana 16',
  'WHOQOL assessment complete': 'Evaluación WHOQOL completa',
  'Rosa Jiménez — social domain flagged': 'Rosa Jiménez — dominio social señalizado',

  // -- Alerts --
  'All Alerts': 'Todas las Alertas',
  'Glucose level critical — Elena Morales': 'Nivel de glucosa crítico — Elena Morales',
  'Fasting glucose 142 mg/dL, above 130 threshold. Third elevated reading in 5 days. Trend: upward.': 'Glucosa en ayunas 142 mg/dL, por encima del umbral de 130. Tercera lectura elevada en 5 días. Tendencia: ascendente.',
  'Fall risk detected — Enrique Salazar': 'Riesgo de caída detectado — Enrique Salazar',
  'Mobility score dropped 15pts in 72hrs. TUG test: 18s (was 12s). Balance assessment needed immediately.': 'Puntuación de movilidad cayó 15pts en 72hrs. Prueba TUG: 18s (era 12s). Evaluación de equilibrio necesaria inmediatamente.',
  'Assessment overdue — Jorge Hernández': 'Evaluación vencida — Jorge Hernández',
  'TUG functional assessment pending for 9 days. Protocol requires weekly assessment for monitor-risk residents.': 'Evaluación funcional TUG pendiente por 9 días. El protocolo requiere evaluación semanal para residentes en riesgo de monitoreo.',
  'WHOQOL social domain decline — Rosa Jiménez': 'Declive en dominio social WHOQOL — Rosa Jiménez',
  'Social domain score dropped from 68 to 52 (-16pts). Correlates with reduced group activity participation.': 'Puntuación del dominio social cayó de 68 a 52 (-16pts). Se correlaciona con reducción en participación de actividades grupales.',
  'Dietary adherence below threshold': 'Adherencia dietética por debajo del umbral',
  '6 residents below 70% adherence this week: Elena M., Dolores A., Enrique S., Isabel P., Teresa F., Raúl C.': '6 residentes por debajo del 70% de adherencia esta semana: Elena M., Dolores A., Enrique S., Isabel P., Teresa F., Raúl C.',
  'Medication interaction potential': 'Potencial interacción medicamentosa',
  'Elena Morales: New supplement may interact with Metformin. Review recommended before next dose.': 'Elena Morales: Nuevo suplemento puede interactuar con Metformina. Se recomienda revisión antes de la próxima dosis.',
  'Protocol review due — Week 16': 'Revisión de protocolo pendiente — Semana 16',
  'Quarterly protocol compliance review scheduled. Current adherence: 91%. Target: 95%.': 'Revisión trimestral de cumplimiento de protocolos programada. Adherencia actual: 91%. Meta: 95%.',
  'Adjust medication': 'Ajustar medicación',
  'Schedule lab work': 'Programar análisis de laboratorio',
  'Notify family': 'Notificar a familia',
  'Emergency assessment': 'Evaluación de emergencia',
  'Activate fall protocol': 'Activar protocolo de caídas',
  'Room safety check': 'Verificación de seguridad de habitación',
  'Schedule now': 'Programar ahora',
  'Reassign specialist': 'Reasignar especialista',
  'Group intervention': 'Intervención grupal',
  'Individual session': 'Sesión individual',
  'Family meeting': 'Reunión familiar',
  'Review menu plans': 'Revisar planes de menú',
  'Individual consultations': 'Consultas individuales',
  'Review prescription': 'Revisar receta',
  'Consult pharmacist': 'Consultar farmacéutico',
  'Generate report': 'Generar reporte',
  'Schedule meeting': 'Programar reunión',
  'Multiple': 'Múltiples',

  // -- Residents --
  'Search residents...': 'Buscar residentes...',
  'Clinical Scores': 'Puntuaciones Clínicas',
  'Barthel Index (Functional)': 'Índice Barthel (Funcional)',
  'GDS (Depression Risk)': 'GDS (Riesgo de Depresión)',
  'WHOQOL (Quality of Life)': 'WHOQOL (Calidad de Vida)',
  'Dietary Adherence': 'Adherencia Dietética',
  'Care Team': 'Equipo de Cuidado',
  'Gerontologist': 'Gerontólogo',
  'Psychologist': 'Psicólogo',
  'Nutritionist': 'Nutriólogo',
  'Physiotherapist': 'Fisioterapeuta',
  'Active Alerts': 'Alertas Activas',
  'Glucose level above threshold — 142 mg/dL': 'Nivel de glucosa por encima del umbral — 142 mg/dL',
  'Reported 2 hours ago · Assigned to Dr. Fuentes': 'Reportado hace 2 horas · Asignado a Dr. Fuentes',
  'Dietary adherence below 70% for 5 consecutive days': 'Adherencia dietética por debajo del 70% por 5 días consecutivos',
  'AI detected · Assigned to Lic. Castillo': 'Detectado por IA · Asignado a Lic. Castillo',
  'Last visit': 'Última visita',
  '2 hours ago': 'hace 2 horas',
  '1 day ago': 'hace 1 día',
  '3 hours ago': 'hace 3 horas',
  '5 hours ago': 'hace 5 horas',
  '4 hours ago': 'hace 4 horas',
  '6 hours ago': 'hace 6 horas',
  'yrs': 'años',
  'Diabetes T2': 'Diabetes T2',
  'Depression': 'Depresión',
  'Hypertension': 'Hipertensión',
  'Arthritis': 'Artritis',
  'COPD': 'EPOC',
  'Mild cognitive decline': 'Deterioro cognitivo leve',
  'Anxiety': 'Ansiedad',
  'Hypertension controlled': 'Hipertensión controlada',
  'Osteoporosis': 'Osteoporosis',
  'Parkinson': 'Parkinson',
  'Depression severe': 'Depresión severa',
  'Diabetes T2 controlled': 'Diabetes T2 controlada',
  'Dementia early': 'Demencia temprana',
  'Falls risk': 'Riesgo de caídas',

  // -- Operations --
  'TUG Assessment — Jorge H.': 'Evaluación TUG — Jorge H.',
  '9 days overdue · Physiotherapy': '9 días de retraso · Fisioterapia',
  'Menu redesign — Elena M.': 'Rediseño de menú — Elena M.',
  'Plant protein protocol · Nutrition': 'Protocolo de proteína vegetal · Nutrición',
  'GDS Follow-up — Rosa J.': 'Seguimiento GDS — Rosa J.',
  'Weekly assessment · Psychology': 'Evaluación semanal · Psicología',
  'Glucose alert response': 'Respuesta a alerta de glucosa',
  'Elena M. 142mg/dL · Medicine': 'Elena M. 142mg/dL · Medicina',
  'Individual psych session': 'Sesión psicológica individual',
  'Elena M. · Room 12 · 45min': 'Elena M. · Hab. 12 · 45min',
  'Medication round prep': 'Preparación de ronda de medicamentos',
  '1 PM round · 24 residents': 'Ronda de 1 PM · 24 residentes',
  'Kitchen supply order': 'Pedido de suministros de cocina',
  'Weekly restock · Urgent items': 'Reabastecimiento semanal · Artículos urgentes',
  'Morning vital signs': 'Signos vitales matutinos',
  'All 24 residents checked': 'Los 24 residentes revisados',
  'Meal plan validation': 'Validación del plan de comidas',
  '3 special diets approved': '3 dietas especiales aprobadas',
  'Week 16 alignment complete': 'Alineación de semana 16 completa',
  'Watch': 'Vigilancia',
  'Scheduled': 'Programado',
  'Logistics': 'Logística',
  'Task title...': 'Título de tarea...',
  'Details...': 'Detalles...',

  // -- Programs --
  'Active Programs': 'Programas Activos',
  'Enrolled Residents': 'Residentes Inscritos',
  'On Track': 'En Curso',
  'Next Review': 'Próxima Revisión',
  'Cognitive Stimulation Program': 'Programa de Estimulación Cognitiva',
  'Structured cognitive exercises, memory workshops, and social engagement activities for mild cognitive decline residents.': 'Ejercicios cognitivos estructurados, talleres de memoria y actividades de participación social para residentes con deterioro cognitivo leve.',
  'Fall Prevention Protocol': 'Protocolo de Prevención de Caídas',
  'Balance training, environmental safety audits, and physiotherapy sessions targeting high-risk fall residents.': 'Entrenamiento de equilibrio, auditorías de seguridad ambiental y sesiones de fisioterapia dirigidas a residentes con alto riesgo de caídas.',
  'Nutritional Recovery Plan': 'Plan de Recuperación Nutricional',
  'Personalized dietary plans focusing on protein intake, micro-nutrient supplementation, and meal adherence tracking.': 'Planes dietéticos personalizados enfocados en ingesta de proteínas, suplementación de micronutrientes y seguimiento de adherencia alimentaria.',
  'Depression Intervention (GDS)': 'Intervención de Depresión (GDS)',
  'Individual and group psychotherapy, activity scheduling, and medication management for residents with GDS ≥ 8.': 'Psicoterapia individual y grupal, programación de actividades y manejo de medicamentos para residentes con GDS ≥ 8.',
  'Diabetes Management Program': 'Programa de Manejo de Diabetes',
  'Comprehensive glucose monitoring, medication titration, and lifestyle modification for T2DM residents.': 'Monitoreo integral de glucosa, titulación de medicamentos y modificación de estilo de vida para residentes con DM2.',
  'Assessment': 'Evaluación',
  'Foundation': 'Fundamentación',
  'Intensive': 'Intensivo',
  'Maintenance': 'Mantenimiento',
  'Risk Assessment': 'Evaluación de Riesgo',
  'Active Training': 'Entrenamiento Activo',
  'Monitoring': 'Monitoreo',
  'Baseline': 'Línea Base',
  'Diet Adjust': 'Ajuste de Dieta',
  'Supplement': 'Suplementación',
  'Sustain': 'Sostenimiento',
  'Screening': 'Tamizaje',
  'Intervention': 'Intervención',
  'Follow-up': 'Seguimiento',
  'Titration': 'Titulación',
  'Stabilize': 'Estabilización',
  'Maintain': 'Mantenimiento',
  'enrolled': 'inscritos',
  'Specialist': 'Especialista',
  'Progress': 'Progreso',
  'AI Recommendation': 'Recomendación de IA',
  'Review candidates →': 'Revisar candidatos →',

  // -- MultiSpecialist --
  'Active Specialists': 'Especialistas Activos',
  'Interdisciplinary team performance and coordination': 'Desempeño y coordinación del equipo interdisciplinario',
  'Patients': 'Pacientes',
  'Compliance': 'Cumplimiento',
  'Next Action': 'Siguiente Acción',
  'AI Coordination Recommendations': 'Recomendaciones de Coordinación IA',
  'High Priority': 'Alta Prioridad',
  'Medium': 'Media',
  'Low': 'Baja',
  'Involves:': 'Involucra:',
  'Take Action →': 'Tomar Acción →',
  'Cross-specialist intervention needed': 'Intervención multi-especialista necesaria',
  'Group therapy opportunity detected': 'Oportunidad de terapia grupal detectada',
  'Protocol adherence gap — Physiotherapy': 'Brecha de adherencia a protocolo — Fisioterapia',
  'Medication interaction alert': 'Alerta de interacción medicamentosa',
  'Family Medicine': 'Medicina Familiar',

  // -- Insights --
  'AI-Powered Clinical Insights': 'Análisis Clínico Impulsado por IA',
  'Pattern detection, predictions, and actionable intelligence': 'Detección de patrones, predicciones e inteligencia accionable',
  '6-Month Trend Analysis': 'Análisis de Tendencias de 6 Meses',
  'Wellbeing index and adherence tracking': 'Seguimiento de índice de bienestar y adherencia',
  'Wellbeing': 'Bienestar',
  'Adherence': 'Adherencia',
  'Wellness Dimensions': 'Dimensiones de Bienestar',
  'Cohort average across 6 domains': 'Promedio de cohorte en 6 dominios',
  'Physical': 'Físico',
  'Psychological': 'Psicológico',
  'Social': 'Social',
  'Environmental': 'Ambiental',
  'Functional': 'Funcional',
  'Nutritional': 'Nutricional',
  'Protocol Adherence Breakdown': 'Desglose de Adherencia a Protocolos',
  'Average compliance across all residents': 'Cumplimiento promedio de todos los residentes',
  'Medication': 'Medicación',
  'Dietary': 'Dietético',
  'Exercise': 'Ejercicio',
  'Social Activities': 'Actividades Sociales',
  'Sleep Hygiene': 'Higiene del Sueño',
  'Detected Patterns & Insights': 'Patrones e Insights Detectados',
  'Positive trend in functional independence': 'Tendencia positiva en independencia funcional',
  'Social isolation pattern detected': 'Patrón de aislamiento social detectado',
  'Nutritional adherence declining in specific cohort': 'Adherencia nutricional en declive en cohorte específica',
  'Optimal staffing pattern identified': 'Patrón óptimo de personal identificado',
  'Predictive Analytics': 'Analítica Predictiva',
  'Elena M. glucose stabilization': 'Estabilización de glucosa de Elena M.',
  'General wellbeing trajectory': 'Trayectoria general de bienestar',
  'Fall incident prediction': 'Predicción de incidentes de caída',
  '% confidence': '% confianza',

  // -- Reports --
  'Occupancy & Census': 'Ocupación y Censo',
  'Clinical Outcomes': 'Resultados Clínicos',
  'Incident Rate': 'Tasa de Incidentes',
  'Monthly Operations Overview': 'Resumen Mensual de Operaciones',
  'Admissions, discharges, and incidents · 6 months': 'Admisiones, altas e incidentes · 6 meses',
  'Admissions': 'Admisiones',
  'Discharges': 'Altas',
  'Incidents': 'Incidentes',
  'Available Reports': 'Reportes Disponibles',
  'Generate New Report': 'Generar Nuevo Reporte',
  'Q1 2025 Executive Summary': 'Resumen Ejecutivo T1 2025',
  'Weekly Clinical Report — Week 16': 'Reporte Clínico Semanal — Semana 16',
  'Resident Outcome Report — Elena Morales': 'Reporte de Resultados de Residente — Elena Morales',
  'Protocol Compliance Audit': 'Auditoría de Cumplimiento de Protocolos',
  'Family Communication Report': 'Reporte de Comunicación Familiar',
  'Quarterly': 'Trimestral',
  'Weekly': 'Semanal',
  'Individual': 'Individual',
  'Audit': 'Auditoría',
  'Family': 'Familiar',
  'Draft': 'Borrador',
  'pages': 'páginas',
  'Print': 'Imprimir',
  'Download': 'Descargar',
  'Executive Overview': 'Resumen Ejecutivo',
  'KPI Analysis': 'Análisis de KPIs',
  'Resident Outcomes': 'Resultados de Residentes',
  'Financial Summary': 'Resumen Financiero',
  'AI Recommendations': 'Recomendaciones de IA',
  'Alert Summary': 'Resumen de Alertas',
  'Assessment Status': 'Estado de Evaluaciones',
  'Risk Changes': 'Cambios de Riesgo',
  'Staff Performance': 'Desempeño del Personal',
  'Clinical Timeline': 'Línea de Tiempo Clínica',
  'Score Evolution': 'Evolución de Puntuaciones',
  'Intervention Log': 'Registro de Intervenciones',
  'Predictive Outlook': 'Perspectiva Predictiva',
  'Compliance Summary': 'Resumen de Cumplimiento',
  'Gap Analysis': 'Análisis de Brechas',
  'Specialist Metrics': 'Métricas de Especialistas',
  'Action Items': 'Elementos de Acción',
  'Health Overview': 'Resumen de Salud',
  'Upcoming Events': 'Próximos Eventos',
  'Photos & Activities': 'Fotos y Actividades',

  // -- DummyDashboard --
  'Dashboard not found': 'Panel no encontrado',
  '← Back to Hub': '← Regresar al Hub',
  'Welcome to the': 'Bienvenido al',
  'This dashboard is under development': 'Este panel está en desarrollo',
  'Back to Hub': 'Regresar al Hub',

  // Report descriptions
  'Comprehensive quarterly report: occupancy, wellbeing metrics, financial performance, and strategic recommendations.': 'Reporte trimestral integral: ocupación, métricas de bienestar, desempeño financiero y recomendaciones estratégicas.',
  'Clinical status of all 24 residents, alert summary, assessment completions, and protocol compliance.': 'Estado clínico de los 24 residentes, resumen de alertas, evaluaciones completadas y cumplimiento de protocolos.',
  'Individual resident trajectory analysis: clinical scores, interventions, response tracking, and care plan evaluation.': 'Análisis de trayectoria individual del residente: puntuaciones clínicas, intervenciones, seguimiento de respuesta y evaluación del plan de cuidado.',
  'Detailed audit of all clinical protocols: adherence rates, gaps, specialist performance, and improvement actions.': 'Auditoría detallada de todos los protocolos clínicos: tasas de adherencia, brechas, desempeño de especialistas y acciones de mejora.',
  'Summary designed for family members: health status updates, progress highlights, and upcoming care events.': 'Resumen diseñado para familiares: actualizaciones de estado de salud, avances destacados y próximos eventos de cuidado.',
  'Avg occupancy Q1 · 21/24 beds': 'Ocupación promedio T1 · 21/24 camas',
  'Wellbeing index improvement': 'Mejora del índice de bienestar',
  'Overall compliance rate': 'Tasa de cumplimiento general',
  'Average this quarter': 'Promedio este trimestre',
}

// Files to process
const pagesDir = join(import.meta.dirname, '..', 'src', 'pages')
const componentsDir = join(import.meta.dirname, '..', 'src', 'components')

const filesToProcess = [
  join(pagesDir, 'ExecutiveDashboard.jsx'),
  join(pagesDir, 'Alerts.jsx'),
  join(pagesDir, 'Residents.jsx'),
  join(pagesDir, 'Operations.jsx'),
  join(pagesDir, 'Programs.jsx'),
  join(pagesDir, 'MultiSpecialist.jsx'),
  join(pagesDir, 'Insights.jsx'),
  join(pagesDir, 'Reports.jsx'),
  join(pagesDir, 'DummyDashboard.jsx'),
  join(pagesDir, 'GerontologistDashboard.jsx'),
  join(pagesDir, 'GeriatricianDashboard.jsx'),
  join(pagesDir, 'FamilyDoctorDashboard.jsx'),
  join(pagesDir, 'PsychologistDashboard.jsx'),
  join(pagesDir, 'PhysiotherapistDashboard.jsx'),
  join(pagesDir, 'NutritionistDashboard.jsx'),
  join(pagesDir, 'ChefDashboard.jsx'),
  join(pagesDir, 'NursingDashboard.jsx'),
  join(pagesDir, 'FinanceDashboard.jsx'),
  join(pagesDir, 'FamilyPortal.jsx'),
]

function processFile(filePath) {
  let content = readFileSync(filePath, 'utf-8')
  const fileName = filePath.split(/[/\\]/).pop()
  let modified = false

  // Skip already processed files
  if (content.includes('useLanguage')) {
    console.log(`  SKIP (already has useLanguage): ${fileName}`)
    return
  }

  // Add import for useLanguage
  const importLine = "import { useLanguage } from '../i18n/LanguageContext'"
  
  // Find the last import line
  const lines = content.split('\n')
  let lastImportIdx = -1
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('import ') || lines[i].startsWith("import{")) {
      lastImportIdx = i
    }
    // Also catch multi-line imports
    if (lines[i].includes("} from '")) {
      lastImportIdx = i
    }
  }
  
  if (lastImportIdx >= 0) {
    lines.splice(lastImportIdx + 1, 0, importLine)
    content = lines.join('\n')
    modified = true
  }

  // Find the main component function and add the hook
  // Pattern: export default function ComponentName(
  const funcMatch = content.match(/export\s+default\s+function\s+\w+\s*\([^)]*\)\s*\{/)
  if (funcMatch) {
    const insertPos = content.indexOf(funcMatch[0]) + funcMatch[0].length
    content = content.slice(0, insertPos) + '\n  const { t } = useLanguage()' + content.slice(insertPos)
    modified = true
  }

  // Now replace strings in the content
  // We need to be careful to only replace strings that are actual UI labels,
  // not parts of CSS classes, variable names, etc.
  
  // Strategy: replace strings in specific patterns:
  // 1. { label: 'X' } -> { label: t({ es: 'Y', en: 'X' })
  // 2. { title: 'X' }
  // 3. { desc: 'X' }
  // 4. { subtitle: 'X' }
  // 5. { text: 'X' }
  // 6. { name: 'X' } in data arrays (but not imports)
  // 7. { status: 'X' }
  // 8. { detail: 'X' }
  // 9. { delta: 'X' }
  // 10. { nextMilestone: 'X' }
  // 11. { nextAction: 'X' }
  // 12. { role: 'X' }
  // 13. { meta: 'X' }
  // 14. { specialist: 'X' }
  // 15. { source: 'X' }
  // 16. { risk: 'X' } when it's a description
  // 17. > <text in JSX
  // 18. placeholder="X"
  
  const fieldPatterns = [
    'label', 'title', 'desc', 'subtitle', 'text', 'status', 'detail',
    'delta', 'nextMilestone', 'nextAction', 'role', 'meta', 'specialist',
    'source', 'risk', 'message', 'tagline'
  ]
  
  for (const field of fieldPatterns) {
    // Match: field: 'string'
    const regex = new RegExp(`(${field}:\\s*)'([^']+)'`, 'g')
    content = content.replace(regex, (match, prefix, value) => {
      const spanish = TRANSLATIONS[value]
      if (spanish) {
        modified = true
        return `${prefix}t({ es: '${spanish.replace(/'/g, "\\'")}', en: '${value.replace(/'/g, "\\'")}' })`
      }
      return match
    })
    
    // Match: field: "string"
    const regex2 = new RegExp(`(${field}:\\s*)"([^"]+)"`, 'g')
    content = content.replace(regex2, (match, prefix, value) => {
      const spanish = TRANSLATIONS[value]
      if (spanish) {
        modified = true
        return `${prefix}t({ es: '${spanish.replace(/'/g, "\\'")}', en: '${value.replace(/'/g, "\\'")}' })`
      }
      return match
    })
  }

  // Replace JSX text content patterns like >Text<
  // This is trickier - we'll handle specific known patterns
  for (const [eng, spa] of Object.entries(TRANSLATIONS)) {
    // Direct JSX text: >Text<  or >{' '}Text
    const escaped = eng.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    
    // Pattern: '>Text</tag' -> '>{t({es: 'spa', en: 'eng'})}</tag'
    const jsxRegex = new RegExp(`>\\s*${escaped}\\s*<`, 'g')
    const replacement = `>{t({ es: '${spa.replace(/'/g, "\\'")}', en: '${eng.replace(/'/g, "\\'")}' })}<`
    if (jsxRegex.test(content)) {
      content = content.replace(jsxRegex, replacement)
      modified = true
    }
  }

  if (modified) {
    writeFileSync(filePath, content, 'utf-8')
    console.log(`  UPDATED: ${fileName}`)
  } else {
    console.log(`  NO CHANGES: ${fileName}`)
  }
}

console.log('Processing files...')
for (const file of filesToProcess) {
  try {
    processFile(file)
  } catch (err) {
    console.error(`  ERROR processing ${file}: ${err.message}`)
  }
}
console.log('Done!')
