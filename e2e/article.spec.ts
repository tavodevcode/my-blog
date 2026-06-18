import { expect, test } from '@playwright/test'

// Article Reader (feature 7), contra pnpm dev + Supabase local seedeado.

test('desde la home, click en un PostCard abre /post/[slug] y muestra su título', async ({ page, isMobile }) => {
  // El flujo home → artículo en mobile-390 lo cubre e2e/mobile-core.spec.ts
  // (f21) con los asserts del chrome mobile; aquí solo corre en desktop.
  test.skip(isMobile, 'cubierto en mobile por e2e/mobile-core.spec.ts')

  await page.goto('/es')

  const firstCardLink = page.locator('#latest article a[href*="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''
  expect(title).not.toBe('')

  await firstCardLink.click()
  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
})

test('el artículo del seed muestra byline con año, cuerpo y More stories', async ({ page }) => {
  await page.goto('/es/post/el-rio-recuerda')

  await expect(
    page.getByRole('heading', { level: 1, name: 'El río recuerda' })
  ).toBeVisible()
  // El byline es el único meta con año ("8 jun 2026 · 12 min de lectura"); las
  // cards de More stories muestran la fecha corta sin año.
  await expect(page.getByText(/\d{4} · \d+ min de lectura/)).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 2, name: 'Más historias como esta' })
  ).toBeVisible()
  // "Browse all {topic}" navega al topic real del post desde la f13
  // (el-rio-recuerda pertenece a nature y essays; el orden del embed de
  // PostgREST no está garantizado, de ahí la alternancia).
  await expect(
    page.getByRole('link', { name: /Ver todo en (Nature|Essays)/ })
  ).toHaveAttribute('href', /\/topic\/(nature|essays)$/)
})

test('un slug inexistente responde 404 vía notFound()', async ({ page }) => {
  const response = await page.goto('/es/post/este-slug-no-existe')
  expect(response?.status()).toBe(404)
})
