import { expect, test } from '@playwright/test'

// Article Reader (feature 7), contra pnpm dev + Supabase local seedeado.

test('desde la home, click en un PostCard abre /post/[slug] y muestra su título', async ({ page, isMobile }) => {
  // La home aún no es responsive a 390 (llega en la f21, cuyo acceptance
  // añade el E2E mobile home → artículo): a ese ancho el layout desktop se
  // solapa y el click no es estable. El resto del spec sí corre en mobile.
  test.skip(isMobile, 'home responsive y click mobile llegan en la f21')

  await page.goto('/')

  const firstCardLink = page.locator('#latest article a[href^="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''
  expect(title).not.toBe('')

  await firstCardLink.click()
  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
})

test('el artículo del seed muestra byline con año, cuerpo y More stories', async ({ page }) => {
  await page.goto('/post/el-rio-recuerda')

  await expect(
    page.getByRole('heading', { level: 1, name: 'El río recuerda' })
  ).toBeVisible()
  // El byline es el único meta con año ("Jun 8, 2026 · 12 min read"); las
  // cards de More stories muestran la fecha corta sin año.
  await expect(page.getByText(/, \d{4} · \d+ min read/)).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 2, name: 'More stories like this' })
  ).toBeVisible()
  // "Browse all {topic}" navega al topic real del post desde la f13
  // (el-rio-recuerda pertenece a nature y essays; el orden del embed de
  // PostgREST no está garantizado, de ahí la alternancia).
  await expect(
    page.getByRole('link', { name: /Browse all (nature|essays)/ })
  ).toHaveAttribute('href', /^\/topic\/(nature|essays)$/)
})

test('un slug inexistente responde 404 vía notFound()', async ({ page }) => {
  const response = await page.goto('/post/este-slug-no-existe')
  expect(response?.status()).toBe(404)
})
