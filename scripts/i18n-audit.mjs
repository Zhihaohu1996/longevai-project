#!/usr/bin/env node
/**
 * i18n audit — measures how far from "fully bilingual EN/ES" we actually are.
 *
 * The UI calls `t({ es: '...', en: '...' })`. The prototype is only half
 * translated: many pairs have the Spanish string copied into `en`, and some are
 * missing a side entirely. Those render as Spanish to an English user, silently.
 * This finds every one of them.
 *
 * Usage:
 *   node scripts/i18n-audit.mjs            # human report
 *   node scripts/i18n-audit.mjs --json     # machine-readable
 *   node scripts/i18n-audit.mjs --strict   # exit 1 if any issue (CI gate)
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOTS = ['src']
const JSON_OUT = process.argv.includes('--json')
const STRICT = process.argv.includes('--strict')

/**
 * Values that are legitimately identical in both languages: proper nouns,
 * units, symbols. Extend deliberately — every entry here is a translation we
 * are consciously choosing not to make.
 */
const ALLOWLIST = new Set([
  // Brand / proper nouns
  'LongevAi', 'LongevAI', 'Amatista Life', 'Modelo Plenitud', 'Power BI', 'WhatsApp',
  // Clinical scales & units
  'Barthel', 'GDS', 'WHOQOL', 'TUG', 'SPPB', 'MNA', 'IMC', 'BMI', 'SpO2',
  'mmHg', 'mg/dL', 'bpm', 'Metformina', 'Metformin',
  // Acronyms / formats
  'MXN', 'PDF', 'CSV', 'ROI', 'KPI', 'AI', 'IA', 'Email',
  // Month abbreviations — identical in ES and EN
  'Ene', 'Feb', 'Mar', 'Abr', 'Jun', 'Jul', 'Sep', 'Oct', 'Nov', 'Dic',
  // Words that are genuinely the same in Spanish and English
  'Total', 'Social', 'Normal', 'Ref', 'Email', 'Menu', 'Control', 'General',
  'Personal', 'Individual', 'Regular', 'Estable', 'Global',
])

/** Purely numeric/symbolic strings need no translation. */
const NON_LINGUISTIC = /^[\s\d%.,:/()+—–-]*$/

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
      walk(full, out)
    } else if (/\.(jsx?|tsx?)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

/** Return the source of the balanced `{...}` starting at `start`, quote-aware. */
function matchBraces(code, start) {
  let depth = 0
  let inStr = null
  for (let i = start; i < code.length; i++) {
    const ch = code[i]
    if (inStr) {
      if (ch === '\\') { i++; continue }
      if (ch === inStr) inStr = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') { inStr = ch; continue }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return code.slice(start, i + 1)
    }
  }
  return null
}

/** Pull a top-level string value for `key` out of an object literal source. */
function readKey(objSrc, key) {
  const re = new RegExp(`(?:^|[{,\\s])${key}\\s*:\\s*(['"\`])((?:\\\\.|(?!\\1)[\\s\\S])*)\\1`)
  const m = re.exec(objSrc)
  return m ? m[2] : null
}

function lineAt(code, index) {
  return code.slice(0, index).split('\n').length
}

const findings = []
const files = ROOTS.flatMap((r) => (fs.existsSync(r) ? walk(r) : []))
let totalPairs = 0

for (const file of files) {
  const code = fs.readFileSync(file, 'utf8')
  const re = /\bt\(\s*\{/g
  let m
  while ((m = re.exec(code))) {
    const braceStart = m.index + m[0].length - 1
    const objSrc = matchBraces(code, braceStart)
    if (!objSrc) continue

    const es = readKey(objSrc, 'es')
    const en = readKey(objSrc, 'en')
    if (es === null && en === null) continue // not a translation object

    totalPairs++
    const line = lineAt(code, braceStart)
    const loc = `${file.replace(/\\/g, '/')}:${line}`

    if (es === null) {
      findings.push({ type: 'MISSING_ES', loc, es, en })
    } else if (en === null) {
      findings.push({ type: 'MISSING_EN', loc, es, en })
    } else if (es.trim() === '' || en.trim() === '') {
      // One side may be empty BY DESIGN when the two languages put a qualifier
      // on opposite sides of a value: t({es:'Severidad ',en:''}) + value +
      // t({es:'',en:' severity'}) renders "Severidad alta" / "high severity".
      // Such affixes are concatenated, so they carry a leading/trailing space.
      // Only flag an empty side when the other side is NOT such an affix.
      const other = es.trim() === '' ? en : es
      const isIntentionalAffix = other.trim().length > 0 && /^\s|\s$/.test(other)
      if (!isIntentionalAffix) findings.push({ type: 'EMPTY', loc, es, en })
    } else if (es === en) {
      const value = es.trim()
      if (ALLOWLIST.has(value) || NON_LINGUISTIC.test(value) || value.length <= 2) continue
      findings.push({ type: 'UNTRANSLATED', loc, es, en })
    }
  }
}

if (JSON_OUT) {
  console.log(JSON.stringify({ totalPairs, issues: findings.length, findings }, null, 2))
} else {
  const byType = findings.reduce((acc, f) => ((acc[f.type] = (acc[f.type] ?? 0) + 1), acc), {})
  const byFile = findings.reduce((acc, f) => {
    const file = f.loc.split(':')[0]
    ;(acc[file] ??= []).push(f)
    return acc
  }, {})

  console.log('\n  i18n audit — ES/EN coverage\n' + '='.repeat(60))
  console.log(`  Files scanned      : ${files.length}`)
  console.log(`  t({es,en}) pairs   : ${totalPairs}`)
  console.log(`  Issues             : ${findings.length}`)
  for (const [type, n] of Object.entries(byType).sort((a, b) => b[1] - a[1])) {
    console.log(`    ${type.padEnd(14)} : ${n}`)
  }

  const coverage = totalPairs ? (((totalPairs - findings.length) / totalPairs) * 100).toFixed(1) : '100.0'
  console.log(`  Coverage           : ${coverage}%`)
  console.log('='.repeat(60))

  const worst = Object.entries(byFile).sort((a, b) => b[1].length - a[1].length)
  console.log('\n  Worst offenders:\n')
  for (const [file, list] of worst.slice(0, 15)) {
    console.log(`  ${String(list.length).padStart(4)}  ${file}`)
  }

  console.log('\n  Sample (first 12):\n')
  for (const f of findings.slice(0, 12)) {
    const shown = (f.es ?? f.en ?? '').slice(0, 58)
    console.log(`  [${f.type}] ${f.loc}`)
    console.log(`      "${shown}"`)
  }
  console.log('')
}

if (STRICT && findings.length > 0) process.exit(1)
