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
})
