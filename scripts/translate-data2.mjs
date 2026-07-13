import fs from 'fs'
import path from 'path'

// ============================================================
// PASS 2: Translate remaining English strings
// Sorted by length (longest first) to avoid partial replacements
// ============================================================

const TRANSLATIONS = [
  // === CHEF DASHBOARD ===
  ['Executive Chef -- Kitchen Operations', 'Chef Ejecutivo -- Operaciones de Cocina'],
  ['Therapeutic & Allergen-Safe Geriatric Cuisine', 'Cocina Geriátrica Terapéutica y Segura para Alérgenos'],
  ['Building C, Main Kitchen', 'Edificio C, Cocina Principal'],
  ['Amatista Life -- LongevAI Center', 'Amatista Life -- Centro LongevAI'],
  ['Culinary Arts Diploma (Le Cordon Bleu, Madrid)', 'Diploma en Artes Culinarias (Le Cordon Bleu, Madrid)'],
  ['Food Safety Level 4, Allergen Management Certified', 'Seguridad Alimentaria Nivel 4, Certificado en Manejo de Alérgenos'],
  ['Over 20 years in professional kitchens. Specializing in therapeutic culinary solutions for geriatric care, with deep expertise in allergen-safe cooking, dysphagia-adapted textures, and metabolic-diet compliance.', 'Más de 20 años en cocinas profesionales. Especializado en soluciones culinarias terapéuticas para cuidado geriátrico, con experiencia en cocina segura para alérgenos, texturas adaptadas para disfagia y cumplimiento de dietas metabólicas.'],
  ['Chef Marco Pellegrini', 'Chef Marco Pellegrini'],
  ['Chef -- Daily Kitchen Operations', 'Chef -- Operaciones Diarias de Cocina'],
  ['Kitchen Command Center', 'Centro de Comando de Cocina'],
  ['Resident Allergen Registry', 'Registro de Alérgenos de Residentes'],
  ['Service Progress', 'Progreso de Servicio'],
  ['Total Items', 'Total de Artículos'],
  ['Next Delivery', 'Próxima Entrega'],
  ['Avg Daily Cost', 'Costo Diario Promedio'],
  ['Real-Time Stock Levels', 'Niveles de Inventario en Tiempo Real'],
  ['Stock Distribution by Category', 'Distribución de Inventario por Categoría'],
  ['Stock Level', 'Nivel de Inventario'],
  ['Weekly Food Waste Tracker', 'Rastreador Semanal de Desperdicio Alimentario'],
  ['Food Waste', 'Desperdicio Alimentario'],
  ['Dish Performance Scoreboard', 'Tablero de Rendimiento de Platillos'],
  ['Recent Resident Feedback', 'Retroalimentación Reciente de Residentes'],
  ['Weekly Cost Trend', 'Tendencia de Costos Semanales'],
  ['Purchase & Delivery Log', 'Registro de Compras y Entregas'],
  ['Cost Analytics', 'Analítica de Costos'],
  ['License Number', 'Número de Licencia'],
  ['Office Location', 'Ubicación de Oficina'],
  ['Shift Start', 'Inicio de Turno'],
  ['High-Calorie Enriched', 'Enriquecida Alta en Calorías'],
  ['Dairy-free margarine. Extra avocado.', 'Margarina sin lácteos. Aguacate extra.'],
  ['Smooth consistency. Thickened.', 'Consistencia suave. Espesada.'],
  ['Egg-free bread. Turkey slices.', 'Pan sin huevo. Rebanadas de pavo.'],
  ['Soft-cooked salmon. Extra butter in mash.', 'Salmón cocido suave. Mantequilla extra en puré.'],
  ['Portion controlled. Extra vegetables.', 'Porción controlada. Verduras extra.'],
  ['Blended smooth. Fortified with cream.', 'Licuado suave. Fortificado con crema.'],
  ['Certified GF oats. Nut-free.', 'Avena certificada sin gluten. Sin frutos secos.'],
  ['Soft bread. Enriched soup.', 'Pan suave. Sopa enriquecida.'],
  ['Blended smooth. Gravy added.', 'Licuado suave. Jugo de carne agregado.'],
  ['Olive oil base used. No parmesan, no butter, no cream. Dairy-free margarine available.', 'Base de aceite de oliva. Sin parmesano, sin mantequilla, sin crema. Margarina sin lácteos disponible.'],
  ['Separate cutting board designated. Utensils washed between prep.', 'Tabla de cortar separada designada. Utensilios lavados entre preparación.'],
  ['Corn tortilla verified GF. No flour contact. Salad dressing checked.', 'Tortilla de maíz verificada sin gluten. Sin contacto con harina. Aderezo verificado.'],
  ['Dedicated GF prep zone. Separate toaster. Staff glove change protocol.', 'Zona de preparación sin gluten dedicada. Tostador separado. Protocolo de cambio de guantes.'],
  ['Salmon was too dry. Preferred yesterday', 'El salmón estaba muy seco. Prefirió el de ayer'],
  ['Appreciates the low-sodium options. Flavors still good.', 'Aprecia las opciones bajas en sodio. Los sabores siguen buenos.'],
  ['Pureed stew was grainy. Needs finer blending.', 'El estofado en puré tenía grumos. Necesita licuado más fino.'],
  ['Really liked the turkey meatballs. Great seasoning.', 'Le gustaron mucho las albóndigas de pavo. Gran sazón.'],

  // === DASHBOARD HUB ===
  ['Select a dashboard to view. Each role has a specialized view of the LongevAI system.', 'Selecciona un panel para ver. Cada rol tiene una vista especializada del sistema LongevAI.'],

  // === DUMMY DASHBOARD ===
  ['Nutritionist Dashboard', 'Panel del Nutriólogo'],
  ['Smart Nutrition Control Panel', 'Panel de Control de Nutrición Inteligente'],
  ['Chef Dashboard', 'Panel del Chef'],
  ['Kitchen Execution & Inventory Dashboard', 'Panel de Ejecución de Cocina e Inventario'],
  ['Nursing Supervisor Dashboard', 'Panel de Supervisión de Enfermería'],
  ['Shift Operations & Daily Care Dashboard', 'Panel de Operaciones por Turno y Cuidado Diario'],
  ['Finance & Admin Dashboard', 'Panel de Finanzas y Administración'],
  ['Financial Control & Efficiency Dashboard', 'Panel de Control Financiero y Eficiencia'],
  ['Family Wellbeing Portal', 'Portal de Bienestar Familiar'],
  ["Your Loved One's Wellbeing Portal", 'Portal de Bienestar de su Ser Querido'],

  // === FAMILY DOCTOR DASHBOARD ===
  ['Family Doctor -- Weekly Clinical Reviewer', 'Médico Familiar -- Revisor Clínico Semanal'],
  ['Family Medicine, Geriatric Primary Care & Chronic Disease Management', 'Medicina Familiar, Atención Primaria Geriátrica y Manejo de Enfermedades Crónicas'],
  ['Building B, Office 102', 'Edificio B, Consultorio 102'],
  ['MD, Family Medicine (Universidad Autonoma de Madrid)', 'Médico, Medicina Familiar (Universidad Autónoma de Madrid)'],
  ['Board Certified Family Physician, Geriatric Primary Care Certificate', 'Médico Familiar Certificado, Certificado en Atención Primaria Geriátrica'],
  ['Family Doctor -- Weekly Reviewer', 'Médico Familiar -- Revisor Semanal'],
  ['Clinical Evolution Panel', 'Panel de Evolución Clínica'],
  ['Blood Pressure Trend', 'Tendencia de Presión Arterial'],
  ['Glucose & SpO2 Trend', 'Tendencia de Glucosa y SpO2'],
  ['Medication Change Log', 'Registro de Cambios de Medicación'],
  ['Clinical Incident Timeline', 'Línea de Tiempo de Incidentes Clínicos'],
  ['Inter-Specialist Reports', 'Reportes Inter-Especialistas'],
  ['Clinical KPI Scoreboard', 'Tablero de KPIs Clínicos'],
  ['Hospital Escalation', 'Escalación Hospitalaria'],
  ['Weekly Review Form', 'Formulario de Revisión Semanal'],
  ['Clinical Observations', 'Observaciones Clínicas'],
  ['Medication Adjustments', 'Ajustes de Medicación'],
  ['Instructions to Nursing', 'Instrucciones a Enfermería'],
  ['Referrals & Next Steps', 'Referencias y Próximos Pasos'],
  ['Side Effects', 'Efectos Secundarios'],
  ['Request Clarification', 'Solicitar Aclaración'],
  ['Hide Historical Trend', 'Ocultar Tendencia Histórica'],
  ['View Historical Trend', 'Ver Tendencia Histórica'],
  ['BP Control Rate', 'Tasa de Control de PA'],
  ['Glucose in Range', 'Glucosa en Rango'],
  ['Therapeutic Adherence', 'Adherencia Terapéutica'],
  ['Nursing Supervisor', 'Supervisora de Enfermería'],
  ['GDS improved from 12 to 8. Social engagement increasing. Continue current approach.', 'GDS mejoró de 12 a 8. Participación social en aumento. Continuar enfoque actual.'],
  ['TUG improved 18s to 14s. Balance exercises showing results. Falls risk decreasing.', 'TUG mejoró de 18s a 14s. Ejercicios de equilibrio mostrando resultados. Riesgo de caídas disminuyendo.'],
  ['Meal adherence 88%. Weight stable. Glucose diet modifications working well.', 'Adherencia alimentaria 88%. Peso estable. Modificaciones dietéticas para glucosa funcionando bien.'],
  ['TUG 16s (no improvement from baseline). Knee pain limiting progress. Routine adapted.', 'TUG 16s (sin mejora desde línea base). Dolor de rodilla limitando progreso. Rutina adaptada.'],
  ['Pain management is prerequisite for mobility gains. Consider analgesic timing.', 'Manejo del dolor es prerrequisito para ganancia en movilidad. Considerar horario de analgésicos.'],
  ['GDS 8. Mood stable. Frustration about mobility noted.', 'GDS 8. Estado de ánimo estable. Frustración por movilidad notada.'],
  ['Monitor for depression secondary to functional decline. Mobility frustration may worsen mood.', 'Monitorear depresión secundaria a declive funcional. Frustración por movilidad puede empeorar ánimo.'],
  ['BMI 25.2. Adherence 85%. Anti-inflammatory diet introduced.', 'IMC 25.2. Adherencia 85%. Dieta antiinflamatoria introducida.'],
  ['GDS worsened to 12. Urgent review needed. Isolation increasing.', 'GDS empeoró a 12. Revisión urgente necesaria. Aislamiento en aumento.'],
  ['Mediterranean diet started. Caloric target 1800kcal. Adherence 72% -- improving.', 'Dieta mediterránea iniciada. Objetivo calórico 1800kcal. Adherencia 72% -- mejorando.'],
  ['Low-intensity cardiovascular program started. Monitoring BP during exercise.', 'Programa cardiovascular de baja intensidad iniciado. Monitoreando PA durante ejercicio.'],
  ['Required due to regular Ibuprofen use. No GI complaints.', 'Requerido por uso regular de Ibuprofeno. Sin quejas GI.'],

  // === FAMILY PORTAL ===
  ['Physical Vitality', 'Vitalidad Física'],
  ['Nourishment & Taste', 'Nutrición y Sabor'],
  ['Engagement & Purpose', 'Participación y Propósito'],
  ['Safety & Peace', 'Seguridad y Paz'],
  ['Overall Wellbeing', 'Bienestar General'],
  ['Activity Participation', 'Participación en Actividades'],
  ['Meal Completion', 'Ingesta Completa'],
  ['Sleep Quality', 'Calidad de Sueño'],
  ['Social Interactions', 'Interacciones Sociales'],
  ['Exercise Adherence', 'Adherencia al Ejercicio'],
  ['Blood Sugar Stability', 'Estabilidad de Azúcar en Sangre'],
  ['Needs Support', 'Necesita Apoyo'],
  ['Family Member -- Primary Contact', 'Familiar -- Contacto Principal'],
  ['Family Member -- Monthly access + notifications', 'Familiar -- Acceso mensual + notificaciones'],
  ["Today's Snapshot", 'Resumen de Hoy'],
  ['Care Team Status', 'Estado del Equipo de Cuidado'],
  ['Wellbeing Dimensions', 'Dimensiones de Bienestar'],
  ["This Week's Highlights", 'Destacados de Esta Semana'],
  ['Compared to Last Week', 'Comparado con la Semana Pasada'],
  ['Weekly Activity Schedule', 'Horario Semanal de Actividades'],
  ['Monthly Narrative Report', 'Reporte Narrativo Mensual'],
  ['Key Metrics This Month', 'Métricas Clave Este Mes'],
  ['Wellbeing Trend', 'Tendencia de Bienestar'],
  ['Care Team Recommendations', 'Recomendaciones del Equipo de Cuidado'],
  ['Moments Gallery', 'Galería de Momentos'],
  ['Book a Visit', 'Reservar una Visita'],
  ['Visit History', 'Historial de Visitas'],
  ['Visit Guidelines', 'Guías de Visita'],
  ['Conversation History', 'Historial de Conversación'],
  ['Send a Message', 'Enviar un Mensaje'],
  ['Quick Messages', 'Mensajes Rápidos'],
  ['Preferred Contact', 'Contacto Preferido'],
  ['Emergency Contact', 'Contacto de Emergencia'],
  ['Portal Status', 'Estado del Portal'],
  ['Preferred Contact Method', 'Método de Contacto Preferido'],
  ['Email & Phone', 'Correo y Teléfono'],
  ['Chess Club', 'Club de Ajedrez'],
  ['Garden Walk', 'Paseo por el Jardín'],
  ['Reading Hour', 'Hora de Lectura'],
  ['Social Hour', 'Hora Social'],
  ['Birthday Party', 'Fiesta de Cumpleaños'],

  // === FINANCE DASHBOARD ===
  ['Monthly Revenue', 'Ingresos Mensuales'],
  ['Operating Margin', 'Margen Operativo'],
  ['Bed Occupancy Rate', 'Tasa de Ocupación de Camas'],
  ['Net Cash Position', 'Posición Neta de Efectivo'],
  ['Collection Rate', 'Tasa de Cobro'],
  ['Clinical Staff', 'Personal Clínico'],
  ['Nutrition & Kitchen', 'Nutrición y Cocina'],
  ['Therapy Services', 'Servicios de Terapia'],
  ['Facilities & Maintenance', 'Instalaciones y Mantenimiento'],
  ['Activity Programs', 'Programas de Actividades'],
  ['Nursing Salaries', 'Salarios de Enfermería'],
  ['Doctor Fees', 'Honorarios Médicos'],
  ['Specialist Contracts', 'Contratos de Especialistas'],
  ['Benefits & Insurance', 'Prestaciones y Seguros'],
  ['Raw Food & Supplies', 'Alimentos y Suministros'],
  ['Kitchen Staff', 'Personal de Cocina'],
  ['Dietary Supplements', 'Suplementos Dietéticos'],
  ['Equipment Maintenance', 'Mantenimiento de Equipo'],
  ['Special Diets', 'Dietas Especiales'],
  ['Equipment & Supplies', 'Equipo y Suministros'],
  ['External Specialists', 'Especialistas Externos'],
  ['Management Salaries', 'Salarios Administrativos'],
  ['Insurance Premiums', 'Primas de Seguros'],
  ['Legal & Compliance', 'Legal y Cumplimiento'],
  ['Maintenance & Repairs', 'Mantenimiento y Reparaciones'],
  ['Equipment Depreciation', 'Depreciación de Equipo'],
  ['Cleaning Services', 'Servicios de Limpieza'],
  ['Safety & Compliance', 'Seguridad y Cumplimiento'],
  ['Falls Prevention', 'Prevención de Caídas'],
  ['Reduced Readmissions', 'Readmisiones Reducidas'],
  ['Staff Efficiency', 'Eficiencia del Personal'],
  ['Budget vs Actual', 'Presupuesto vs Real'],

  // === GERONTOLOGIST DASHBOARD ===
  ['Cognitive Stimulation', 'Estimulación Cognitiva'],
  ['Morning Briefing', 'Briefing Matutino'],

  // === NURSING DASHBOARD ===
  ['Documented', 'Documentado'],
  ['Shift Progress', 'Progreso del Turno'],
  ['Needs Attention', 'Necesita Atención'],
  ['Critical Watch', 'Vigilancia Crítica'],

  // === COMMON SECTION HEADERS ===
  ['Conditions', 'Condiciones'],
  ['Description', 'Descripción'],
  ['Patient:', 'Paciente:'],
  ['Resident:', 'Residente:'],
  ['Age:', 'Edad:'],
  ['Week:', 'Semana:'],
  ['Last Eval:', 'Última Eval:'],
  ['My Profile', 'Mi Perfil'],
  ['Cancel', 'Cancelar'],
]

