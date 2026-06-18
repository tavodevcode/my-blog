import { expect, test } from '@playwright/test'

// Topic Page (feature 13), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥) donde otros E2E mutan datos: write.spec publica
// posts en Craft y engagement.spec añade claps a el-rio-recuerda. Poetry
// no se toca en ningún otro spec: ahí los asserts pueden ser más finos.

test('desde un artículo del seed, click en el TagPill del header lleva a su topic', async ({ page }) => {
  await page.goto('/es/post/el-rio-recuerda')

  // Pill del header del artículo (el-rio-recuerda pertenece a nature y
  // essays; el orden del embed no está garantizado → se lee el destino real).
  const pill = page.locator('article header a[href*="/topic/"]').first()
  const href = await pill.getAttribute('href')
  const name = (await pill.textContent())?.trim() ?? ''
  // El href lleva el prefijo de locale (/es/topic/…) que añade next-intl (f56).
  expect(href).toMatch(/\/topic\/(nature|essays)$/)
  expect(name).not.toBe('')

  await pill.click()
  await expect(page).toHaveURL(href ?? '')

  // h1 del topic + al menos una card (≥: los E2E de write publican posts).
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  expect(await page.locator('article').count()).toBeGreaterThanOrEqual(1)
})

test('la página del topic muestra header con stats reales, featured y grid Trending', async ({ page, isMobile }) => {
  await page.goto('/es/topic/poetry')

  // Header: kicker, h1 y stats reales "N stories · N writers".
  await expect(page.getByText('TEMA', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Poetry' })).toBeVisible()
  const stats = page.getByText(/\d+ histor(ia|ias)/)
  await expect(stats).toBeVisible()
  await expect(stats).toContainText(/\d+ autor(es)?/)

  // Follow topic / Share deshabilitados honestos (Share es solo-desktop
  // desde la f22: el frame mobile i0dk9h solo dibuja Follow topic).
  await expect(page.getByRole('button', { name: 'Seguir tema' })).toBeDisabled()
  await expect(page.locator('button[title="Compartir aún no está disponible"]')).toBeDisabled()

  // Featured = el post con más claps del topic: 'esquinas' (20 en el seed).
  // Desde la f22 la sección featured y los tabs son solo-desktop (el frame
  // i0dk9h va del header al feed 1 col): en mobile se asserta el DOM
  // (ocultos con CSS, no desmontados) y en desktop la visibilidad.
  const featured = page.locator('section[aria-label="Historia destacada"]')
  if (isMobile) {
    await expect(featured).toBeHidden()
    await expect(page.getByText('En tendencia', { exact: true })).toBeHidden()
  } else {
    await expect(featured.getByText('Destacada', { exact: true })).toBeVisible()
    await expect(page.getByText('En tendencia', { exact: true })).toBeVisible()
  }
  // El CTA "Read the story" es solo desktop desde la f21 (el frame mobile
  // M Featured cierra la card en la meta): el destino se asserta sobre el
  // DOM, válido en ambos projects.
  await expect(featured.locator('a[href*="/post/"]').first()).toHaveAttribute(
    'href', '/es/post/esquinas'
  )

  // Grid: poetry tiene 4 posts en el seed → featured + 3 cards (todas
  // <article> en el DOM, también en mobile).
  expect(await page.locator('article').count()).toBeGreaterThanOrEqual(4)
  // El featured no se duplica en el grid: 'esquinas' solo aparece como CTA.
  await expect(page.locator('a[href="/es/post/esquinas"]')).toHaveCount(1)
})

test('un slug de topic inexistente responde 404 vía notFound()', async ({ page }) => {
  const response = await page.goto('/es/topic/no-existe-este-topic')
  expect(response?.status()).toBe(404)
})
