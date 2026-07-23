import { useLanguage } from '../i18n/LanguageContext'
import { useAlerts } from './alerts'

const AREA_LABEL = {
  CLINICAL: { es: 'Clínico', en: 'Clinical' },
  MEDICATION: { es: 'Medicación', en: 'Medication' },
  NUTRITION: { es: 'Nutrición', en: 'Nutrition' },
  PSYCH: { es: 'Psicología', en: 'Psychology' },
  PHYSIO: { es: 'Fisioterapia', en: 'Physiotherapy' },
  OPERATIONS: { es: 'Operaciones', en: 'Operations' },
}

/** Live coordination alerts mapped to the DashboardShell notification shape, so
 *  the bell shows the SAME real conflicts as the panels — a critical alert a
 *  nurse triggers notifies the doctor here, no refresh needed (alerts poll). */
export function useAlertNotifications(enabled = true) {
  const { t, lang } = useLanguage()
  // enabled=false (mock-mode dashboards) must not poll the API at all.
  const { alerts } = useAlerts({ enabled })
  const loc = lang === 'es' ? 'es-MX' : 'en-US'

  return alerts.map((a) => ({
    id: a.id,
    severity: String(a.severity ?? 'INFO').toLowerCase(), // critical | warning | info
    message: `${a.residentName}: ${t(a.title)}`,
    area: t(AREA_LABEL[a.area] ?? { es: a.area, en: a.area }),
    time: new Date(a.createdAt).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }),
  }))
}