// Sort by length (longest first)
const SORTED = TRANSLATIONS.sort((a, b) => b[0].length - a[0].length)

function translateFile(fp) {
  let code = fs.readFileSync(fp, 'utf8')
  let changeCount = 0

  for (const [eng, esp] of SORTED) {
    if (eng === esp) continue

    // Try single quotes
    const sq = `'${eng}'`
    const sqR = `'${esp}'`
    while (code.includes(sq)) {
      code = code.replace(sq, sqR)
      changeCount++
    }

    // Try double quotes
    const dq = `"${eng}"`
    const dqR = `"${esp}"`
    while (code.includes(dq)) {
      code = code.replace(dq, dqR)
      changeCount++
    }

    // Try backtick template literals
    const bt = `\`${eng}\``
    const btR = `\`${esp}\``
    while (code.includes(bt)) {
      code = code.replace(bt, btR)
      changeCount++
    }

    // Also match as partial inside strings (e.g., inside JSX text)
    // Only for shorter labels that appear as text content
    if (eng.length <= 30) {
      const jsx1 = `>${eng}<`
      const jsx1R = `>${esp}<`
      while (code.includes(jsx1)) {
        code = code.replace(jsx1, jsx1R)
        changeCount++
      }
      
      const jsx2 = `>${eng}</`
      const jsx2R = `>${esp}</`
      while (code.includes(jsx2)) {
        code = code.replace(jsx2, jsx2R)
        changeCount++
      }

      // Inside curly braces in JSX
      const jsx3 = `{${eng}}`
      const jsx3R = `{${esp}}`
      // Skip these - too risky
    }
  }

  if (changeCount > 0) {
    fs.writeFileSync(fp, code)
    console.log(`${fp}: ${changeCount} translations`)
  }
  return changeCount
}

const dirs = ['src/pages', 'src/components']
let total = 0
for (const dir of dirs) {
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.jsx'))) {
    total += translateFile(path.join(dir, file))
  }
}
console.log(`\nTotal: ${total} translations applied`)
