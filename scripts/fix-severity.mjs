import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join } from 'path'

const srcDir = 'src'
const exts = ['.jsx']

function walk(dir) {
    const files = []
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) files.push(...walk(full))
        else if (exts.some(e => entry.name.endsWith(e))) files.push(full)
    }
    return files
}

// These replacements ONLY target data property values that feed into config lookups.
// They do NOT touch t({es: '...', en: '...'}) wrappers or display labels.
const replacements = [
    // severity values used in DashboardShell severityColors / SEVERITY_CONFIG / SEVERITY_STYLE
    [/severity: 'crítico'/g, "severity: 'critical'"],
    [/severity: 'moderado'/g, "severity: 'moderate'"],
    [/severity: 'alto'/g, "severity: 'high'"],
    
    // NursingDashboard briefing severity
    [/severity: 'critico'/g, "severity: 'critical'"],
]

let totalFixes = 0

for (const file of walk(srcDir)) {
    let content = readFileSync(file, 'utf8')
    let fileCount = 0
    
    for (const [pattern, replacement] of replacements) {
        const matches = content.match(pattern)
        if (matches) {
            fileCount += matches.length
            content = content.replace(pattern, replacement)
        }
    }
    
    if (fileCount > 0) {
        writeFileSync(file, content)
        console.log(`  ${file}: ${fileCount} fixes`)
        totalFixes += fileCount
    }
}

console.log(`\nTotal: ${totalFixes} severity fixes applied`)
