import { expect, test } from '@playwright/test'

// Author Profile (feature 12), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥, regex): los E2E de write/engagement publican posts
// y claps de mayalinde, así que nada de igualdades frágiles con el seed.

test('desde un artículo, click en el autor del byline lleva a su perfil', async ({ page, isMobile }) => {
  // El artículo ya es responsive (f21); el perfil de autor llega en la f22.
  test.skip(isMobile, 'el perfil de autor responsive llega en la f22')

  // 'el-rio-recuerda' es de mayalinde (Maya Linde) en el seed.
  await page.goto('/post/el-rio-recuerda')

  await page
    .getByRole('link', { name: 'Maya Linde' })
    .first()
    .click()

  await expect(page).toHaveURL('/author/mayalinde')
  await expect(page.getByRole('heading', { level: 1, name: 'Maya Linde' })).toBeVisible()

  // Stats reales sin followers fake: "N stories · N claps" (el dot es un
  // span decorativo, así que el texto del párrafo va sin separador).
  const stats = page.getByText(/\d+ claps/)
  await expect(stats).toBeVisible()
  await expect(stats).toContainText(/\d+ stor(y|ies)/)
  expect(await page.locator('article').count()).toBeGreaterThanOrEqual(1)

  // About card con Joined real y Follow/Message deshabilitados honestos.
  await expect(page.getByRole('heading', { level: 2, name: 'About Maya Linde' })).toBeVisible()
  await expect(page.getByText(/^Joined [A-Z][a-z]+ \d{4}$/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Follow' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Message' })).toBeDisabled()
})

test('el perfil muestra la bio del autor y sus posts publicados del seed', async ({ page }) => {
  // junokade no se toca en otros E2E: 4 published + 1 draft que NO aparece.
  await page.goto('/author/junokade')

  await expect(page.getByRole('heading', { level: 1, name: 'Juno Kade' })).toBeVisible()
  await expect(
    page.getByText('Poeta y caminante urbana. Colecciono esquinas y despedidas.')
  ).toBeVisible()

  // 4 published del seed → el grid muestra 4 y no hay botón de expandir;
  // el draft del seed no aparece en el perfil público.
  await expect(page.locator('article')).toHaveCount(4)
  await expect(page.getByRole('button', { name: /Show all/ })).toHaveCount(0)
  await expect(page.locator('a[href="/post/borrador-poemas-del-puerto"]')).toHaveCount(0)
})

test('un username inexistente responde 404 vía notFound()', async ({ page }) => {
  const response = await page.goto('/author/este-username-no-existe')
  expect(response?.status()).toBe(404)
})
