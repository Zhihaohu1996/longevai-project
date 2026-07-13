import fs from 'fs'
import path from 'path'

const dirs = ['src/pages', 'src/components']
const issues = []

for (const dir of dirs) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jsx'))
  for (const file of files) {
    const fp = path.join(dir, file)
    const code = fs.readFileSync(fp, 'utf8')
    
    // Check for duplicate _dirLang
    const dirLangCount = (code.match(/const _dirLang/g) || []).length
    if (dirLangCount > 1) {
      issues.push(`DUPLICATE HELPER (${dirLangCount}x): ${fp}`)
    }
    
    // Check for any t({ that's NOT inside a function body
    const lines = code.split('\n')
    let braceDepth = 0
    let inImport = false
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      
      // Skip import lines and helper definition lines
      if (line.trim().startsWith('import ') || line.includes('const _dirLang') || line.includes('const t = (obj)')) continue
      
      // Track brace depth to know if we're inside a function
      for (const ch of line) {
        if (ch === '{') braceDepth++
        if (ch === '}') braceDepth--
      }
      
      // If braceDepth <= 0, we're at module level
      if (braceDepth <= 0 && line.includes('t({') && !line.trim().startsWith('//')) {
        issues.push(`MODULE-LEVEL t() at ${fp}:${i + 1}: ${line.trim().substring(0, 100)}`)
      }
    }
  }
}

if (issues.length === 0) {
  console.log('No issues found!')
} else {
  console.log('Issues found:\n')
  issues.forEach(i => console.log(i))
}
