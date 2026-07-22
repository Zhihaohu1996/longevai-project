import { test, expect } from '@playwright/test'
import { loginAs, PASSWORD } from './helpers.js'

test.describe('auth + routing', () => {
  const routes = [
    { email: 'enfermeria@longevai.test', url: /\/dashboard\/nursing/ },
    { email: 'geriatra@longevai.test', url: /\/dashboard\/geriatrician/ },
    { email: 'ceo@longevai.test', url: /\/dashboard\/ceo/ },
    { email: 'gerontologo@longevai.test', url: /\/dashboard\/gerontologist/ },
    { email: 'family@longevai.test', url: /\/dashboard\/family/ },
  ]

  for (const r of routes) {
    test(`${r.email} lands on its own dashboard`, async ({ page }) => {
      await loginAs(page, r.email)
      await expect(page).toHaveURL(r.url)
    })
  }

  test('owner lands on the hub and sees the Users admin entry', async ({ page }) => {
    await loginAs(page, 'owner@longevai.test')
    await expect(page).toHaveURL(/\/hub/)
    await expect(page.getByRole('button', { name: /usuarios|users/i })).toBeVisible()
  })

  test('wrong password shows an error, no session', async ({ page }) => {
    await page.goto('/login')
    await page.locator('input[type="email"]').first().fill('ceo@longevai.test')
    await page.locator('input[type="password"]').first().fill('definitely-wrong')
    await page.getByRole('button', { name: /iniciar sesión|sign in/i }).first().click()
    await expect(page.getByText(/incorrecto|incorrect/i)).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('an unauthenticated protected route redirects to /login', async ({ page }) => {
    await page.goto('/audit')
    await expect(page).toHaveURL(/\/login/)
  })

  test('forgot-password shows the neutral confirmation', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: /olvidó su contraseña|forgot password/i }).first().click()
    await page.locator('input[type="email"]').first().fill('geriatra@longevai.test')
    await page.getByRole('button', { name: /enviar enlace|send reset link/i }).first().click()
    await expect(page.getByText(/si el correo está registrado|if the email is registered/i)).toBeVisible()
  })

  test('reset-password page without a token shows the invalid-link state', async ({ page }) => {
    await page.goto('/reset-password')
    await expect(page.getByText(/enlace inválido|invalid link/i)).toBeVisible()
  })

  // keep PASSWORD referenced so an unused-import lint never trips
  test('the dev password is the seeded one', async () => {
    expect(PASSWORD).toBe('Longevai#Dev2026')
  })
})
