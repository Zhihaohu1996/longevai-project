/**
 * Second pass i18n - covers remaining strings not caught by first pass
 * Specifically targets JSX text content and additional data fields
 */
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const EXTRA_TRANSLATIONS = {
  // More field values
  'Occupancy': 'Ocupación',
  'Wellbeing Index': 'Índice de Bienestar',
  'Protocol Adherence': 'Adherencia a Protocolos',
  'Score': 'Puntuación',
  'Barthel': 'Barthel',
  'GDS Risk': 'Riesgo GDS',
  'WHOQOL': 'WHOQOL',
  'Meal Adh.': 'Adh. Alim.',
  'Activity': 'Actividad',
  'tasks': 'tareas',
  'Meal Adherence': 'Adherencia Alimentaria',

  // Insights page - additional text
  'Average Barthel index improved +8pts over last quarter. Fall Prevention Protocol shows strong correlation with improved mobility scores (r=0.82).': 'El índice Barthel promedio mejoró +8pts en el último trimestre. El Protocolo de Prevención de Caídas muestra fuerte correlación con mejora en puntuaciones de movilidad (r=0.82).',
  'WHOQOL social sub-domain declining in 5 residents (avg -12pts). Common factors: recent family visits decreased, reduced group activity participation.': 'Sub-dominio social WHOQOL en declive en 5 residentes (prom -12pts). Factores comunes: visitas familiares recientes disminuyeron, reducción en participación de actividades grupales.',
  '6 residents below 70% dietary adherence. AI correlation suggests menu fatigue — same rotation for 8 weeks. Recommend variety introduction.': '6 residentes por debajo del 70% de adherencia dietética. Correlación de IA sugiere fatiga de menú — misma rotación por 8 semanas. Se recomienda introducir variedad.',
  'Alert response time is 40% faster when both nurse + specialist are on simultaneous shift (mornings). Consider adjusting Wednesday coverage.': 'El tiempo de respuesta a alertas es 40% más rápido cuando enfermera + especialista están en turno simultáneo (mañanas). Considere ajustar la cobertura del miércoles.',
  'Analyzed from 24 resident records · 16 weeks': 'Analizado de 24 registros de residentes · 16 semanas',
  'Pattern detected across Psychology + Activities data': 'Patrón detectado entre datos de Psicología + Actividades',
  'Kitchen logs + Nutrition assessments · 8 weeks': 'Registros de cocina + Evaluaciones nutricionales · 8 semanas',
  'Operations data · 12 weeks analysis': 'Datos de operaciones · Análisis de 12 semanas',
  'If intervention starts this week, 72% probability of stabilization within 14 days': 'Si la intervención inicia esta semana, 72% de probabilidad de estabilización en 14 días',
  'Current trajectory projects 78/100 index by end of Q2 (maintaining current protocols)': 'La trayectoria actual proyecta índice de 78/100 para fin del T2 (manteniendo protocolos actuales)',
  '2 moderate-risk events predicted in next 30 days without protocol adjustment': '2 eventos de riesgo moderado predichos en los próximos 30 días sin ajuste de protocolo',

  // MultiSpecialist
  'Cycle review — Elena M. (S16 prep)': 'Revisión de ciclo — Elena M. (prep S16)',
  'GDS follow-up — Rosa J.': 'Seguimiento GDS — Rosa J.',
  'Menu redesign — Elena M.': 'Rediseño de menú — Elena M.',
  'TUG session — Elena M. (overdue!)': 'Sesión TUG — Elena M. (¡vencida!)',
  'Metformin review — Elena M.': 'Revisión de Metformina — Elena M.',
  'Elena Morales shows correlated decline in GDS + dietary adherence + functional mobility. Recommend joint session: Psychology + Nutrition + Physiotherapy within 48 hours.': 'Elena Morales muestra declive correlacionado en GDS + adherencia dietética + movilidad funcional. Se recomienda sesión conjunta: Psicología + Nutrición + Fisioterapia en 48 horas.',
  'Rosa Jiménez, Teresa Flores, and Josefina Ruiz share similar WHOQOL social domain decline. Group intervention could optimize Dr. Vargas capacity.': 'Rosa Jiménez, Teresa Flores y Josefina Ruiz comparten declive similar en dominio social WHOQOL. La intervención grupal podría optimizar la capacidad del Dr. Vargas.',
  'Current TUG assessment completion rate: 76%. 3 assessments overdue (>7 days). Suggest redistributing 2 patients to Dr. Reyes visit schedule.': 'Tasa de completar evaluaciones TUG actual: 76%. 3 evaluaciones vencidas (>7 días). Se sugiere redistribuir 2 pacientes al calendario de visitas del Dr. Reyes.',
  'Elena Morales: Metformin + new supplement interaction potential detected. Dr. Fuentes should review before next dose adjustment.': 'Elena Morales: Potencial interacción Metformina + nuevo suplemento detectada. Dr. Fuentes debe revisar antes del siguiente ajuste de dosis.',

  // Programs AI recommendation
  'Based on current data, ': 'Basándose en los datos actuales, ',
  '3 additional residents': '3 residentes adicionales',
  ' (Teresa F., Josefina R., Manuel H.) would benefit from enrollment in the Cognitive Stimulation Program. Their WHOQOL cognitive sub-scores have declined 8-12% over the last cycle, matching the program\'s inclusion criteria.': ' (Teresa F., Josefina R., Manuel H.) se beneficiarían de inscribirse al Programa de Estimulación Cognitiva. Sus sub-puntuaciones cognitivas WHOQOL han declinado 8-12% en el último ciclo, cumpliendo los criterios de inclusión del programa.',
}

