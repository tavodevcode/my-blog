import { expect, test } from '@playwright/test'

// Author Profile (feature 12), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥, regex): los E2E de write/engagement publican posts
// y claps de mayalinde, así que nada de igualdades frágiles con el seed.

test('desde un artículo, click en el autor del byline lleva a su perfil', async ({ page, isMobile }) => {
  // 'el-rio-recuerda' es de mayalinde (Maya Linde) en el seed.
  await page.goto('/es/post/el-rio-recuerda')

  await page
    .getByRole('link', { name: 'Maya Linde' })
    .first()
    .click()

  await expect(page).toHaveURL('/es/author/mayalinde')
  await expect(page.getByRole('heading', { level: 1, name: 'Maya Linde' })).toBeVisible()

  // Stats reales desde la DB (f48): "N stories · N followers" (el dot es un
  // span decorativo, así que el texto del párrafo va sin separador).
  const stats = page.getByText(/\d+ seguidor(es)?/)
  await expect(stats).toBeVisible()
  await expect(stats).toContainText(/\d+ histor(ia|ias)/)
  expect(await page.locator('article').count()).toBeGreaterThanOrEqual(1)

  // About card con Joined real — solo-desktop desde la f22: el frame mobile
  // tC60Z cierra el perfil en el feed (la card se oculta con CSS).
  if (isMobile) {
    await expect(page.locator('aside[aria-label="Acerca de Maya Linde"]')).toBeHidden()
  } else {
    await expect(page.getByRole('heading', { level: 2, name: 'Acerca de Maya Linde' })).toBeVisible()
    await expect(page.getByText(/^Se unió en [a-zé]+ de \d{4}$/)).toBeVisible()
  }

  // Follow real (f48): el botón está cableado (no disabled) y el botón Message
  // se quitó (no hay backend de mensajería).
  await expect(page.getByRole('button', { name: 'Seguir a Maya Linde' })).toBeEnabled()
  await expect(page.getByRole('button', { name: /Message/ })).toHaveCount(0)
})

test('el perfil muestra la bio del autor y sus posts publicados del seed', async ({ page }) => {
  // junokade no se toca en otros E2E: 4 published + 1 draft que NO aparece.
  await page.goto('/es/author/junokade')

  await expect(page.getByRole('heading', { level: 1, name: 'Juno Kade' })).toBeVisible()
  await expect(
    page.getByText('Poeta y caminante urbana. Colecciono esquinas y despedidas.')
  ).toBeVisible()

  // 4 published del seed → el grid muestra 4 y no hay botón de expandir;
  // el draft del seed no aparece en el perfil público.
  await expect(page.locator('article')).toHaveCount(4)
  await expect(page.getByRole('button', { name: /Show all/ })).toHaveCount(0)
  await expect(page.locator('a[href="/es/post/borrador-poemas-del-puerto"]')).toHaveCount(0)
})

test('un username inexistente responde 404 vía notFound()', async ({ page }) => {
  const response = await page.goto('/es/author/este-username-no-existe')
  expect(response?.status()).toBe(404)
})
