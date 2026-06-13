import { expect, test } from '@playwright/test'

// Topic Page (feature 13), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥) donde otros E2E mutan datos: write.spec publica
// posts en Craft y engagement.spec añade claps a el-rio-recuerda. Poetry
// no se toca en ningún otro spec: ahí los asserts pueden ser más finos.

test('desde un artículo del seed, click en el TagPill del header lleva a su topic', async ({ page, isMobile }) => {
  // El topic responsive llega en la f22 (frame i0dk9h).
  test.skip(isMobile, 'topic responsive llega en la f22')

  await page.goto('/post/el-rio-recuerda')

  // Pill del header del artículo (el-rio-recuerda pertenece a nature y
  // essays; el orden del embed no está garantizado → se lee el destino real).
  const pill = page.locator('article header a[href^="/topic/"]').first()
  const href = await pill.getAttribute('href')
  const name = (await pill.textContent())?.trim() ?? ''
  expect(href).toMatch(/^\/topic\/(nature|essays)$/)
  expect(name).not.toBe('')

  await pill.click()
  await expect(page).toHaveURL(href ?? '')

  // h1 del topic + al menos una card (≥: los E2E de write publican posts).
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  expect(await page.locator('article').count()).toBeGreaterThanOrEqual(1)
})

test('la página del topic muestra header con stats reales, featured y grid Trending', async ({ page }) => {
  await page.goto('/topic/poetry')

  // Header: kicker, h1 y stats reales "N stories · N writers".
  await expect(page.getByText('TOPIC', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Poetry' })).toBeVisible()
  const stats = page.getByText(/\d+ stor(y|ies)/)
  await expect(stats).toBeVisible()
  await expect(stats).toContainText(/\d+ writers?/)

  // Follow topic / Share deshabilitados honestos.
  await expect(page.getByRole('button', { name: 'Follow topic' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Share' })).toBeDisabled()

  // Featured = el post con más claps del topic: 'esquinas' (20 en el seed).
  const featured = page.getByRole('region', { name: 'Featured story' })
  await expect(featured.getByText('Featured', { exact: true })).toBeVisible()
  // El CTA "Read the story" es solo desktop desde la f21 (el frame mobile
  // M Featured cierra la card en la meta): el destino se asserta sobre el
  // DOM, válido en ambos projects.
  await expect(featured.locator('a[href^="/post/"]').first()).toHaveAttribute(
    'href', '/post/esquinas'
  )

  // Tab activo Trending + grid: poetry tiene 4 posts en el seed →
  // featured + 3 cards (todas <article>).
  await expect(page.getByText('Trending', { exact: true })).toBeVisible()
  expect(await page.locator('article').count()).toBeGreaterThanOrEqual(4)
  // El featured no se duplica en el grid: 'esquinas' solo aparece como CTA.
  await expect(page.locator('a[href="/post/esquinas"]')).toHaveCount(1)
})

test('un slug de topic inexistente responde 404 vía notFound()', async ({ page }) => {
  const response = await page.goto('/topic/no-existe-este-topic')
  expect(response?.status()).toBe(404)
})