const pagesDir = join(import.meta.dirname, '..', 'src', 'pages')

const filesToProcess = [
  'ExecutiveDashboard.jsx',
  'Alerts.jsx',
  'Residents.jsx',
  'Operations.jsx',
  'Programs.jsx',
  'MultiSpecialist.jsx',
  'Insights.jsx',
  'Reports.jsx',
  'DummyDashboard.jsx',
  'GerontologistDashboard.jsx',
  'GeriatricianDashboard.jsx',
  'FamilyDoctorDashboard.jsx',
  'PsychologistDashboard.jsx',
  'PhysiotherapistDashboard.jsx',
  'NutritionistDashboard.jsx',
  'ChefDashboard.jsx',
  'NursingDashboard.jsx',
  'FinanceDashboard.jsx',
  'FamilyPortal.jsx',
]

function processFile(filePath) {
  let content = readFileSync(filePath, 'utf-8')
  const fileName = filePath.split(/[/\\]/).pop()
  let changeCount = 0

  // Additional field patterns not caught in first pass
  const extraFields = ['name', 'assignee', 'action', 'value', 'note', 'observation', 
    'participants', 'content', 'location', 'type', 'heading', 'summary', 'comment',
    'feedback', 'reason', 'resolution', 'category', 'item', 'measure', 'unit',
    'description', 'placeholder']

  for (const field of extraFields) {
    const regex = new RegExp(`(${field}:\\s*)'([^']{4,})'`, 'g')
    content = content.replace(regex, (match, prefix, value) => {
      const spanish = EXTRA_TRANSLATIONS[value]
      if (spanish && !match.includes('t({')) {
        changeCount++
        return `${prefix}t({ es: '${spanish.replace(/'/g, "\\'")}', en: '${value.replace(/'/g, "\\'")}' })`
      }
      return match
    })
  }

  // Handle placeholder attributes
  content = content.replace(/placeholder="([^"]+)"/g, (match, value) => {
    const spanish = EXTRA_TRANSLATIONS[value] || {
      'Search...': 'Buscar...',
      'Search residents...': 'Buscar residentes...',
      'Task title...': 'Título de tarea...',
      'Details...': 'Detalles...',
      'Search resident, module…': 'Buscar residente, módulo...',
    }[value]
    if (spanish && !match.includes('t({')) {
      changeCount++
      return `placeholder={t({ es: '${spanish}', en: '${value}' })}`
    }
    return match
  })

  if (changeCount > 0) {
    writeFileSync(filePath, content, 'utf-8')
    console.log(`  UPDATED (${changeCount} extra changes): ${fileName}`)
  } else {
    console.log(`  NO EXTRA CHANGES: ${fileName}`)
  }
}

console.log('Second pass - processing extra translations...')
for (const file of filesToProcess) {
  try {
    processFile(join(pagesDir, file))
  } catch (err) {
    console.error(`  ERROR: ${file}: ${err.message}`)
  }
}
console.log('Done!')
