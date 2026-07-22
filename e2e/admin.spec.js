import { test, expect } from '@playwright/test'
import { loginAs } from './helpers.js'

test.describe('admin / provisioning (OWNER-only)', () => {
  test('OWNER can open user management and see accounts + consent status', async ({ page }) => {
    await loginAs(page, 'owner@longevai.test')
    await page.getByRole('button', { name: /usuarios|users/i }).first().click()
    await expect(page).toHaveURL(/\/admin\/users/)
    // The seeded staff appear in the accounts table.
    await expect(page.getByText('owner@longevai.test')).toBeVisible()
    await expect(page.getByText('ceo@longevai.test')).toBeVisible()

    // Consent card: pick a resident → all three LFPDPPP consents show granted.
    const consentCard = page.locator('div').filter({ hasText: /Consentimientos \(LFPDPPP\)|Consents \(LFPDPPP\)/ }).last()
    await consentCard.locator('select').first().selectOption({ index: 1 })
    await expect(page.getByText(/Transferencia internacional|Intl\. transfer/).first()).toBeVisible()
    await expect(page.getByText(/Otorgado|Granted/).first()).toBeVisible()
  })

  test('a non-owner (nurse) does NOT see the admin entry', async ({ page }) => {
    await loginAs(page, 'enfermeria@longevai.test')
    // Nurses go to their dashboard, not the hub; the Users button never renders.
    await expect(page.getByRole('button', { name: /^usuarios$|^users$/i })).toHaveCount(0)
  })

  test('a non-owner hitting /admin/users directly is refused', async ({ page }) => {
    await loginAs(page, 'geriatra@longevai.test')
    await page.goto('/admin/users')
    await expect(page.getByText(/solo el propietario|only the owner/i)).toBeVisible()
  })
})
