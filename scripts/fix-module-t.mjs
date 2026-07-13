import fs from 'fs'

function fixFile(filePath, constsToMove) {
  let code = fs.readFileSync(filePath, 'utf8')
  const extractedBlocks = []

  for (const constName of constsToMove) {
    const startPattern = `const ${constName} = `
    const startIdx = code.indexOf(startPattern)
    if (startIdx === -1) {
      console.log(`  WARNING: const ${constName} not found in ${filePath}`)
      continue
    }

    // Track brackets/braces to find end of declaration
    let depth = 0
    let inString = false
    let stringChar = ''
    let endIdx = startIdx
    let started = false

    for (let i = startIdx + startPattern.length; i < code.length; i++) {
      const ch = code[i]
      const prev = i > 0 ? code[i - 1] : ''

      if (inString) {
        if (ch === stringChar && prev !== '\\') inString = false
        continue
      }

      if (ch === "'" || ch === '"' || ch === '`') {
        inString = true
        stringChar = ch
        continue
      }

      if (ch === '{' || ch === '[' || ch === '(') { depth++; started = true }
      if (ch === '}' || ch === ']' || ch === ')') depth--

      if (started && depth === 0) {
        // Find the end of the line
        let j = i + 1
        while (j < code.length && code[j] !== '\n') j++
        endIdx = j + 1 // include the newline
        break
      }
    }

    const block = code.substring(startIdx, endIdx).trimEnd()
    extractedBlocks.push(block)

    // Remove from module level, including trailing blank lines
    let removeEnd = endIdx
    while (removeEnd < code.length && code[removeEnd] === '\n') removeEnd++
    code = code.substring(0, startIdx) + code.substring(removeEnd)
  }

  if (extractedBlocks.length === 0) {
    console.log(`  No blocks to move in ${filePath}`)
    return
  }

  // Find `const { t } = useLanguage()` inside the component
  const hookPattern = 'const { t } = useLanguage()'
  const hookIdx = code.indexOf(hookPattern)
  if (hookIdx === -1) {
    console.log(`  ERROR: useLanguage() hook not found in ${filePath}`)
    return
  }

  // Find end of that line
  let insertIdx = hookIdx + hookPattern.length
  while (insertIdx < code.length && code[insertIdx] !== '\n') insertIdx++
  insertIdx++ // past the newline

  // Indent each block by 2 spaces (component body indent)
  const indented = extractedBlocks.map(block => {
    return block.split('\n').map(line => line.length > 0 ? '  ' + line : line).join('\n')
  }).join('\n\n')

  code = code.substring(0, insertIdx) + '\n' + indented + '\n' + code.substring(insertIdx)

  fs.writeFileSync(filePath, code)
  console.log(`Fixed ${filePath}: moved ${extractedBlocks.length} const(s) [${constsToMove.join(', ')}]`)
}

// Apply all fixes
fixFile('src/pages/Alerts.jsx', ['ALERTS_DATA', 'TYPE_CONFIG'])
fixFile('src/pages/Programs.jsx', ['PROGRAMS'])
fixFile('src/pages/Reports.jsx', ['REPORTS', 'REPORT_SECTIONS'])
fixFile('src/pages/Insights.jsx', ['AI_INSIGHTS', 'PREDICTIONS'])
fixFile('src/pages/Operations.jsx', ['INITIAL_TASKS', 'COLUMN_CONFIG'])
fixFile('src/pages/MultiSpecialist.jsx', ['SPECIALISTS', 'AI_RECOMMENDATIONS', 'PRIORITY_CONFIG'])
fixFile('src/pages/Residents.jsx', ['RISK_CONFIG'])

console.log('\nDone! All module-level t() calls moved inside components.')
