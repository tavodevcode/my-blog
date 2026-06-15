import { expect, test } from '@playwright/test'

// Topics index (feature 34), contra pnpm dev + Supabase local seedeado. El link
// 'Topics' del nav apuntaba a /topics (plural) que no existía → 404; esta suite
// verifica que ahora responde 200 y enlaza a /topic/[slug]. Asserts relativos
// (≥): la DB es real y otros E2E publican posts que cambian los conteos.

test('el nav Topics lleva a /topics (no 404) y cada card navega al topic', async ({ page, isMobile }) => {
  await page.goto('/')
  if (isMobile) {
    // <768px el TopNav no existe: se navega por el menú del MobileNav (f21).
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByRole('menuitem', { name: 'Topics' }).click()
  } else {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Topics' }).click()
  }

  await expect(page).toHaveURL('/topics')
  await expect(page.getByRole('heading', { level: 1, name: 'Topics' })).toBeVisible()

  // Grid con una card por topic del seed (≥8).
  const grid = page.getByRole('region', { name: 'All topics' })
  expect(await grid.locator('article').count()).toBeGreaterThanOrEqual(8)

  // Essays no se borra en otros E2E: card → topic page.
  await grid.getByRole('link', { name: 'Essays' }).click()
  await expect(page).toHaveURL('/topic/essays')
  await expect(page.getByRole('heading', { level: 1, name: 'Essays' })).toBeVisible()
})

test('el link Topics queda activo en /topics y en una /topic/[slug]', async ({ page, isMobile }) => {
  // El estado activo del nav vive en el TopNav desktop (squiggle + aria-current).
  test.skip(isMobile, 'el estado activo squiggle es del TopNav desktop')

  await page.goto('/topics')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Topics' })).toHaveAttribute('aria-current', 'page')

  await page.goto('/topic/essays')
  await expect(nav.getByRole('link', { name: 'Topics' })).toHaveAttribute('aria-current', 'page')
})

test('GET /sitemap.xml incluye /topics como ruta estática', async ({ request }) => {
  const res = await request.get('/sitemap.xml')
  expect(res.status()).toBe(200)
  const body = await res.text()
  expect(body).toContain('/topics')
})
