/**
 * Server-side resident-report PDF (roadmap Fase 4: "render a PDF real").
 *
 * Same content as the printable web report — identity, AI clinical summary,
 * active alerts, latest vitals, meal adherence, medications, team notes —
 * rendered with pdfkit into a real, downloadable/attachable document (the
 * artifact the family-email flow will attach once SMTP lands).
 *
 * Localized at render time (es|en). Helvetica (WinAnsi) covers Spanish
 * accents; we avoid glyphs outside it (no emoji/arrows).
 */
import PDFDocument from 'pdfkit'

type Lang = 'es' | 'en'
const L = (lang: Lang, es: string, en: string) => (lang === 'es' ? es : en)

const COLORS = {
  brand: '#6E2CA5',
  dark: '#1e293b',
  muted: '#64748b',
  faint: '#94a3b8',
  rule: '#e2e8f0',
  red: '#b91c1c',
  amber: '#b45309',
  sky: '#0369a1',
  green: '#047857',
}

const VITAL_LABEL: Record<string, { es: string; en: string }> = {
  BP_SYSTOLIC: { es: 'PA sistólica', en: 'BP systolic' },
  BP_DIASTOLIC: { es: 'PA diastólica', en: 'BP diastolic' },
  GLUCOSE: { es: 'Glucosa', en: 'Glucose' },
  SPO2: { es: 'SpO2', en: 'SpO2' },
  TEMPERATURE: { es: 'Temperatura', en: 'Temperature' },
  HEART_RATE: { es: 'Frecuencia cardíaca', en: 'Heart rate' },
  WEIGHT: { es: 'Peso', en: 'Weight' },
}

const SEV_LABEL: Record<string, { es: string; en: string; color: string }> = {
  CRITICAL: { es: 'CRÍTICA', en: 'CRITICAL', color: COLORS.red },
  WARNING: { es: 'ADVERTENCIA', en: 'WARNING', color: COLORS.amber },
  INFO: { es: 'INFO', en: 'INFO', color: COLORS.sky },
}

const NOTE_AREA: Record<string, { es: string; en: string }> = {
  CLINICAL: { es: 'Clínico', en: 'Clinical' },
  PSYCH: { es: 'Psicología', en: 'Psychology' },
  PHYSIO: { es: 'Fisioterapia', en: 'Physiotherapy' },
  NUTRITION: { es: 'Nutrición', en: 'Nutrition' },
  NURSING: { es: 'Enfermería', en: 'Nursing' },
  COORDINATION: { es: 'Coordinación', en: 'Coordination' },
  GENERAL: { es: 'General', en: 'General' },
}

const RISK_LABEL: Record<string, { es: string; en: string }> = {
  GREEN: { es: 'Verde (estable)', en: 'Green (stable)' },
  YELLOW: { es: 'Amarillo (atención)', en: 'Yellow (attention)' },
  RED: { es: 'Rojo (crítico)', en: 'Red (critical)' },
}

export interface ReportPdfInput {
  lang: Lang
  generatedAt: Date
  resident: {
    firstName: string
    lastName: string
    room: string | null
    age: number
    riskLevel: string
    admittedAt: Date
    isSynthetic: boolean
  }
  narrative: string | null
  alerts: Array<{ severity: string; title: string; detail: string }>
  vitals: Array<{ type: string; value: number; unit: string; measuredAt: Date }>
  meals: { averagePct: number | null; count: number }
  medications: Array<{ name: string; doseMg: number; frequencyPerDay: number; route: string | null }>
  notes: Array<{ area: string; authorName: string | null; createdAt: Date; body: string }>
}

