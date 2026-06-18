import { expect, test, type Page } from '@playwright/test'

// Flujo núcleo mobile (feature 21), contra pnpm dev + Supabase local
// seedeado. SOLO corre en el project mobile-390 (Pixel 7, isMobile: true):
// verifica el chrome de los frames Mobile/* (MobileNav PvN67, TabBar ggg9M,
// M Article Bar de k2AKJQ y Sign In ksJo2) que no existe en desktop-1440.
test.skip(({ isMobile }) => isMobile !== true, 'flujo exclusivo del project mobile-390')

async function expectNoHorizontalScroll (page: Page) {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  )
  expect(overflows).toBe(false)
}

interface Box { x: number, y: number, width: number, height: number }

/** Anchura del solape de dos cajas en el eje x (0 si son disjuntas). */
function horizontalOverlap (a: Box, b: Box) {
  return Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
}

test('home → artículo → signin: chrome mobile y layouts de los frames a 390px', async ({ page }) => {
  // ── Home (rqTYe): MobileNav + TabBar fija + feed en 1 columna ──
  await page.goto('/es')
  await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toBeVisible()
  const tabBar = page.getByRole('navigation', { name: 'Pestañas móviles' })
  await expect(tabBar).toBeVisible()
  await expect(tabBar.getByRole('link', { name: 'Escribir una historia' })).toBeVisible()

  // El feed es 1 columna: la segunda card del feed va DEBAJO de la primera,
  // alineada al mismo borde izquierdo (en desktop comparten fila a 3 cols).
  // toBeVisible (no count): con streaming/Suspense las cards existen en el
  // DOM ocultas mientras el fallback "Loading stories…" sigue activo.
  const cards = page.locator('#latest article')
  await expect(cards.nth(1)).toBeVisible()
  const first = await cards.nth(0).boundingBox()
  const second = await cards.nth(1).boundingBox()
  expect(first).not.toBeNull()
  expect(second).not.toBeNull()
  expect(Math.abs((second?.x ?? 0) - (first?.x ?? 0))).toBeLessThan(1)
  expect(second?.y ?? 0).toBeGreaterThan((first?.y ?? 0) + (first?.height ?? 0) - 1)
  await expectNoHorizontalScroll(page)

  // ── Tap en un artículo → Article mobile (k2AKJQ) con back visible ──
  const firstCardLink = page.locator('#latest article a[href*="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''
  expect(title).not.toBe('')
  await firstCardLink.click()

  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  // M Article Bar: back + bookmark; el MobileNav no existe en /post/*.
  await expect(page.getByRole('button', { name: 'Volver' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toHaveCount(0)
  await expect(tabBar).toBeVisible()
  await expectNoHorizontalScroll(page)

  // ── Ir a signin: el tab Perfil (/settings) redirige sin sesión (f8) ──
  await tabBar.getByRole('link', { name: 'Perfil' }).click()
  await expect(page).toHaveURL('/es/signin')

  // ── Sign In mobile (ksJo2): heading, toggle, campos y submit fluidos ──
  // El toggle de auth (Sign in / Create account) es PANTALLA, sigue en inglés (f57).
  await expect(page.getByRole('heading', { level: 1, name: 'Bienvenida de nuevo' })).toBeVisible()
  const toggle = page.getByRole('navigation', { name: 'Autenticación' })
  await expect(toggle.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByLabel('Correo', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Contraseña', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()

  // Los campos llenan el ancho del frame (358 = 390 − 16×2 de padding).
  const emailBox = await page.getByLabel('Correo', { exact: true }).boundingBox()
  expect(emailBox?.width ?? 0).toBeGreaterThan(280)
  await expectNoHorizontalScroll(page)
})

// Guard anti-regresión del fix de la f56: el selector de idioma vivía en el
// cluster derecho de la barra y se solapaba ~81px con el logo `gusblog`
// centrado (absolute left-1/2) a 390px, rompiendo PvN67. Ahora la barra es
// ☰ | logo | theme+search+avatar (sin selector inline) y el selector ES|EN
// vive dentro del menú de la hamburguesa. Este test falla si vuelve el solape.
test('MobileNav 390px: el logo no se solapa con los controles del nav y el selector de idioma está en el menú', async ({ page }) => {
  await page.goto('/es')

  const nav = page.getByRole('navigation', { name: 'Móvil', exact: true })
  await expect(nav).toBeVisible()

  const menuButton = nav.getByRole('button', { name: 'Abrir menú' })

  // El wordmark "gusblog" (no el link entero: el link incluye el icono pluma)
  // es el texto que el defecto de la f56 dejaba ilegible bajo el selector ES|EN.
  const wordmarkBox = await nav.getByText('gusblog', { exact: true }).boundingBox()
  const menuBox = await menuButton.boundingBox()
  expect(wordmarkBox).not.toBeNull()
  expect(menuBox).not.toBeNull()

  // El wordmark NO se solapa con el botón de menú a su izquierda (disjuntos).
  expect(horizontalOverlap(wordmarkBox as Box, menuBox as Box)).toBe(0)

  // El wordmark queda LEGIBLE frente al cluster de controles de la derecha
  // (theme+search+avatar): medimos el rect del CONTENEDOR del cluster (el div
  // que envuelve el icono de búsqueda, hijo directo del nav) — así el guard
  // atrapa el solape sea cual sea el control más a la izquierda del cluster.
  // El defecto de la f56 era el LanguageSwitcher tapando ~70px del wordmark;
  // toleramos solo el roce de la esquina redondeada del theme toggle (~4px,
  // estado aprobado desde la f30) → el solape debe quedar muy por debajo de 16px.
  const clusterBox = await nav.getByRole('link', { name: 'Buscar historias' }).evaluate((searchEl) => {
    const nav = searchEl.closest('nav')
    let cluster: Element | null = searchEl
    while (cluster?.parentElement !== null && cluster?.parentElement !== nav) {
      cluster = cluster?.parentElement ?? null
    }
    if (cluster === null) return null
    const r = cluster.getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height }
  })
  expect(clusterBox).not.toBeNull()
  expect(horizontalOverlap(wordmarkBox as Box, clusterBox as Box)).toBeLessThan(16)
  await expectNoHorizontalScroll(page)

  // El selector ES|EN NO está inline en la barra (cerrado el menú no existe)…
  await expect(page.getByRole('group', { name: 'Idioma' })).toHaveCount(0)

  // …pero es ALCANZABLE dentro del menú de la hamburguesa, y cambia el locale.
  await menuButton.click()
  const langGroup = page.getByRole('group', { name: 'Idioma' })
  await expect(langGroup).toBeVisible()
  await langGroup.getByRole('button', { name: 'Inglés' }).click()
  await expect(page).toHaveURL('/en')
})
