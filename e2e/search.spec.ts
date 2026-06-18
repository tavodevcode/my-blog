import { expect, test } from '@playwright/test'

// Búsqueda (feature 14), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥) donde otros E2E mutan datos (write.spec publica
// posts). Responsive desde la f22 (frames qadJm/Tyr47): corre en ambos
// projects; en mobile la entrada es el icono search del MobileNav.

test('el search pill del nav lleva a /search y muestra el buscador', async ({ page, isMobile }) => {
  await page.goto('/es')
  if (isMobile) {
    // MobileNav: aria-label del icono de búsqueda (chrome traducido, f56).
    await page.getByRole('link', { name: 'Buscar historias' }).click()
  } else {
    // TopNav: el Search Pill muestra el placeholder traducido con ellipsis.
    await page.getByRole('link', { name: 'Buscar historias…' }).click()
  }

  await expect(page).toHaveURL('/es/search')
  await expect(
    page.getByRole('textbox', { name: 'Buscar historias, autores y temas' })
  ).toBeVisible()
  // Sin query: invitación a buscar, sin secciones ni empty state.
  await expect(
    page.getByText('Busca historias, autores y temas en gusblog.')
  ).toBeVisible()
})

test('buscar un término del seed EN MAYÚSCULAS encuentra resultados (ilike)', async ({ page }) => {
  await page.goto('/es/search')

  const input = page.getByRole('textbox', { name: 'Buscar historias, autores y temas' })
  await input.fill('MAPAS')
  await input.press('Enter')

  // Form GET nativo: la query viaja en la URL y el server la lee.
  await expect(page).toHaveURL(/\/search\?q=MAPAS/)
  await expect(input).toHaveValue('MAPAS')

  // 'mapas' está en el título de 'Mapas que mienten un poco' (seed) en
  // minúsculas: encontrarlo con MAYÚSCULAS demuestra el case-insensitive.
  await expect(page.getByText(/histor(ia|ias).*coinciden?.*«MAPAS»/)).toBeVisible()
  const stories = page.getByRole('region', { name: 'Historias que coinciden con tu búsqueda' })
  await expect(stories.getByText('HISTORIAS', { exact: true })).toBeVisible()
  expect(await stories.locator('article').count()).toBeGreaterThanOrEqual(1)
  await expect(
    stories.getByRole('link', { name: 'Mapas que mienten un poco' })
  ).toHaveAttribute('href', '/es/post/mapas-que-mienten-un-poco')
})

test('un término imposible muestra el empty state con sugerencias reales', async ({ page, isMobile }) => {
  await page.goto('/es/search')

  const input = page.getByRole('textbox', { name: 'Buscar historias, autores y temas' })
  await input.fill('porcupines in love')
  await input.press('Enter')

  await expect(
    page.getByText('Nada coincide con «porcupines in love» — todavía')
  ).toBeVisible()

  const empty = page.getByRole('region', { name: 'Sin resultados' })
  await expect(
    empty.getByRole('heading', { name: 'Buscamos por todas partes' })
  ).toBeVisible()

  // TRY: 3 sugerencias = topics reales con link a su topic page.
  await expect(empty.getByText('PRUEBA', { exact: true })).toBeVisible()
  const suggestions = empty.locator('a[href*="/topic/"]')
  await expect(suggestions).toHaveCount(3)

  // Acciones del diseño: Write it yourself (primary) y Browse topics
  // (solo-desktop desde la f22: el frame Tyr47 lo recorta en mobile).
  await expect(empty.getByRole('link', { name: 'Escríbela tú' })).toHaveAttribute(
    'href', '/es/write'
  )
  if (isMobile) {
    await expect(empty.locator('a[href="/es/topics"]')).toBeHidden()
  } else {
    await expect(empty.getByRole('link', { name: 'Explorar temas' })).toHaveAttribute(
      'href', '/es/topics'
    )
  }

  // Sin secciones de resultados huérfanas.
  await expect(page.getByText('HISTORIAS', { exact: true })).toHaveCount(0)
})

test('el clear del buscador limpia el input sin navegar', async ({ page }) => {
  await page.goto('/es/search?q=mapas')

  const input = page.getByRole('textbox', { name: 'Buscar historias, autores y temas' })
  await expect(input).toHaveValue('mapas')

  await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()
  await expect(input).toHaveValue('')
  await expect(page).toHaveURL(/\/search\?q=mapas/)
})
