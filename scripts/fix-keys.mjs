import fs from 'fs'

// The translation scripts translated BOTH object keys AND data values,
// but the lookups like CONFIG[item.status] break when keys and values
// don't match. We need to find all mismatched key/value pairs.

// Strategy: Find all config objects (KEY: { label: ... }) and
// all data values that reference those keys, ensure they match.

const files = [
  ...fs.readdirSync('src/pages').filter(f => f.endsWith('.jsx')).map(f => 'src/pages/' + f),
  ...fs.readdirSync('src/components').filter(f => f.endsWith('.jsx')).map(f => 'src/components/' + f),
]

// These are status/type values that should be ENGLISH keys (used for lookups)
// but may have been translated to Spanish in the data arrays
const KEY_VALUE_PAIRS = [
  // [brokenSpanish, correctEnglish]
  ['estable', 'stable'],
  ['monitoreo', 'monitor'],
  ['crítico', 'critical'],
  ['activo', 'active'],
  ['completado', 'completed'],
  ['pendiente', 'pending'],
  ['urgente', 'urgent'],
  ['alto', 'high'],
  ['medio', 'medium'],
  ['bajo', 'low'],
  ['moderado', 'moderate'],
  ['vencido', 'overdue'],
  ['actual', 'current'],
  ['listo', 'ready'],
  ['borrador', 'draft'],
]

let totalFixes = 0

for (const fp of files) {
  let code = fs.readFileSync(fp, 'utf8')
  let fixes = 0
  
  for (const [spanish, english] of KEY_VALUE_PAIRS) {
    // CASE 1: Config object keys were translated
    // e.g., estable: { label: ... } should be stable: { label: ... }
    const configKeyPattern = new RegExp(`(\\b)(${spanish})(:\\s*\\{\\s*label)`, 'g')
    if (configKeyPattern.test(code)) {
      code = code.replace(configKeyPattern, `$1${english}$3`)
      fixes++
    }
    
    // CASE 2: Config object keys in simpler form
    // e.g., estable: { bg: ...
    const configKeyPattern2 = new RegExp(`(\\b)(${spanish})(:\\s*\\{\\s*bg)`, 'g')
    if (configKeyPattern2.test(code)) {
      code = code.replace(configKeyPattern2, `$1${english}$3`)
      fixes++
    }

    // CASE 3: Config keys with color
    const configKeyPattern3 = new RegExp(`(\\b)(${spanish})(:\\s*\\{\\s*color)`, 'g')
    if (configKeyPattern3.test(code)) {
      code = code.replace(configKeyPattern3, `$1${english}$3`)
      fixes++
    }

    // CASE 4: Config keys with dot
    const configKeyPattern4 = new RegExp(`(\\b)(${spanish})(:\\s*\\{\\s*dot)`, 'g')
    if (configKeyPattern4.test(code)) {
      code = code.replace(configKeyPattern4, `$1${english}$3`)
      fixes++
    }

    // CASE 5: Config keys with text
    const configKeyPattern5 = new RegExp(`(\\b)(${spanish})(:\\s*\\{\\s*text)`, 'g')
    if (configKeyPattern5.test(code)) {
      code = code.replace(configKeyPattern5, `$1${english}$3`)
      fixes++
    }

    // CASE 6: Config keys with icon
    const configKeyPattern6 = new RegExp(`(\\b)(${spanish})(:\\s*\\{\\s*icon)`, 'g')
    if (configKeyPattern6.test(code)) {
      code = code.replace(configKeyPattern6, `$1${english}$3`)
      fixes++
    }

    // CASE 7: Data values that reference config keys should match  
    // e.g., risk: 'estable' should be risk: 'stable'
    // status: 'estable' should be status: 'stable'  
    // type: 'crítico' should be type: 'critical'
    // But ONLY when these are used as lookup keys, not display values
    
    // Match: property: 'spanish' where property is risk, status, type, priority, level
    const dataProps = ['risk', 'status', 'type', 'priority', 'level']
    for (const prop of dataProps) {
      const pat1 = `${prop}: '${spanish}'`
      const rep1 = `${prop}: '${english}'`
      while (code.includes(pat1)) {
        code = code.replace(pat1, rep1)
        fixes++
      }
      
      const pat2 = `${prop}: "${spanish}"`
      const rep2 = `${prop}: "${english}"`
      while (code.includes(pat2)) {
        code = code.replace(pat2, rep2)
        fixes++
      }
    }
    
    // Match: filter comparisons like a.type === 'spanish'
    const cmpPat1 = `=== '${spanish}'`
    const cmpRep1 = `=== '${english}'`
    while (code.includes(cmpPat1)) {
      code = code.replace(cmpPat1, cmpRep1)
      fixes++
    }
    
    const cmpPat2 = `=== "${spanish}"`
    const cmpRep2 = `=== "${english}"`
    while (code.includes(cmpPat2)) {
      code = code.replace(cmpPat2, cmpRep2)
      fixes++
    }

    // Match: value="spanish" in option elements
    const valPat = `value="${spanish}"`
    const valRep = `value="${english}"`
    while (code.includes(valPat)) {
      code = code.replace(valPat, valRep)
      fixes++
    }
  }

  if (fixes > 0) {
    fs.writeFileSync(fp, code)
    console.log(`${fp}: ${fixes} key/value fixes`)
    totalFixes += fixes
  }
}

console.log(`\nTotal: ${totalFixes} fixes applied`)
