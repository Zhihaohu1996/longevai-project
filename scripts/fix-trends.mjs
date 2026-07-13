import { readFileSync, writeFileSync } from 'fs'

const file = 'src/pages/FamilyDoctorDashboard.jsx'
let content = readFileSync(file, 'utf8')
const before = content
content = content.replaceAll("trend: 'estable'", "trend: 'stable'")
writeFileSync(file, content)
const count = (before.match(/trend: 'estable'/g) || []).length
console.log(`Fixed ${count} occurrences in ${file}`)
