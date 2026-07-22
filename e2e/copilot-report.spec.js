import { test, expect } from '@playwright/test'
import { loginAs, residentIdByName } from './helpers.js'

test.describe('AI copilot', () => {
  test('CEO copilot answers grounded in live data', async ({ page }) => {
    await loginAs(page, 'ceo@longevai.test')
    await page.getByRole('button', { name: /copiloto ia|ai copilot/i }).first().click()
    const input = page.getByPlaceholder(/copiloto|copilot/i).first()
    await input.fill('¿Qué residentes están en riesgo hoy?')
    await input.press('Enter')
    // The deterministic explainer names the real flagged resident.
    await expect(page.getByText(/Miguel Santos/).first()).toBeVisible()
    await expect(page.getByText(/CRÍTICO|CRITICAL/).first()).toBeVisible()
  })
})

test.describe('resident report', () => {
  test('renders the AI clinical summary + real medications', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    const miguel = await residentIdByName(page, 'Miguel')
    await page.goto(`/report/${miguel}`)
    await expect(page.getByRole('heading', { name: /resumen clínico|clinical summary/i }).first()).toBeVisible()
    await expect(page.getByText(/riesgo alto|high risk|adherencia media|meal adherence/i).first()).toBeVisible()
    await expect(page.getByText(/Metformina/i).first()).toBeVisible()
  })

  test('a prescriber can prescribe then discontinue (self-cleaning)', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    const miguel = await residentIdByName(page, 'Miguel')
    await page.goto(`/report/${miguel}`)
    await page.getByRole('button', { name: /prescribir medicamento|prescribe medication/i }).first().click()
    await page.locator('input[placeholder="METFORMIN"]').fill('E2ETESTMED')
    await page.locator('input[placeholder="Metformina 850 mg"]').fill('E2E Test Med 10mg')
    await page.locator('input[type="number"]').first().fill('10')
    await page.getByRole('button', { name: /^prescribir$|^prescribe$/i }).first().click()

    const row = page.getByText('E2E Test Med 10mg')
    await expect(row).toBeVisible()

    // Discontinue it (the X button on that row) — leaves the demo as it was.
    await row.locator('xpath=ancestor::li').getByRole('button').last().click()
    await expect(page.getByText('E2E Test Med 10mg')).toHaveCount(0)
  })

  test('seeded team notes render with their discipline tag', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    const miguel = await residentIdByName(page, 'Miguel')
    await page.goto(`/report/${miguel}`)
    await expect(page.getByRole('heading', { name: /notas del equipo|team notes/i }).first()).toBeVisible()
    await expect(page.getByText(/Vigilar glucemia|Rechazó parte del desayuno/).first()).toBeVisible()
  })
})
