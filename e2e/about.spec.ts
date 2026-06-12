import { expect, test } from '@playwright/test'

// About (feature 16): página estática, el E2E solo cubre la navegación
// desde el nav y que la ruta renderiza el hero con About activo.

test.skip(({ isMobile }) => isMobile === true, 'la About responsive llega en la f22')

test('el nav About lleva a /about con el hero y los CTAs del diseño', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.getByRole('link', { name: 'About' }).click()

  await expect(page).toHaveURL('/about')
  await expect(
    page.getByRole('heading', { level: 1, name: 'A quiet corner of the internet' })
  ).toBeVisible()

  // About queda marcado activo en el nav (squiggle por aria-current).
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page')

  const cta = page.getByRole('region', { name: 'Pull up a chair' })
  await expect(cta.getByRole('link', { name: 'Start writing' })).toHaveAttribute('href', '/write')
  await expect(cta.getByRole('link', { name: 'Read stories' })).toHaveAttribute('href', '/')
})
