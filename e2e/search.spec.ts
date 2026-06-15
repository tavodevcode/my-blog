import { expect, test } from '@playwright/test'

// Búsqueda (feature 14), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥) donde otros E2E mutan datos (write.spec publica
// posts). Responsive desde la f22 (frames qadJm/Tyr47): corre en ambos
// projects; en mobile la entrada es el icono search del MobileNav.

test('el search pill del nav lleva a /search y muestra el buscador', async ({ page, isMobile }) => {
  await page.goto('/')
  if (isMobile) {
    await page.getByRole('link', { name: 'Search stories' }).click()
  } else {
    await page.getByRole('link', { name: 'Search stories…' }).click()
  }

  await expect(page).toHaveURL('/search')
  await expect(
    page.getByRole('textbox', { name: 'Search stories, authors and topics' })
  ).toBeVisible()
  // Sin query: invitación a buscar, sin secciones ni empty state.
  await expect(
    page.getByText('Search stories, authors and topics across gusblog.')
  ).toBeVisible()
})

test('buscar un término del seed EN MAYÚSCULAS encuentra resultados (ilike)', async ({ page }) => {
  await page.goto('/search')

  const input = page.getByRole('textbox', { name: 'Search stories, authors and topics' })
  await input.fill('MAPAS')
  await input.press('Enter')

  // Form GET nativo: la query viaja en la URL y el server la lee.
  await expect(page).toHaveURL(/\/search\?q=MAPAS/)
  await expect(input).toHaveValue('MAPAS')

  // 'mapas' está en el título de 'Mapas que mienten un poco' (seed) en
  // minúsculas: encontrarlo con MAYÚSCULAS demuestra el case-insensitive.
  await expect(page.getByText(/stor(y|ies).*match.*“MAPAS”/)).toBeVisible()
  const stories = page.getByRole('region', { name: 'Stories matching your search' })
  await expect(stories.getByText('STORIES', { exact: true })).toBeVisible()
  expect(await stories.locator('article').count()).toBeGreaterThanOrEqual(1)
  await expect(
    stories.getByRole('link', { name: 'Mapas que mienten un poco' })
  ).toHaveAttribute('href', '/post/mapas-que-mienten-un-poco')
})

test('un término imposible muestra el empty state con sugerencias reales', async ({ page, isMobile }) => {
  await page.goto('/search')

  const input = page.getByRole('textbox', { name: 'Search stories, authors and topics' })
  await input.fill('porcupines in love')
  await input.press('Enter')

  await expect(
    page.getByText('Nothing matches “porcupines in love” — yet')
  ).toBeVisible()

  const empty = page.getByRole('region', { name: 'No results' })
  await expect(
    empty.getByRole('heading', { name: 'We looked everywhere' })
  ).toBeVisible()

  // TRY: 3 sugerencias = topics reales con link a su topic page.
  await expect(empty.getByText('TRY', { exact: true })).toBeVisible()
  const suggestions = empty.locator('a[href^="/topic/"]')
  await expect(suggestions).toHaveCount(3)

  // Acciones del diseño: Write it yourself (primary) y Browse topics
  // (solo-desktop desde la f22: el frame Tyr47 lo recorta en mobile).
  await expect(empty.getByRole('link', { name: 'Write it yourself' })).toHaveAttribute(
    'href', '/write'
  )
  if (isMobile) {
    await expect(empty.locator('a[href="/topics"]')).toBeHidden()
  } else {
    await expect(empty.getByRole('link', { name: 'Browse topics' })).toHaveAttribute(
      'href', '/topics'
    )
  }

  // Sin secciones de resultados huérfanas.
  await expect(page.getByText('STORIES', { exact: true })).toHaveCount(0)
})

test('el clear del buscador limpia el input sin navegar', async ({ page }) => {
  await page.goto('/search?q=mapas')

  const input = page.getByRole('textbox', { name: 'Search stories, authors and topics' })
  await expect(input).toHaveValue('mapas')

  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(input).toHaveValue('')
  await expect(page).toHaveURL(/\/search\?q=mapas/)
})
