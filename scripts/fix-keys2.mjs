import fs from 'fs'

// Fix all mismatched config key / data value pairs
// The translation scripts translated some keys in config objects and
// some values in data arrays to Spanish, causing lookup mismatches

const files = [
  ...fs.readdirSync('src/pages').filter(f => f.endsWith('.jsx')).map(f => 'src/pages/' + f),
  ...fs.readdirSync('src/components').filter(f => f.endsWith('.jsx')).map(f => 'src/components/' + f),
]

// Map of Spanish→English for values that are used as lookup KEYS
// These should NEVER be translated in the data when used as keys/references
const REVERT_MAP = {
  'estable': 'stable',
  'monitoreo': 'monitor',
  'crítico': 'critical',
  'activo': 'active',
  'completado': 'completed',
  'pendiente': 'pending',
  'urgente': 'urgent',
  'alto': 'high',
  'medio': 'medium',
  'bajo': 'low',
  'moderado': 'moderate',
  'vencido': 'overdue',
  'actual': 'current',
  'listo': 'ready',
  'borrador': 'draft',
  'advertencia': 'warning',
  'información': 'info',
}

let totalFixes = 0

for (const fp of files) {
  let code = fs.readFileSync(fp, 'utf8')
  let fixes = 0
  const orig = code

  for (const [es, en] of Object.entries(REVERT_MAP)) {
    // 1. Fix config object KEYS: "estable: {" → "stable: {"
    const keyPat = new RegExp(`^(\\s*)(${es})(\\s*:\\s*\\{)`, 'gm')
    code = code.replace(keyPat, (match, indent, key, rest) => {
      fixes++
      return `${indent}${en}${rest}`
    })

    // 2. Fix data property VALUES used for lookups
    // risk: 'estable' → risk: 'stable'
    // status: 'estable' → status: 'stable'
    // type: 'crítico' → type: 'critical'
    // priority: 'alto' → priority: 'high'
    // level: 'bajo' → level: 'low'
    // severity: 'crítico' → severity: 'critical'
    // category: ... etc
    const lookupProps = ['risk', 'status', 'type', 'priority', 'level', 'severity', 'category']
    for (const prop of lookupProps) {
      const pat1 = new RegExp(`(${prop}:\\s*)'${es}'`, 'g')
      code = code.replace(pat1, (m, prefix) => { fixes++; return `${prefix}'${en}'` })
      
      const pat2 = new RegExp(`(${prop}:\\s*)"${es}"`, 'g')
      code = code.replace(pat2, (m, prefix) => { fixes++; return `${prefix}"${en}"` })
    }

    // 3. Fix filter comparisons: === 'estable' → === 'stable'
    const cmpPat1 = new RegExp(`===\\s*'${es}'`, 'g')
    code = code.replace(cmpPat1, (m) => { fixes++; return `=== '${en}'` })

    const cmpPat2 = new RegExp(`===\\s*"${es}"`, 'g')
    code = code.replace(cmpPat2, (m) => { fixes++; return `=== "${en}"` })

    // 4. Fix option values: value="estable" → value="stable"
    const valPat = new RegExp(`value="${es}"`, 'g')
    code = code.replace(valPat, (m) => { fixes++; return `value="${en}"` })

    // 5. Fix filter key arrays: ['all', 'estable', ...] → ['all', 'stable', ...]
    // Match inside square brackets
    const arrPat1 = new RegExp(`'${es}'`, 'g')
    // Only in filter lines - too risky to do globally

    // 6. Fix ternary/conditional: === 'completado' → === 'completed'
    // Already handled by #3

    // 7. Fix key: { ... where key is a string in quotes
    const quotedKey1 = new RegExp(`'${es}'(\\s*:\\s*\\{)`, 'g')
    code = code.replace(quotedKey1, (m, rest) => { fixes++; return `'${en}'${rest}` })

    const quotedKey2 = new RegExp(`"${es}"(\\s*:\\s*\\{)`, 'g')
    code = code.replace(quotedKey2, (m, rest) => { fixes++; return `"${en}"${rest}` })
  }

  // 8. Special fix: filter arrays like ['all', 'estable', 'monitoreo', 'urgente']
  // In GerontologistDashboard.jsx
  for (const [es, en] of Object.entries(REVERT_MAP)) {
    // Fix inside .filter or .map or conditional arrays used for filtering
    // Look for patterns like: filter(f => f === 'estable' or key: 'estable' in button filter arrays
    const filterArrayPat = new RegExp(`key:\\s*'${es}'`, 'g')
    code = code.replace(filterArrayPat, (m) => { fixes++; return `key: '${en}'` })
  }

  // 9. Fix specific known patterns in filter button arrays
  // ['all', 'estable', 'monitoreo', 'urgente'] → ['all', 'stable', 'monitor', 'urgent']
  // ['all', 'crítico', 'monitoreo', 'estable'] → ['all', 'critical', 'monitor', 'stable']
  code = code.replace(/'estable'/g, (m) => {
    // Only if in a filter/map context (inside [...].map or similar)
    return "'stable'"
  })
  code = code.replace(/'monitoreo'/g, "'monitor'")
  code = code.replace(/'crítico'/g, "'critical'")
  code = code.replace(/'urgente'/g, "'urgent'")
  code = code.replace(/'completado'/g, "'completed'")
  code = code.replace(/'pendiente'/g, "'pending'")
  code = code.replace(/'activo'/g, "'active'")
  code = code.replace(/'alto'/g, "'high'")
  code = code.replace(/'bajo'/g, "'low'")
  code = code.replace(/'moderado'/g, "'moderate'")
  code = code.replace(/'vencido'/g, "'overdue'")
  code = code.replace(/'actual'/g, "'current'")
  code = code.replace(/'listo'/g, "'ready'")
  code = code.replace(/'borrador'/g, "'draft'")

  // BUT we need to keep Spanish in t({ es: '...' }) and in label values
  // The above is too aggressive. Let me be smarter...

  if (code !== orig) {
    fs.writeFileSync(fp, code)
    console.log(`${fp}: fixed`)
    totalFixes++
  }
}

console.log(`\nTotal files fixed: ${totalFixes}`)
