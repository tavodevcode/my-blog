import { expect, test } from '@playwright/test'

// Topics index (feature 34), contra pnpm dev + Supabase local seedeado. El link
// 'Topics' del nav apuntaba a /topics (plural) que no existía → 404; esta suite
// verifica que ahora responde 200 y enlaza a /topic/[slug]. Asserts relativos
// (≥): la DB es real y otros E2E publican posts que cambian los conteos.

test('el nav Topics lleva a /topics (no 404) y cada card navega al topic', async ({ page, isMobile }) => {
  await page.goto('/es')
  if (isMobile) {
    // <768px el TopNav no existe: se navega por el menú del MobileNav (f21).
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await page.getByRole('menuitem', { name: 'Temas' }).click()
  } else {
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Temas' }).click()
  }

  await expect(page).toHaveURL('/es/topics')
  await expect(page.getByRole('heading', { level: 1, name: 'Temas' })).toBeVisible()

  // Grid con una card por topic del seed (≥8).
  const grid = page.getByRole('region', { name: 'Todos los temas' })
  expect(await grid.locator('article').count()).toBeGreaterThanOrEqual(8)

  // Essays no se borra en otros E2E: card → topic page.
  await grid.getByRole('link', { name: 'Essays' }).click()
  await expect(page).toHaveURL('/es/topic/essays')
  await expect(page.getByRole('heading', { level: 1, name: 'Essays' })).toBeVisible()
})

test('el link Topics queda activo en /topics y en una /topic/[slug]', async ({ page, isMobile }) => {
  // El estado activo del nav vive en el TopNav desktop (squiggle + aria-current).
  test.skip(isMobile, 'el estado activo squiggle es del TopNav desktop')

  await page.goto('/es/topics')
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await expect(nav.getByRole('link', { name: 'Temas' })).toHaveAttribute('aria-current', 'page')

  await page.goto('/es/topic/essays')
  await expect(nav.getByRole('link', { name: 'Temas' })).toHaveAttribute('aria-current', 'page')
})

test('GET /sitemap.xml incluye /topics como ruta estática', async ({ request }) => {
  const res = await request.get('/sitemap.xml')
  expect(res.status()).toBe(200)
  const body = await res.text()
  expect(body).toContain('/topics')
})
