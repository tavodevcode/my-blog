import { expect, test } from '@playwright/test'

// Smoke del bootstrap: la app levanta y responde. Las features de UI
// reemplazarán este placeholder por flujos reales.
test('la home responde y muestra el placeholder del bootstrap', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /gusblog/i })).toBeVisible()
})
