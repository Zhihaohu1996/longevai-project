import fs from 'fs'
import path from 'path'

// Find remaining English strings in data arrays
const ENGLISH_PATTERN = /[A-Z][a-z]{3,}/  // Words starting with capital, 4+ chars
const SKIP_WORDS = new Set([
  'Elena', 'Morales', 'Jorge', 'Hernández', 'Rosa', 'Jiménez', 'Carlos', 'Medina',
  'Martha', 'López', 'Dolores', 'Aguilar', 'Héctor', 'Navarro', 'Enrique', 'Salazar',
  'Teresa', 'Flores', 'Josefina', 'Ruiz', 'Isabel', 'Ramírez', 'Raúl', 'Castellanos',
  'García', 'Vargas', 'Castillo', 'Torres', 'Fuentes', 'Méndez', 'Ríos', 'Reyes',
  'Gomez', 'Rivera', 'Delgado', 'Vega', 'Luna',
  'Barthel', 'WHOQOL', 'Metformin', 'Sertraline', 'Amlodipine', 'Lisinopril',
  'Omeprazole', 'Levothyroxine', 'Metoprolol', 'Gabapentin', 'Levodopa',
  'Carbidopa', 'Donepezil', 'Enalapril', 'Atorvastatin', 'Simvastatin',
  'Alprazolam', 'Zolpidem', 'Losartan', 'Ramipril', 'Escitalopram',
  'Duloxetine', 'Medicare', 'UNAM', 'ITESM', 'ALAF', 'LongevAI',
  'April', 'March', 'January', 'February', 'Cycle',
  'TUG', 'GDS', 'BMI', 'DM2', 'T2DM', 'HbA1c', 'KATZ', 'MMSE',
  'React', 'Chart', 'Icon', 'Container', 'Line', 'Area', 'Radar', 'Grid',
  'None', 'Quinoa', 'Omega', 'Parkinson', 'Anemia', 'Osteoporosis',
  'Calcium', 'Data', 'Score',
])

const dirs = ['src/pages']
const remaining = []

for (const dir of dirs) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jsx'))
  for (const file of files) {
    const fp = path.join(dir, file)
    const code = fs.readFileSync(fp, 'utf8')
    const lines = code.split('\n')
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      // Look for string values that contain English phrases
      // Match quoted strings
      const matches = line.match(/'([^']{10,})'/g) || []
      const dmatches = line.match(/"([^"]{10,})"/g) || []
      const allMatches = [...matches, ...dmatches]
      
      for (const m of allMatches) {
        const str = m.slice(1, -1)
        // Skip if it's a CSS class, path, or already Spanish
        if (str.includes('bg-') || str.includes('text-') || str.includes('border-') ||
            str.includes('from-') || str.includes('rounded') || str.includes('shadow') ||
            str.includes('font-') || str.includes('/') || str.includes('className') ||
            str.includes('ring-') || str.includes('flex') || str.includes('grid') ||
            str.includes('hover:') || str.includes('px-') || str.includes('py-') ||
            str.includes('gap-') || str.includes('space-') || str.includes('tracking-') ||
            str.includes('#') || str.includes('gradient') || str.includes('lucide') ||
            str.includes('recharts') || str.includes('.jsx') || str.includes('.js') ||
            str.includes('import') || str.includes('longevai') ||
            str.match(/^\d/) || str.match(/^[a-z]+:/) ||
            str.includes('á') || str.includes('é') || str.includes('í') || str.includes('ó') || str.includes('ú') || str.includes('ñ') || str.includes('ü')) continue
        
        // Check for English words
        const words = str.split(/\s+/)
        const englishWords = words.filter(w => {
          const clean = w.replace(/[^a-zA-Z]/g, '')
          return clean.length >= 4 && ENGLISH_PATTERN.test(clean) && !SKIP_WORDS.has(clean)
        })
        
        if (englishWords.length >= 2) {
          // Check if inside t({})
          const before = code.substring(Math.max(0, code.indexOf(m, lines.slice(0, i).join('\n').length) - 100), code.indexOf(m, lines.slice(0, i).join('\n').length))
          const isInT = /t\(\{[^}]*$/.test(before)
          if (!isInT) {
            remaining.push(`${file}:${i+1}: ${str.substring(0, 100)}`)
          }
        }
      }
    }
  }
}

console.log(`Remaining English strings (${remaining.length}):\n`)
remaining.forEach(r => console.log(r))
