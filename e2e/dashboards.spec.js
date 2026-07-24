import { test, expect } from '@playwright/test'
import { loginAs } from './helpers.js'

// Each real-data dashboard must render its key live content (not a blank shell).
test.describe('real-data dashboards render', () => {
  test('Nursing: shift briefing + live incidents', async ({ page }) => {
    await loginAs(page, 'enfermeria@longevai.test')
    await expect(page.getByText(/Briefing|Turno|Shift/i).first()).toBeVisible()
    await page.getByRole('button', { name: /incidentes|incidents/i }).first().click()
    await expect(page.getByText(/Miguel Santos|Elena Morales/).first()).toBeVisible()
  })

  test('Geriatrician: cycle overview', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    await expect(page.getByText(/Resumen del Ciclo|Cycle Overview|Clínico|Clinical/i).first()).toBeVisible()
  })

  test('CEO: executive dashboard with live overview', async ({ page }) => {
    await loginAs(page, 'ceo@longevai.test')
    await expect(page.getByText(/Ejecutivo|Executive|Ocupación|Occupancy/i).first()).toBeVisible()
  })

  test('Gerontologist: resident overview', async ({ page }) => {
    await loginAs(page, 'gerontologo@longevai.test')
    await expect(page.getByText(/Residentes|Resident/i).first()).toBeVisible()
  })

  test('Family: wellbeing of the linked resident only', async ({ page }) => {
    await loginAs(page, 'family@longevai.test')
    await expect(page.getByText(/Bienestar|Wellbeing/i).first()).toBeVisible()
  })

  test('Physiotherapist: real Barthel + TUG trajectories', async ({ page }) => {
    await loginAs(page, 'fisio@longevai.test')
    await expect(page.getByText('Índice de Barthel — datos reales')).toBeVisible()
    await expect(page.getByText(/TUG \(levántate y anda\)/)).toBeVisible()
    await expect(page.getByText(/Riesgo de caída/)).toBeVisible()
  })

  test('Family doctor: real vitals trends + hypoglycemia cutoff', async ({ page }) => {
    await loginAs(page, 'medico@longevai.test')
    await expect(page.getByText('Signos vitales — datos reales')).toBeVisible()
    await expect(page.getByText(/Presión arterial \(30 días\)/)).toBeVisible()
    await expect(page.getByText(/Hipoglucemia/)).toBeVisible()
  })

  test('Patient 360: unified real record, highest-risk resident first', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    await page.goto('/dashboard/patient-360')
    const panel = page.locator('div.glass-card').filter({ hasText: 'Expediente unificado — datos reales' }).last()
    await expect(panel).toBeVisible()
    // Identity strip (not the hidden <option> entries): riskLevel desc → Miguel (RED) first.
    await expect(panel.locator('p.text-lg').first()).toHaveText('Miguel Santos')
    await expect(panel.getByText('Consentimientos:')).toBeVisible()
  })

  test('Nutritionist: cross-validated menu matrix (7 green, 1 amber, 1 red)', async ({ page }) => {
    await loginAs(page, 'nutriologo@longevai.test')
    await page.goto('/dashboard/nutritionist')
    await page.getByRole('button', { name: /Matriz de menú|Menu Matrix/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Matriz de menú de hoy — datos reales' }).last()
    await expect(panel).toBeVisible()
    await expect(panel.getByText('1 en conflicto')).toBeVisible()
    await expect(panel.getByText(/control glucémico/i).first()).toBeVisible()
  })

  test('Finance: real P&L, margin & budget variance from the ledger', async ({ page }) => {
    await loginAs(page, 'finanzas@longevai.test')
    await page.goto('/dashboard/finance')
    const panel = page.locator('div.glass-card').filter({ hasText: 'Control financiero — datos reales' }).last()
    await expect(panel).toBeVisible()
    await expect(panel.getByText(/\$202,000/).first()).toBeVisible()
    await expect(panel.getByText('13.4%').first()).toBeVisible()
    await expect(panel.getByText(/\+4\.5%/).first()).toBeVisible() // Nutrition WATCH
  })

  test('Finance: write surface — budget management + month close (finance:write)', async ({ page }) => {
    await loginAs(page, 'finanzas@longevai.test')
    await page.goto('/dashboard/finance')
    await page.getByRole('button', { name: /Presupuesto vs Real|Budget vs Actual/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Gestión financiera — datos reales' }).last()
    await expect(panel).toBeVisible()
    await expect(panel.getByText(/Guardar presupuesto|Save budget/).first()).toBeVisible()
  })

  test('Patient Portal: resident sees their own real wellbeing + 16-week cycle', async ({ page }) => {
    await loginAs(page, 'residente@longevai.test')
    await page.goto('/dashboard/patient-portal')
    await expect(page.getByText(/Hola, Elena|Hello, Elena/).first()).toBeVisible()
    await page.getByRole('button', { name: /Mi Bienestar|My Wellbeing|Wellbeing/i }).first().click()
    await expect(page.getByText('Tu bienestar de hoy')).toBeVisible()
    await expect(page.getByText('Ciclo de 16 semanas — datos reales')).toBeVisible()
    // Match the week HEADER ("Semana 12/16"), not the week-12 milestone label
    // "…(Semana 12)" — Elena sits on a milestone week, so a bare /Semana 12/
    // would strict-mode-collide with two elements.
    await expect(page.getByText(/Semana 12\/16/)).toBeVisible()
  })

  test('Gerontologist: today\'s real agenda (Module 6 sessions)', async ({ page }) => {
    await loginAs(page, 'gerontologo@longevai.test')
    await page.getByText('Agenda de hoy', { exact: true }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Agenda de hoy — datos reales' }).last()
    await expect(panel).toBeVisible()
    // A seeded session scheduled for TODAY (Rosa's reading group / Miguel's medical review).
    await expect(panel.getByText(/Grupo de lectura|Revisión médica semanal/).first()).toBeVisible()
  })

  test('Family: real message thread with the care team (48h SLA)', async ({ page }) => {
    await loginAs(page, 'family@longevai.test')
    await page.getByRole('button', { name: /Mensaje al Equipo|Message Team/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Mensajes con el equipo — datos reales' }).last()
    await expect(panel).toBeVisible()
    // The seeded care-team reply is in the real thread.
    await expect(panel.getByText(/Elena ha descansado bien/).first()).toBeVisible()
  })

  test('Family: real visit scheduler (request + team confirmation)', async ({ page }) => {
    await loginAs(page, 'family@longevai.test')
    await page.getByRole('button', { name: /Agendar Visita|Visit Scheduler/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Agendar una visita — datos reales' }).last()
    await expect(panel).toBeVisible()
    // The seeded confirmed visit's team note is shown.
    await expect(panel.getByText(/Los esperamos/).first()).toBeVisible()
  })

  test('Family: real moments gallery (team-curated, synthetic)', async ({ page }) => {
    await loginAs(page, 'family@longevai.test')
    await page.getByRole('button', { name: /Galería de Momentos|Moments Gallery/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Galería de momentos — datos reales' }).last()
    await expect(panel).toBeVisible()
    // A seeded curated moment caption is on the wall.
    await expect(panel.getByText(/sesión de música|club de jardinería/).first()).toBeVisible()
  })

  test('Chef: real-time inventory traffic light with MRP weekly need', async ({ page }) => {
    await loginAs(page, 'chef@longevai.test')
    await page.goto('/dashboard/chef')
    await page.getByRole('button', { name: /^Inventario$|^Inventory$/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Inventario en tiempo real — datos reales' }).last()
    await expect(panel).toBeVisible()
    await expect(panel.getByText(/insumo\(s\) bajo mínimo/)).toBeVisible()
    await expect(panel.getByText(/Crítico — sustituir/).first()).toBeVisible()
  })

  test('Nutritionist: MRP shopping list with the 15% waste buffer', async ({ page }) => {
    await loginAs(page, 'nutriologo@longevai.test')
    await page.goto('/dashboard/nutritionist')
    await page.getByRole('button', { name: /Lista de Compras|Shopping List/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Lista de compras MRP — datos reales' }).last()
    await expect(panel).toBeVisible()
    await expect(panel.getByText(/merma 15%/)).toBeVisible()
    await expect(panel.getByText(/Insumos a comprar/)).toBeVisible()
  })

  test('Chef: service list with the zero-tolerance conflict banner', async ({ page }) => {
    await loginAs(page, 'chef@longevai.test')
    await page.goto('/dashboard/chef')
    // The panel lives in the 'service' section — navigate there first.
    await page.getByRole('button', { name: /Servicio del Día|Today'?s Service/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Servicio de hoy — datos reales' }).last()
    await expect(panel).toBeVisible()
    await expect(panel.getByText(/NO SERVIR/)).toBeVisible()
    await expect(panel.getByText(/Miguel Santos.*Flan casero/).first()).toBeVisible()
  })

  test('Geriatrician: 4-quadrant evolution derived from real series', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    await page.goto('/dashboard/geriatrician')
    await page.getByRole('button', { name: /Gráficas de Evolución|Evolution Charts/i }).first().click()
    const panel = page.locator('div.glass-card').filter({ hasText: 'Evolución de 4 cuadrantes — datos reales' }).last()
    await expect(panel).toBeVisible()
    // Delta chips + both charts' legends (baseline/current/target radar, 4-dim lines).
    await expect(panel.getByText(/pts vs base/).first()).toBeVisible()
    await expect(panel.getByText('Línea base').first()).toBeVisible()
    await expect(panel.getByText('Nutricional').first()).toBeVisible()
  })

  test('Geriatrician: real 16-week cycle, phase & milestones', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    await page.goto('/dashboard/geriatrician')
    const panel = page.locator('div.glass-card').filter({ hasText: 'Ciclo de 16 semanas — datos reales' }).last()
    await expect(panel).toBeVisible()
    // Default resident = highest risk (Miguel, week 15) → near closure.
    await expect(panel.getByText(/Semana 15/)).toBeVisible()
    await expect(panel.getByText('Hitos del ciclo')).toBeVisible()
    // Switch to Rosa (week 8) → sits on the mid-cycle milestone.
    const sel = panel.locator('select').first()
    const rosaValue = await sel.locator('option', { hasText: 'Rosa' }).first().getAttribute('value')
    await sel.selectOption(rosaValue)
    await expect(panel.getByText(/Monitoreo semanal/)).toBeVisible()
  })
})
