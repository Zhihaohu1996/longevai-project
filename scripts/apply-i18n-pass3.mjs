/**
 * Third pass - JSX text content translation
 * Targets text between JSX tags: >Text Here</
 * And section headers that appear as raw text in JSX
 */
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

// Comprehensive JSX text translations
const JSX_TRANSLATIONS = {
  // ---- GLOBAL ----
  'AI Copilot': 'IA Copilot',
  'Active · LongevAI Engine': 'Activo · Motor LongevAI',
  'Amatista Life': 'Amatista Life',
  'Sign Out': 'Cerrar Sesión',
  'Sign In': 'Iniciar Sesión',
  'Dashboard Hub': 'Panel Principal',
  'Dismiss': 'Descartar',

  // ---- EXECUTIVE DASHBOARD ----
  'Staff on Duty': 'Personal en Turno',
  'Activity Timeline': 'Línea de Actividad',
  'Quick Actions': 'Acciones Rápidas',
  'Wellbeing Index — 16 Weeks': 'Índice de Bienestar — 16 Semanas',
  'Risk Distribution': 'Distribución de Riesgo',
  'Satisfaction Scores': 'Puntuaciones de Satisfacción',
  'Detected Opportunities': 'Oportunidades Detectadas',
  'AI Insights — Morning Synthesis': 'Análisis IA — Síntesis Matutina',

  // ---- ALERTS ----
  'Resolve': 'Resolver',

  // ---- RESIDENTS ----
  'Search residents...': 'Buscar residentes...',
  'Clinical Scores': 'Puntuaciones Clínicas',
  'Care Team': 'Equipo de Cuidado',
  'Active Alerts': 'Alertas Activas',

  // ---- OPERATIONS ----
  'Total Tasks': 'Tareas Totales',
  'Pending': 'Pendiente',
  'In Progress': 'En Progreso',
  'Completed': 'Completado',
  'Completion': 'Completado',
  'Add Task': 'Agregar Tarea',
  'New Task': 'Nueva Tarea',
  'No tasks here': 'Sin tareas aquí',
  'Create Task': 'Crear Tarea',
  'Cancel': 'Cancelar',
  'Title': 'Título',
  'Description': 'Descripción',
  'Priority': 'Prioridad',
  'Assignee': 'Asignado a',
  'Critical': 'Crítico',
  'Watch': 'Vigilancia',
  'Scheduled': 'Programado',
  'Logistics': 'Logística',

  // ---- PROGRAMS ----
  'Active Programs': 'Programas Activos',
  'Enrolled Residents': 'Residentes Inscritos',
  'On Track': 'En Curso',
  'Next Review': 'Próxima Revisión',
  'AI Recommendation': 'Recomendación de IA',
  'View Details': 'Ver Detalles',

  // ---- MULTI-SPECIALIST ----
  'Active Specialists': 'Especialistas Activos',
  'AI Coordination Recommendations': 'Recomendaciones de Coordinación IA',
  'Patients': 'Pacientes',
  'Compliance': 'Cumplimiento',
  'Next Action': 'Siguiente Acción',

  // ---- INSIGHTS ----
  'AI-Powered Clinical Insights': 'Análisis Clínico Impulsado por IA',
  'Wellbeing': 'Bienestar',
  'Adherence': 'Adherencia',
  'Wellness Dimensions': 'Dimensiones de Bienestar',
  'Protocol Adherence Breakdown': 'Desglose de Adherencia a Protocolos',
  'Detected Patterns & Insights': 'Patrones e Insights Detectados',
  'Predictive Analytics': 'Analítica Predictiva',
  '% confidence': '% confianza',

  // ---- REPORTS ----
  'Monthly Operations Overview': 'Resumen Mensual de Operaciones',
  'Available Reports': 'Reportes Disponibles',
  'Generate New Report': 'Generar Nuevo Reporte',
  'Filter': 'Filtrar',
  'Export': 'Exportar',
  'Draft': 'Borrador',
  'pages': 'páginas',

  // ---- DUMMY ----
  'Dashboard not found': 'Panel no encontrado',
  'Welcome to the': 'Bienvenido al',
  'This dashboard is under development': 'Este panel está en desarrollo',
  'Back to Hub': 'Regresar al Hub',

  // ---- GERONTOLOGIST DASHBOARD ----
  'Master Resident Overview': 'Resumen Maestro de Residentes',
  'Resident Grid': 'Cuadro de Residentes',
  'Cross-Area Alert Feed': 'Alertas Inter-Área',
  'Morning Briefing': 'Briefing Matutino',
  'Family Report Queue': 'Cola de Reportes Familiares',
  'Cohort Trend Charts': 'Gráficas de Tendencias de Cohorte',
  'Active Residents': 'Residentes Activos',
  'Critical Alerts': 'Alertas Críticas',
  "Today's Agenda": 'Agenda del Día',
  'Reports Due': 'Reportes Pendientes',
  'Stable': 'Estable',
  'Monitor': 'Monitoreo',
  'Urgent': 'Urgente',
  'Generate Report': 'Generar Reporte',
  'View Urgent Residents': 'Ver Residentes Urgentes',
  'Cohort Trends': 'Tendencias de Cohorte',
  'Quick Actions:': 'Acciones Rápidas:',
  'Delivered': 'Entregado',
  'In Draft': 'En Borrador',
  'Due': 'Pendiente',
  'Submitted': 'Enviado',
  'Summary Bar': 'Barra de Resumen',
  'Alert Feed': 'Alertas',
  'Shift + Resident Schedule': 'Horario de Turno + Residentes',
  'Traffic light status': 'Estado semáforo',
  'Briefing: Submitted': 'Briefing: Enviado',
  'Briefing: Pending': 'Briefing: Pendiente',
  'Generate': 'Generar',
  'Edit Draft': 'Editar Borrador',
  'View': 'Ver',
  'All': 'Todos',
  'Clinical Update': 'Actualización Clínica',
  'Nutrition Update': 'Actualización Nutricional',
  'Emotional / Psychological': 'Emocional / Psicológico',
  'Operational / Nursing': 'Operacional / Enfermería',
  'All specialists': 'Todos los especialistas',
  'Therapy Room 1': 'Sala de Terapia 1',
  'Medical Office': 'Consultorio Médico',
  'Nutrition Office': 'Oficina de Nutrición',
  'Barthel Avg': 'Barthel Prom',
  'GDS Avg': 'GDS Prom',
  'Barthel Min Expected': 'Barthel Mín Esperado',
  'GDS Risk Threshold': 'Umbral de Riesgo GDS',
  'My Profile': 'Mi Perfil',

  // ---- GERIATRICIAN ----
  '16-Week Integral Clinical Report': 'Reporte Clínico Integral de 16 Semanas',
  '4-Quadrant Snapshot': 'Resumen de 4 Cuadrantes',
  'Clinical Summary': 'Resumen Clínico',
  'Clinical History Timeline': 'Línea de Tiempo de Historia Clínica',
  'Active Medications': 'Medicamentos Activos',
  'Risk Profile (Triage)': 'Perfil de Riesgo (Triage)',
  '4-Quadrant Radar': 'Radar de 4 Cuadrantes',
  '16-Week Evolution Timeline': 'Línea de Tiempo de Evolución de 16 Semanas',
  'Cycle Progress': 'Progreso del Ciclo',
  'High Risks': 'Riesgos Altos',
  'Specialist Inputs': 'Aportes de Especialistas',
  'Conditions': 'Condiciones',
  'Active Risks': 'Riesgos Activos',
  'Baseline': 'Línea Base',
  'Current': 'Actual',
  'Target': 'Meta',
  'Physical': 'Físico',
  'Nutritional': 'Nutricional',
  'Emotional': 'Emocional',
  'Clinical': 'Clínico',
  'High': 'Alto',
  'Moderate': 'Moderado',
  'Low': 'Bajo',
  'Overdue': 'Vencido',
  'Intake': 'Ingreso',
  'Medication': 'Medicación',
  'Evaluation': 'Evaluación',
  'Report': 'Reporte',
  'Incident': 'Incidente',
  'Resident:': 'Residente:',
  'Age:': 'Edad:',
  'Week:': 'Semana:',
  'Last Eval:': 'Última Eval:',
  'Fall Risk': 'Riesgo de Caída',
  'Malnutrition': 'Desnutrición',
  'Depression': 'Depresión',
  'Polypharmacy': 'Polifarmacia',

  // ---- FAMILY DOCTOR ----
  'Clinical Evolution Panel': 'Panel de Evolución Clínica',
  'Blood Pressure Trend': 'Tendencia de Presión Arterial',
  'Glucose & SpO2 Trend': 'Tendencia de Glucosa y SpO2',
  'Medication Change Log': 'Registro de Cambios de Medicamentos',
  'Clinical Incident Timeline': 'Línea de Tiempo de Incidentes Clínicos',
  'Inter-Specialist Reports': 'Reportes Inter-Especialistas',
  'Clinical KPIs': 'KPIs Clínicos',
  'Patient:': 'Paciente:',
  'Complete': 'Completo',
  'Resolved': 'Resuelto',
  'Open': 'Abierto',
  'Fall': 'Caída',
  'Adverse reaction': 'Reacción adversa',
  'Blood pressure spike': 'Pico de presión arterial',

  // ---- PSYCHOLOGIST ----
  'Emotional Monitoring & Therapeutic Progress': 'Monitoreo Emocional y Progreso Terapéutico',
  'GDS Score Trajectory': 'Trayectoria de Puntuación GDS',
  'Assessment Details': 'Detalles de Evaluación',
  'WHOQOL Wellbeing Score': 'Puntuación de Bienestar WHOQOL',
  '4-Domain Assessment': 'Evaluación de 4 Dominios',
  'Risk Status': 'Estado de Riesgo',
  'Session Details': 'Detalles de Sesión',
  'Normal (0-4)': 'Normal (0-4)',
  'Mild (5-8)': 'Leve (5-8)',
  'Moderate (9-11)': 'Moderado (9-11)',
  'Severe (12-15)': 'Severo (12-15)',
  'At Risk': 'En Riesgo',
  'GDS Score': 'Puntuación GDS',
  'Session Log': 'Registro de Sesiones',
  'CBT': 'TCC',
  'Supportive': 'De Soporte',
  'Grief Therapy': 'Terapia de Duelo',
  'Missed': 'Perdida',
  'Sleep': 'Sueño',
  'Mood': 'Estado de Ánimo',
  'Good': 'Bueno',
  'Fair': 'Regular',
  'Poor': 'Malo',
  'Increasing': 'Creciente',
  'Limited': 'Limitado',
  'Withdrawn': 'Retraído',
  'Declining': 'En Declive',
  'Thanatological Support': 'Soporte Tanatológico',
  'Existential reflection': 'Reflexión existencial',
  'Grief (spouse loss)': 'Duelo (pérdida de cónyuge)',
  'Active': 'Activo',
  'Psychological': 'Psicológico',
  'Social': 'Social',
  'Environmental': 'Ambiental',

  // ---- PHYSIOTHERAPIST ----
  'Functional Progress & Mobility Panel': 'Panel de Progreso Funcional y Movilidad',
  'Mobility Score Timeline': 'Línea de Tiempo de Puntuación de Movilidad',
  'Improvement Indicator Panel': 'Panel de Indicadores de Mejora',
  'Falls Incident Log': 'Registro de Incidentes de Caída',
  'Therapeutic Routine Manager': 'Administrador de Rutina Terapéutica',
  'TUG (Timed Up & Go)': 'TUG (Levantarse y Caminar)',
  'SPPB Score': 'Puntuación SPPB',
  'Barthel Index': 'Índice Barthel',
  'Grip Strength': 'Fuerza de Agarre',
  'Walking Distance': 'Distancia de Caminata',
  'Balance Score': 'Puntuación de Equilibrio',
  'On Track': 'En Curso',
  'Behind': 'Retrasado',
  'Regressed': 'Retrocedido',
  'Exercise Routine': 'Rutina de Ejercicios',
  'Seated Balance Exercises': 'Ejercicios de Equilibrio Sentado',
  'Resistance Band Upper Body': 'Banda de Resistencia Tren Superior',
  'Walking Program': 'Programa de Caminata',
  'Stair Practice': 'Práctica de Escaleras',
  'Ankle Circles & Foot Flex': 'Círculos de Tobillo y Flexión de Pie',
  'Aquatherapy': 'Acuaterapia',
  'Gentle Hand Exercises': 'Ejercicios Suaves de Manos',
  'Walker Gait Training': 'Entrenamiento de Marcha con Andadera',
  'Cardio Walking Program': 'Programa de Caminata Cardio',
  'Resistance Circuit': 'Circuito de Resistencia',
  'Balance & Agility': 'Equilibrio y Agilidad',
  'Flexibility & Stretching': 'Flexibilidad y Estiramiento',
  'Gentle Chair Yoga': 'Yoga en Silla Suave',
  'Assisted Walking': 'Caminata Asistida',
  'Pain-Adapted Stretching': 'Estiramiento Adaptado al Dolor',
  'Seated Knee Extensions': 'Extensiones de Rodilla Sentado',

  // ---- NUTRITIONIST ----
  'Smart Nutrition Control Panel': 'Panel Inteligente de Control Nutricional',
  'Weekly Menu Matrix': 'Matriz de Menú Semanal',
  'Restriction Cross-Validator': 'Validador Cruzado de Restricciones',
  'Meal Adherence Tracker': 'Rastreador de Adherencia Alimentaria',
  'Overall Adherence Trend': 'Tendencia General de Adherencia',
  'Resident Allergen Registry': 'Registro de Alérgenos de Residentes',
  'Post-Meal Feedback Log': 'Registro de Retroalimentación Post-Comida',
  'Nutritional Evolution': 'Evolución Nutricional',
  'Breakfast': 'Desayuno',
  'Lunch': 'Comida',
  'Dinner': 'Cena',
  'Snacks': 'Colaciones',
  'Validated': 'Validado',
  'Conflict': 'Conflicto',
  'Positive': 'Positivo',
  'Negative': 'Negativo',
  'Neutral': 'Neutral',
  'Request': 'Solicitud',
  'Protein': 'Proteína',
  'Carbs': 'Carbohidratos',
  'Fat': 'Grasa',
  'Fiber': 'Fibra',
  'Needed': 'Necesario',
  'Stocked': 'En Stock',
  'Shopping List': 'Lista de Compras',

  // ---- CHEF ----
  'Kitchen Command Center': 'Centro de Comando de Cocina',
  'Pre-Service Allergen Verification': 'Verificación de Alérgenos Pre-Servicio',
  "Today's Service": 'Servicio del Día',
  'Allergen Cross-Validator': 'Validador Cruzado de Alérgenos',
  'Adequate': 'Adecuado',
  'Queued': 'En Cola',
  'Prep': 'Preparación',
  'Cooking': 'Cocción',
  'Plating': 'Emplatado',
  'Served': 'Servido',
  'Dairy': 'Lácteos',
  'Nuts': 'Nueces',
  'Gluten': 'Gluten',
  'Eggs': 'Huevos',
  'Soy': 'Soya',
  'Shellfish': 'Mariscos',
  'Tree nuts': 'Frutos secos',
  'Inventory': 'Inventario',
  'Last Delivery': 'Última Entrega',
  'Next Delivery': 'Próxima Entrega',
  'Food': 'Alimentos',
  'Supplies': 'Suministros',
  'Waste': 'Desperdicio',
  'Total': 'Total',

  // ---- NURSING ----
  'Shift Operations Command Center': 'Centro de Comando de Operaciones de Turno',
  'Morning Shift': 'Turno Matutino',
  'Afternoon Shift': 'Turno Vespertino',
  'Night Shift': 'Turno Nocturno',
  'Briefing Checklist': 'Lista de Verificación',
  'Overnight Events': 'Eventos Nocturnos',
  'Priority Residents': 'Residentes Prioritarios',
  'Staffing & Admin': 'Personal y Admin',
  'Shift Tasks': 'Tareas del Turno',
  'Blood Pressure': 'Presión Arterial',
  'Glucose': 'Glucosa',
  'Temperature': 'Temperatura',
  'Heart Rate': 'Frecuencia Cardíaca',
  'Pain': 'Dolor',
  'Full': 'Completa',
  'Partial': 'Parcial',
  'Refused': 'Rechazada',
  'N/A': 'N/A',
  'Shift Progress': 'Progreso del Turno',
  'Documented': 'Documentado',
  'Needs Attention': 'Necesita Atención',
  'Critical Watch': 'Vigilancia Crítica',
  'Specialist Orders': 'Órdenes de Especialistas',
  'Staff Roster': 'Plantilla de Personal',
  'Off-duty': 'Fuera de servicio',
  'Vital Signs': 'Signos Vitales',
  'Meal Validation': 'Validación de Comidas',
  'Incidents': 'Incidentes',

  // ---- FINANCE ----
  'Financial Control & Efficiency Dashboard': 'Panel de Control Financiero y Eficiencia',
  'Monthly Revenue': 'Ingresos Mensuales',
  'Cost per Resident/Day': 'Costo por Residente/Día',
  'Operating Margin': 'Margen Operativo',
  'Bed Occupancy Rate': 'Tasa de Ocupación de Camas',
  'Net Cash Position': 'Posición Neta de Efectivo',
  'Collection Rate': 'Tasa de Cobranza',
  'P&L Statement': 'Estado de Resultados',
  'Clinical Staff': 'Personal Clínico',
  'Nutrition & Kitchen': 'Nutrición y Cocina',
  'Therapy Services': 'Servicios de Terapia',
  'Administrative': 'Administrativo',
  'Facilities & Maintenance': 'Instalaciones y Mantenimiento',
  'Revenue Breakdown': 'Desglose de Ingresos',
  'Resident Fees': 'Cuotas de Residentes',
  'Government Subsidies': 'Subsidios Gubernamentales',
  'Activity Programs': 'Programas de Actividades',
  'Other Income': 'Otros Ingresos',
  'Budget vs Actual': 'Presupuesto vs Real',
  'Cost per Resident': 'Costo por Residente',
  'Under budget': 'Bajo presupuesto',
  'Over budget': 'Sobre presupuesto',
  'Watch': 'Vigilancia',
  'Alert': 'Alerta',
  'Normal': 'Normal',
  'Cycle ROI': 'ROI del Ciclo',
  'Cost Savings': 'Ahorro de Costos',
  'Falls Prevention': 'Prevención de Caídas',
  'Medication Optimization': 'Optimización de Medicamentos',
  'Reduced Readmissions': 'Readmisiones Reducidas',
  'Staff Efficiency': 'Eficiencia del Personal',
  'Bank Reconciliation': 'Conciliación Bancaria',
  'Accounts Receivable Review': 'Revisión de Cuentas por Cobrar',
  'Payroll Verification': 'Verificación de Nómina',
  'Budget Variance Analysis': 'Análisis de Variación Presupuestal',
  'Cash Position Update': 'Actualización de Posición de Efectivo',
  'P&L Report Generation': 'Generación de Estado de Resultados',
  'KPI Dashboard Update': 'Actualización del Panel de KPIs',
  'Board Summary Preparation': 'Preparación de Resumen para Directiva',
  'Tax Filing Check': 'Verificación de Declaración Fiscal',
  'Audit Trail Verification': 'Verificación de Pista de Auditoría',
  'Regulatory Compliance Report': 'Reporte de Cumplimiento Regulatorio',
  'Reconciliation': 'Conciliación',
  'Verification': 'Verificación',
  'Reporting': 'Reportes',
  'Inflow': 'Entradas',
  'Outflow': 'Salidas',
  'Net': 'Neto',
  'Balance': 'Balance',
  'Safety Threshold': 'Umbral de Seguridad',
  'Nursing': 'Enfermería',
  'Doctors': 'Doctores',
  'Specialists': 'Especialistas',
  'Raw food': 'Alimentos crudos',
  'Kitchen staff': 'Personal de cocina',
  'Supplements': 'Suplementos',
  'Physiotherapy': 'Fisioterapia',
  'Psychology': 'Psicología',
  'Activities': 'Actividades',
  'Management': 'Administración',
  'Insurance': 'Seguros',
  'Utilities': 'Servicios',
  'Equipment': 'Equipo',
  'Cleaning': 'Limpieza',
  'Accounts Payable Reconciliation': 'Conciliación de Cuentas por Pagar',

  // ---- FAMILY PORTAL ----
  "Your Loved One's Wellbeing Portal": 'Portal de Bienestar de su Ser Querido',
  'Week Update': 'Actualización de Semana',
  'Physical Vitality': 'Vitalidad Física',
  'Emotional Joy': 'Alegría Emocional',
  'Nourishment & Taste': 'Nutrición y Sabor',
  'Engagement & Purpose': 'Compromiso y Propósito',
  'Safety & Peace': 'Seguridad y Paz',
  'Thriving': 'Próspero',
  'Growing': 'Creciendo',
  'Needs Support': 'Necesita Apoyo',
  'Overall Wellbeing': 'Bienestar General',
  'Activity Participation': 'Participación en Actividades',
  'Meal Completion': 'Comidas Completadas',
  'Sleep Quality': 'Calidad de Sueño',
  'Social Interactions': 'Interacciones Sociales',
  'Exercise Adherence': 'Adherencia al Ejercicio',
  'On schedule': 'Al día',
  'Visit tomorrow': 'Visita mañana',
  'Monthly cycle': 'Ciclo mensual',
  'Joy Moments': 'Momentos de Alegría',
  'Weekly Highlights': 'Destacados Semanales',
  'Visit Scheduler': 'Agenda de Visitas',
  'Not available': 'No disponible',
  'Upcoming': 'Próximo',
  'Nature': 'Naturaleza',
  'Music': 'Música',
  'Art': 'Arte',
  'Entertainment': 'Entretenimiento',
  'Cognitive': 'Cognitivo',
  'Garden Club': 'Club de Jardín',
  'Music Therapy': 'Musicoterapia',
  'Art Workshop': 'Taller de Arte',
  'Chair Yoga': 'Yoga en Silla',
  'Movie Night': 'Noche de Cine',
  'Cooking Class': 'Clase de Cocina',
  'Story Circle': 'Círculo de Historias',
  'Chess Club': 'Club de Ajedrez',
  'Reading Hour': 'Hora de Lectura',
  'Daily Snapshot': 'Resumen del Día',
  'Moments Gallery': 'Galería de Momentos',
  'Schedule Visit': 'Agendar Visita',
  'Available': 'Disponible',
  'Message Team': 'Mensaje al Equipo',
}

