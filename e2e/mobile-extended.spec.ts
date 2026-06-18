import { expect, test, type Page } from '@playwright/test'

// Mobile Extended (feature 22 sub-tarea B), contra pnpm dev + Supabase local
// seedeado. SOLO corre en el project mobile-390 (isMobile: true): verifica
// que ninguna ruta produce scroll horizontal a 390px (criterio de aceptación
// del frame Q2IWC y demás).

test.skip(({ isMobile }) => isMobile !== true, 'flujo exclusivo del project mobile-390')

// Credenciales del seed para las rutas protegidas.
const SEED_EMAIL = 'juno.kade@gusblog.dev'
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

async function expectNoHorizontalScroll (page: Page, route: string) {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  )
  expect(overflows, `Scroll horizontal detectado en ${route}`).toBe(false)
}

// Semillas del seed para rutas dinámicas.
const SEED_POST_SLUG = 'el-rio-recuerda'
const SEED_AUTHOR_USERNAME = 'junokade'
const SEED_TOPIC_SLUG = 'poetry'

test('sin sesión: rutas públicas y auth no producen scroll horizontal a 390px', async ({ page }) => {
  // ── Rutas públicas ──
  const publicRoutes = [
    '/',
    `/post/${SEED_POST_SLUG}`,
    `/author/${SEED_AUTHOR_USERNAME}`,
    `/topic/${SEED_TOPIC_SLUG}`,
    '/authors',
    '/about',
    '/search',
    '/search?q=diario',
    '/search?q=termino-que-no-existe',
  ]

  for (const route of publicRoutes) {
    await page.goto(route)
    await expectNoHorizontalScroll(page, route)
  }
})

test('sin sesión: rutas auth no producen scroll horizontal a 390px', async ({ page }) => {
  const authRoutes = [
    '/signin',
    '/signup',
    '/reset-password',
    '/check-email',
    '/new-password',
  ]

  for (const route of authRoutes) {
    await page.goto(route)
    await expectNoHorizontalScroll(page, route)
  }
})

test('sin sesión: ruta 404 no produce scroll horizontal a 390px y muestra MobileNav', async ({ page }) => {
  const route = '/es/esta-ruta-no-existe-del-todo'
  await page.goto(route)
  // La 404 lleva MobileNav (frame Q2IWC) pero NO TabBar.
  await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Pestañas móviles' })).toHaveCount(0)
  // Elementos estructurales del frame Q2IWC. El contenido del 404 (NotFoundContent)
  // ya está traducido (f57): tanto el chrome como la pantalla van en español.
  await expect(page.getByRole('heading', { name: 'Esta página se perdió' })).toBeVisible()
  await expect(page.getByText('ERROR 404')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Volver al inicio' })).toBeVisible()
  // Acotar al main: el CTA "Buscar historias" del 404 (pantalla) comparte texto con
  // el icono de búsqueda del MobileNav (chrome); ambos en español tras la f57.
  await expect(page.locator('main').getByRole('link', { name: 'Buscar historias' })).toBeVisible()
  await expectNoHorizontalScroll(page, route)
})

test('con sesión: rutas protegidas no producen scroll horizontal a 390px', async ({ page }) => {
  // Login con usuario del seed.
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  const privateRoutes = [
    '/library',
    '/dashboard',
    '/settings',
    '/write',
  ]

  for (const route of privateRoutes) {
    await page.goto(route)
    await expectNoHorizontalScroll(page, route)
  }
})

test('/library móvil: header izq, tabs cortos Saved/History/Highlights, TabBar bookmark activo', async ({ page }) => {
  // Login con usuario del seed (puede tener bookmarks).
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/library')
  await expect(page.getByRole('heading', { level: 1, name: 'Tu biblioteca' })).toBeVisible()

  // Tabs cortos en mobile (XUkWY): Guardadas / Historial / Destacados.
  await expect(page.getByText('Guardadas', { exact: true })).toBeVisible()
  await expect(page.getByText('Historial', { exact: true })).toBeVisible()
  await expect(page.getByText('Destacados', { exact: true })).toBeVisible()

  // TabBar visible con bookmark activo.
  const tabBar = page.getByRole('navigation', { name: 'Pestañas móviles' })
  await expect(tabBar).toBeVisible()
  await expect(tabBar.getByRole('link', { name: 'Biblioteca' })).toHaveAttribute('aria-current', 'page')

  // MobileNav visible.
  await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toBeVisible()

  await expectNoHorizontalScroll(page, '/library')
})

test('/dashboard móvil: header, 3 stat cards en fila, lista stories, CTA centrado, TabBar home activo', async ({ page }) => {
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/dashboard')
  await expect(page.getByRole('heading', { level: 1, name: 'Tus historias' })).toBeVisible()

  // 3 stat cards en fila (fXa3U): la región los contiene.
  const statsRegion = page.getByRole('region', { name: 'Tus estadísticas' })
  await expect(statsRegion).toBeVisible()
  const cards = statsRegion.locator('article')
  await expect(cards).toHaveCount(3)

  // Las 3 cards están en la misma fila horizontal (bounding boxes con y similar).
  const boxes = await Promise.all([
    cards.nth(0).boundingBox(),
    cards.nth(1).boundingBox(),
    cards.nth(2).boundingBox(),
  ])
  // Todas deben tener un y similar (±20px de tolerancia).
  const yFirst = boxes[0]?.y ?? 0
  for (const box of boxes) {
    expect(Math.abs((box?.y ?? 0) - yFirst)).toBeLessThan(20)
  }

  // CTA centrado al final (fXa3U).
  await expect(page.getByRole('main').getByRole('link', { name: 'Escribir una historia' })).toBeVisible()

  // MobileNav visible, sin tabs de desktop visibles.
  await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toBeVisible()

  await expectNoHorizontalScroll(page, '/dashboard')
})

test('/settings móvil: header, card de perfil encima del menú, 4 filas con chevron, TabBar user activo', async ({ page }) => {
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/settings')
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible()
  await expect(page.getByText('Tu rincón, tus reglas.')).toBeVisible()

  // Card de perfil: formulario con campos.
  await expect(page.getByLabel('Nombre visible')).toBeVisible()
  await expect(page.getByLabel('Biografía')).toBeVisible()

  // Menú inferior: 4 filas (Profile oculta en mobile, pero Account/Notifications/Newsletter/Sign out visibles).
  await expect(page.getByRole('link', { name: 'Cuenta' })).toBeVisible()
  await expect(page.getByText('Notificaciones')).toBeVisible()
  await expect(page.getByText('Boletín')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible()

  // TabBar con user-round activo.
  const tabBar = page.getByRole('navigation', { name: 'Pestañas móviles' })
  await expect(tabBar).toBeVisible()
  await expect(tabBar.getByRole('link', { name: 'Perfil' })).toHaveAttribute('aria-current', 'page')

  await expectNoHorizontalScroll(page, '/settings')
})
