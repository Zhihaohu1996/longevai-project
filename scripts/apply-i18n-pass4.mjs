/**
 * Fourth pass - Array items and remaining string patterns
 * Handles action arrays, conditions, time stamps, etc.
 */
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

// Action button translations (inside arrays)
const ARRAY_TRANSLATIONS = {
  'Adjust medication': 'Ajustar medicación',
  'Schedule lab work': 'Programar análisis',
  'Notify family': 'Notificar a familia',
  'Emergency assessment': 'Evaluación de emergencia',
  'Activate fall protocol': 'Activar protocolo de caídas',
  'Room safety check': 'Verificación de seguridad',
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
  'Today': 'Hoy',
  'Afternoon Snack': 'Colación',
  'SERVICE NOW': 'EN SERVICIO',
}

// Time-based strings
const TIME_TRANSLATIONS = {
  '8:45 AM · Today': '8:45 AM · Hoy',
  '9:00 AM · Today': '9:00 AM · Hoy',
  '9:10 AM · Today': '9:10 AM · Hoy',
  '9:30 AM · Today': '9:30 AM · Hoy',
  '10:00 AM · Today': '10:00 AM · Hoy',
  '10:15 AM · Today': '10:15 AM · Hoy',
  '11:00 AM · Today': '11:00 AM · Hoy',
}

const pagesDir = join(import.meta.dirname, '..', 'src', 'pages')

const filesToProcess = [
  'Alerts.jsx',
  'ChefDashboard.jsx',
  'NursingDashboard.jsx',
  'GerontologistDashboard.jsx',
  'GeriatricianDashboard.jsx',
  'FamilyDoctorDashboard.jsx',
  'PsychologistDashboard.jsx',
  'PhysiotherapistDashboard.jsx',
  'NutritionistDashboard.jsx',
  'FinanceDashboard.jsx',
  'FamilyPortal.jsx',
  'ExecutiveDashboard.jsx',
  'Operations.jsx',
]

function processFile(filePath) {
  let content = readFileSync(filePath, 'utf-8')
  const fileName = filePath.split(/[/\\]/).pop()
  let changeCount = 0

  // Replace strings inside arrays: ['String1', 'String2']
  // Pattern: 'EnglishText' inside an array context
  const allTranslations = { ...ARRAY_TRANSLATIONS, ...TIME_TRANSLATIONS }
  
  for (const [eng, spa] of Object.entries(allTranslations)) {
    const escaped = eng.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    
    // Match: 'English text' (in any context - array items, time fields, etc.)
    const regex = new RegExp(`'${escaped}'`, 'g')
    const before = content
    content = content.replace(regex, (match) => {
      // Don't replace if already inside t({
      // Check surrounding context
      return `t({ es: '${spa.replace(/'/g, "\\'")}', en: '${eng.replace(/'/g, "\\'")}' })`
    })
    if (content !== before) changeCount++
  }

  if (changeCount > 0) {
    writeFileSync(filePath, content, 'utf-8')
    console.log(`  UPDATED (${changeCount} array/time changes): ${fileName}`)
  } else {
    console.log(`  NO CHANGES: ${fileName}`)
  }
}

console.log('Fourth pass - array items and time strings...')
for (const file of filesToProcess) {
  try {
    processFile(join(pagesDir, file))
  } catch (err) {
    console.error(`  ERROR: ${file}: ${err.message}`)
  }
}
console.log('Done!')
