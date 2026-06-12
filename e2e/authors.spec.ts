import { expect, test } from '@playwright/test'

// Authors Directory (feature 15), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥): la DB es real y otros E2E crean usuarios (signup,
// int de auth) cuyos profiles también aparecen en el directorio.

test.skip(({ isMobile }) => isMobile === true, 'el directorio responsive llega en la f22')

test('el nav Authors lleva a /authors y cada card navega al perfil', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Authors' }).click()

  await expect(page).toHaveURL('/authors')
  await expect(page.getByRole('heading', { level: 1, name: 'Authors' })).toBeVisible()

  // Stats reales del header (el dot es un span decorativo, el párrafo
  // concatena ambos labels). El regex completo evita el match con el copy
  // estático del CTA ("Join 38 writers…").
  await expect(page.getByText(/^\d+ writers\d+ stor(y|ies)$/)).toBeVisible()

  // Grid con una card por profile: ≥6 del seed (más los usuarios e2e).
  const grid = page.getByRole('region', { name: 'All authors' })
  expect(await grid.locator('article').count()).toBeGreaterThanOrEqual(6)

  // Follow visual: disabled honesto, sin robar la navegación de la card.
  await expect(grid.getByRole('button', { name: 'Follow' }).first()).toBeDisabled()

  // junokade no se muta en otros E2E: card → perfil con sus stats.
  await grid.getByRole('link', { name: 'Juno Kade' }).click()
  await expect(page).toHaveURL('/author/junokade')
  await expect(page.getByRole('heading', { level: 1, name: 'Juno Kade' })).toBeVisible()
})

test('el directorio muestra el Writers CTA con su acción a /signup', async ({ page }) => {
  await page.goto('/authors')

  const cta = page.getByRole('region', { name: 'Become a writer' })
  await expect(
    cta.getByRole('heading', { name: 'Writing looks good on you' })
  ).toBeVisible()
  await expect(cta.getByRole('link', { name: 'Become a writer' })).toHaveAttribute(
    'href', '/signup'
  )
})
