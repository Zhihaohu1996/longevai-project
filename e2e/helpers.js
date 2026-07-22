export const PASSWORD = 'Longevai#Dev2026'

/**
 * Real login through the UI. We wait for the URL to leave /login rather than
 * for network-idle: the clinical dashboards hold an open SSE (/events)
 * connection, so the network is never "idle" and networkidle would hang to
 * timeout.
 */
export async function loginAs(page, email) {
  await page.goto('/login')
  await page.locator('input[type="email"]').first().fill(email)
  await page.locator('input[type="password"]').first().fill(PASSWORD)
  await Promise.all([
    page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 15_000 }),
    page.getByRole('button', { name: /iniciar sesión|sign in/i }).first().click(),
  ])
  await page.waitForTimeout(400)
}

/** Resolve a real resident id by first name (reuses the logged-in session). */
export async function residentIdByName(page, firstName) {
  return page.evaluate(async (fn) => {
    const r = await fetch('/api/v1/residents', { credentials: 'include' }).then((x) => x.json())
    return (r.data ?? r).find((x) => x.firstName === fn)?.id
  }, firstName)
}
