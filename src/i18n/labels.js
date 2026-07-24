// Shared bilingual labels for server enums — one source of truth so the alert
// bell, the resident panels and the role dashboards can never drift (they had:
// "Clínico" vs "Clínica", "Física" vs "Físico"). Resolve with useLanguage().t().

// AlertArea (also used for a note's discipline area).
export const AREA_LABEL = {
  CLINICAL: { es: 'Clínico', en: 'Clinical' },
  MEDICATION: { es: 'Medicación', en: 'Medication' },
  NUTRITION: { es: 'Nutrición', en: 'Nutrition' },
  PSYCH: { es: 'Psicología', en: 'Psychology' },
  PHYSIO: { es: 'Fisioterapia', en: 'Physiotherapy' },
  OPERATIONS: { es: 'Operaciones', en: 'Operations' },
  NURSING: { es: 'Enfermería', en: 'Nursing' },
  COORDINATION: { es: 'Coordinación', en: 'Coordination' },
  GENERAL: { es: 'General', en: 'General' },
}

// AlertSeverity. Leadership pins the traffic-light wording green(info)/
// yellow(watch)/red(critical) — the middle tier is "Watch/Vigilar", not "Warning".
export const SEVERITY_LABEL = {
  CRITICAL: { es: 'Crítica', en: 'Critical' },
  WARNING: { es: 'Vigilar', en: 'Watch' },
  INFO: { es: 'Informativa', en: 'Info' },
}

// WHOQOL-BREF quality-of-life domains (Assessment.detail keys).
export const WHOQOL_DOMAIN_LABEL = {
  physical: { es: 'Físico', en: 'Physical' },
  psychological: { es: 'Psicológico', en: 'Psychological' },
  social: { es: 'Social', en: 'Social' },
  environment: { es: 'Entorno', en: 'Environment' },
}
