import fs from 'fs'

const files = [
  'src/pages/ExecutiveDashboard.jsx',
  'src/pages/FamilyDoctorDashboard.jsx',
  'src/pages/FamilyPortal.jsx',
  'src/pages/FinanceDashboard.jsx',
  'src/pages/GeriatricianDashboard.jsx',
  'src/pages/NutritionistDashboard.jsx',
]

const helper = [
  '',
  '// Module-level translation helper for static data',
  'const _dirLang = typeof localStorage !== "undefined" ? localStorage.getItem("longevai-lang") || "es" : "es"',
  'const t = (obj) => obj[_dirLang] || obj.es',
  '',
].join('\n')

for (const fp of files) {
  let code = fs.readFileSync(fp, 'utf8')
  const lines = code.split('\n')
  
  // Find last import line
  let lastImportIdx = -1
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (line.startsWith('import ') || line.match(/^}\s*from\s+['"]/)) {
      lastImportIdx = i
    }
  }
  
  if (lastImportIdx === -1) {
    console.log('SKIP (no imports):', fp)
    continue
  }
  
  // Insert helper after last import
  lines.splice(lastImportIdx + 1, 0, helper)
  fs.writeFileSync(fp, lines.join('\n'))
  console.log('Fixed:', fp)
}

console.log('\nDone!')
