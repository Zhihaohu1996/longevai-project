import fs from 'fs'
import path from 'path'

const HELPER_LINES = [
  '// Module-level translation helper for static data',
  'const _dirLang = typeof localStorage !== "undefined" ? localStorage.getItem("longevai-lang") || "es" : "es"',
  'const t = (obj) => obj[_dirLang] || obj.es',
]

const HELPER_BLOCK = HELPER_LINES.join('\n')

function processFile(fp) {
  let code = fs.readFileSync(fp, 'utf8')
  
  // Check if file uses t({ at all
  if (!code.includes('t({')) return 'skip-no-t'
  
  // 1. Remove ALL existing module-level helpers (clean slate)
  // Remove lines containing the helper markers
  const lines = code.split('\n')
  const cleanLines = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.includes('// Module-level translation helper') ||
        line.includes('const _dirLang = typeof localStorage') ||
        (line.includes('const t = (obj) => obj[_dirLang]') && !line.includes('const { t }'))) {
      // Skip this line (and any blank line after the block)
      i++
      continue
    }
    cleanLines.push(line)
    i++
  }
  
  // Remove consecutive blank lines left behind (max 2 consecutive)
  const finalLines = []
  let blankCount = 0
  for (const line of cleanLines) {
    if (line.trim() === '') {
      blankCount++
      if (blankCount <= 2) finalLines.push(line)
    } else {
      blankCount = 0
      finalLines.push(line)
    }
  }
  
  code = finalLines.join('\n')
  
  // 2. Find the last import line
  const codeLines = code.split('\n')
  let lastImportIdx = -1
  for (let j = 0; j < codeLines.length; j++) {
    const trimmed = codeLines[j].trim()
    if (trimmed.startsWith('import ') || trimmed.match(/^}\s*from\s+['"]/)) {
      lastImportIdx = j
    }
  }
  
  if (lastImportIdx === -1) return 'skip-no-imports'
  
  // 3. Insert the helper ONCE after last import
  codeLines.splice(lastImportIdx + 1, 0, '', ...HELPER_LINES, '')
  
  fs.writeFileSync(fp, codeLines.join('\n'))
  return 'fixed'
}

// Process ALL jsx files
const dirs = ['src/pages', 'src/components']
let fixed = 0, skipped = 0

for (const dir of dirs) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jsx'))
  for (const file of files) {
    const fp = path.join(dir, file)
    const result = processFile(fp)
    if (result === 'fixed') {
      console.log(`FIXED: ${fp}`)
      fixed++
    } else {
      console.log(`SKIP:  ${fp} (${result})`)
      skipped++
    }
  }
}

console.log(`\nDone! Fixed: ${fixed}, Skipped: ${skipped}`)