const pagesDir = join(import.meta.dirname, '..', 'src', 'pages')
const componentsDir = join(import.meta.dirname, '..', 'src', 'components')

const filesToProcess = [
  ...['ExecutiveDashboard.jsx', 'Alerts.jsx', 'Residents.jsx', 'Operations.jsx',
     'Programs.jsx', 'MultiSpecialist.jsx', 'Insights.jsx', 'Reports.jsx', 'DummyDashboard.jsx',
     'GerontologistDashboard.jsx', 'GeriatricianDashboard.jsx', 'FamilyDoctorDashboard.jsx',
     'PsychologistDashboard.jsx', 'PhysiotherapistDashboard.jsx', 'NutritionistDashboard.jsx',
     'ChefDashboard.jsx', 'NursingDashboard.jsx', 'FinanceDashboard.jsx', 'FamilyPortal.jsx',
  ].map(f => join(pagesDir, f)),
]

function processFile(filePath) {
  let content = readFileSync(filePath, 'utf-8')
  const fileName = filePath.split(/[/\\]/).pop()
  let changeCount = 0

  // Sort translations by length (longest first) to avoid partial replacements
  const sorted = Object.entries(JSX_TRANSLATIONS).sort((a, b) => b[0].length - a[0].length)

  for (const [eng, spa] of sorted) {
    if (eng.length < 3) continue // Skip very short strings

    const escaped = eng.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    // Pattern 1: >Text< (JSX text content)
    const jsxPattern = new RegExp(`(>\\s*)${escaped}(\\s*<)`, 'g')
    const before = content
    content = content.replace(jsxPattern, (match, pre, post) => {
      if (match.includes('t({')) return match // Already translated
      changeCount++
      return `${pre}{t({ es: '${spa.replace(/'/g, "\\'")}', en: '${eng.replace(/'/g, "\\'")}' })}${post}`
    })

    // Pattern 2: '>Text' at end of line (JSX text that continues)
    // This catches: <span>Text</span> style patterns
  }

  // Also handle section header patterns like:
  // <h3 className="...">Section Title</h3>
  // <p className="...">Description text</p>
  
  if (changeCount > 0) {
    writeFileSync(filePath, content, 'utf-8')
    console.log(`  UPDATED (${changeCount} JSX changes): ${fileName}`)
  } else {
    console.log(`  NO JSX CHANGES: ${fileName}`)
  }
}

console.log('Third pass - JSX text content...')
for (const file of filesToProcess) {
  try {
    processFile(file)
  } catch (err) {
    console.error(`  ERROR: ${file}: ${err.message}`)
  }
}
console.log('Done!')