export function renderReportPdf(input: ReportPdfInput): PDFKit.PDFDocument {
  const { lang } = input
  const fmtDate = (d: Date) =>
    d.toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })

  const doc = new PDFDocument({ size: 'LETTER', margins: { top: 54, bottom: 54, left: 54, right: 54 } })

  const section = (title: string) => {
    doc.moveDown(1.1)
    doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.muted).text(title.toUpperCase(), { characterSpacing: 0.8 })
    const y = doc.y + 2
    doc.moveTo(54, y).lineTo(558, y).strokeColor(COLORS.rule).lineWidth(0.7).stroke()
    doc.moveDown(0.5)
  }

  // ---- Letterhead (absolute-positioned: a `continued` run with mixed font
  // sizes advances by the SMALLER line height and overlaps the next line) ----
  doc.font('Helvetica-Bold').fontSize(20).fillColor(COLORS.brand).text('LongevAi', 54, 48, { lineBreak: false })
  doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted)
    .text(`Amatista Life · ${L(lang, 'Plataforma de Cuidado', 'Care Platform')}`, 160, 57, { lineBreak: false })
  doc.font('Helvetica').fontSize(9).fillColor(COLORS.faint)
    .text(`${L(lang, 'Reporte del Residente', 'Resident Report')} · ${fmtDate(input.generatedAt)}`, 54, 74, { lineBreak: false })
  doc.moveTo(54, 90).lineTo(558, 90).strokeColor(COLORS.brand).lineWidth(1.2).stroke()
  doc.x = 54
  doc.y = 102

  // ---- Identity ------------------------------------------------------------
  const r = input.resident
  doc.font('Helvetica-Bold').fontSize(16).fillColor(COLORS.dark).text(`${r.firstName} ${r.lastName}`)
  doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(
    `${L(lang, 'Habitación', 'Room')} ${r.room ?? '—'} · ${r.age} ${L(lang, 'años', 'years')} · ` +
      `${L(lang, 'Ingreso', 'Admitted')} ${fmtDate(r.admittedAt)} · ` +
      `${L(lang, 'Riesgo', 'Risk')}: ${L(lang, RISK_LABEL[r.riskLevel]?.es ?? r.riskLevel, RISK_LABEL[r.riskLevel]?.en ?? r.riskLevel)}`,
  )

  // ---- AI clinical summary -------------------------------------------------
  if (input.narrative) {
    section(L(lang, 'Resumen clínico (IA)', 'Clinical summary (AI)'))
    // Strip the markdown the copilot emits and map non-WinAnsi glyphs (the
    // subscript in "O₂" is outside Helvetica's charset); render the
    // _disclaimer_ paragraph small.
    const paras = input.narrative.replace(/\*\*/g, '').replace(/₂/g, '2').split('\n\n')
    for (const p of paras) {
      const isNote = p.startsWith('_') && p.endsWith('_')
      if (isNote) {
        doc.font('Helvetica-Oblique').fontSize(8).fillColor(COLORS.faint).text(p.slice(1, -1))
      } else {
        doc.font('Helvetica').fontSize(10).fillColor(COLORS.dark).text(p, { lineGap: 2 })
        doc.moveDown(0.4)
      }
    }
  }

  // ---- Active alerts -------------------------------------------------------
  section(L(lang, 'Alertas activas', 'Active alerts'))
  if (input.alerts.length === 0) {
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(L(lang, 'Sin alertas activas.', 'No active alerts.'))
  } else {
    for (const a of input.alerts) {
      const sev = SEV_LABEL[a.severity] ?? SEV_LABEL.INFO!
      doc.font('Helvetica-Bold').fontSize(9).fillColor(sev.color).text(`[${L(lang, sev.es, sev.en)}] `, { continued: true })
      doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.dark).text(a.title)
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted).text(a.detail, { lineGap: 1 })
      doc.moveDown(0.4)
    }
  }

  // ---- Vitals --------------------------------------------------------------
  section(L(lang, 'Últimos signos vitales', 'Latest vital signs'))
  for (const v of input.vitals) {
    const label = VITAL_LABEL[v.type] ? L(lang, VITAL_LABEL[v.type]!.es, VITAL_LABEL[v.type]!.en) : v.type
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.dark)
      .text(`${label}: `, { continued: true })
      .font('Helvetica-Bold').text(`${v.value} ${v.unit}`, { continued: true })
      .font('Helvetica').fontSize(8).fillColor(COLORS.faint).text(`   (${fmtDate(v.measuredAt)})`)
  }
  if (input.vitals.length === 0) {
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(L(lang, 'Sin registros.', 'No records.'))
  }

  // ---- Meals ---------------------------------------------------------------
  section(L(lang, 'Adherencia a comidas', 'Meal adherence'))
  if (input.meals.averagePct == null) {
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(L(lang, 'Sin registros.', 'No records.'))
  } else {
    const color = input.meals.averagePct < 70 ? COLORS.amber : COLORS.green
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.dark)
      .text(`${L(lang, 'Promedio reciente', 'Recent average')}: `, { continued: true })
      .font('Helvetica-Bold').fillColor(color).text(`${input.meals.averagePct}%`, { continued: true })
      .font('Helvetica').fillColor(COLORS.faint).fontSize(9).text(`   (${input.meals.count} ${L(lang, 'registros', 'records')})`)
  }

  // ---- Medications ---------------------------------------------------------
  section(L(lang, 'Medicamentos activos', 'Active medications'))
  if (input.medications.length === 0) {
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(L(lang, 'Sin medicamentos activos.', 'No active medications.'))
  } else {
    for (const m of input.medications) {
      // Seeded names often carry the dose already ("Metformina 850 mg") —
      // only append it when absent, to avoid "850 mg 850 mg".
      const dose = m.name.includes(String(m.doseMg)) ? '' : `${m.doseMg} mg · `
      doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.dark).text(m.name, { continued: true })
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted)
        .text(`   ${dose}${m.frequencyPerDay}x/${L(lang, 'día', 'day')}${m.route ? ` · ${m.route}` : ''}`)
    }
  }

  // ---- Team notes ----------------------------------------------------------
  if (input.notes.length > 0) {
    section(L(lang, 'Notas del equipo', 'Team notes'))
    for (const n of input.notes) {
      const area = NOTE_AREA[n.area] ? L(lang, NOTE_AREA[n.area]!.es, NOTE_AREA[n.area]!.en) : n.area
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORS.brand).text(`[${area}] `, { continued: true })
      doc.font('Helvetica').fontSize(8.5).fillColor(COLORS.faint)
        .text(`${n.authorName ?? L(lang, 'Sistema', 'System')} · ${fmtDate(n.createdAt)}`)
      doc.font('Helvetica').fontSize(9.5).fillColor(COLORS.dark).text(n.body, { lineGap: 1 })
      doc.moveDown(0.35)
    }
  }

  // ---- Footer --------------------------------------------------------------
  doc.moveDown(1.2)
  doc.moveTo(54, doc.y).lineTo(558, doc.y).strokeColor(COLORS.rule).lineWidth(0.7).stroke()
  doc.moveDown(0.3)
  doc.font('Helvetica').fontSize(8).fillColor(COLORS.faint).text(
    `LongevAi · Amatista Life` +
      (r.isSynthetic ? ` · ${L(lang, 'DATOS SINTÉTICOS (piloto)', 'SYNTHETIC DATA (pilot)')}` : '') +
      ` · ${L(lang, 'Documento clínico de uso interno', 'Clinical document for internal use')}`,
  )

  return doc
}
