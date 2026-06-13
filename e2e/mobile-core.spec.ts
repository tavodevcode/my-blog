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

test('home → artículo → signin: chrome mobile y layouts de los frames a 390px', async ({ page }) => {
  // ── Home (rqTYe): MobileNav + TabBar fija + feed en 1 columna ──
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Mobile', exact: true })).toBeVisible()
  const tabBar = page.getByRole('navigation', { name: 'Mobile tabs' })
  await expect(tabBar).toBeVisible()
  await expect(tabBar.getByRole('link', { name: 'Write a story' })).toBeVisible()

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
  const firstCardLink = page.locator('#latest article a[href^="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''
  expect(title).not.toBe('')
  await firstCardLink.click()

  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  // M Article Bar: back + bookmark; el MobileNav no existe en /post/*.
  await expect(page.getByRole('button', { name: 'Go back' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Mobile', exact: true })).toHaveCount(0)
  await expect(tabBar).toBeVisible()
  await expectNoHorizontalScroll(page)

  // ── Ir a signin: el tab Profile (/settings) redirige sin sesión (f8) ──
  await tabBar.getByRole('link', { name: 'Profile' }).click()
  await expect(page).toHaveURL('/signin')

  // ── Sign In mobile (ksJo2): heading, toggle, campos y submit fluidos ──
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible()
  const toggle = page.getByRole('navigation', { name: 'Authentication' })
  await expect(toggle.getByRole('link', { name: 'Sign in' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Forgot your password?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()

  // Los campos llenan el ancho del frame (358 = 390 − 16×2 de padding).
  const emailBox = await page.getByLabel('Email', { exact: true }).boundingBox()
  expect(emailBox?.width ?? 0).toBeGreaterThan(280)
  await expectNoHorizontalScroll(page)
})
