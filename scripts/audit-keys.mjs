import fs from 'fs'

// Instead of mass regex, let's find all CONFIG-style objects and their lookups
// then verify the keys match the data values

const files = [
  ...fs.readdirSync('src/pages').filter(f => f.endsWith('.jsx')).map(f => 'src/pages/' + f),
  ...fs.readdirSync('src/components').filter(f => f.endsWith('.jsx')).map(f => 'src/components/' + f),
]

// For each file, find:
// 1. Objects that have pattern: WORD: { ... label/bg/color ... }
// 2. Data that references those with property: 'value' patterns
// Then check if the values match the keys

for (const fp of files) {
  const code = fs.readFileSync(fp, 'utf8')
  const lines = code.split('\n')
  
  // Find config objects: lines with pattern "  word: { label:" or "  word: { bg:"
  const configKeys = new Map() // object name → Set of keys
  let currentObj = null
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    // Detect config object start: const THING = {
    const objMatch = line.match(/const\s+([A-Z_]+)\s*=\s*\{/)
    if (objMatch) currentObj = objMatch[1]
    
    // Detect keys inside config objects
    if (currentObj) {
      const keyMatch = line.match(/^\s+(\w+):\s*\{/)
      if (keyMatch && !keyMatch[1].match(/^(id|name|title|desc|text|icon|gradient|assignee|specialist|resident|photo|conditions|phases|sections|initials|phase)$/)) {
        if (!configKeys.has(currentObj)) configKeys.set(currentObj, new Set())
        configKeys.get(currentObj).add(keyMatch[1])
      }
    }
    
    // Detect end of object (rough)
    if (line.match(/^const\s/) && currentObj && !line.includes(currentObj)) {
      currentObj = null
    }
  }
  
  if (configKeys.size > 0) {
    for (const [obj, keys] of configKeys) {
      const keyArr = [...keys]
      // Check if any key is Spanish
      const spanishKeys = keyArr.filter(k => /[áéíóúñ]/.test(k) || ['estable','monitoreo','crítico','activo','completado','pendiente','urgente','alto','medio','bajo','moderado'].includes(k))
      if (spanishKeys.length > 0) {
        console.log(`${fp} → ${obj}: Spanish keys found: [${spanishKeys.join(', ')}] — all keys: [${keyArr.join(', ')}]`)
      }
    }
  }
}
