import { expect, test } from '@playwright/test'

// Accesibilidad + SEO (feature 28). Corre en desktop-1440 y mobile-390.

test('el skip-link aparece al tabular y lleva el foco al <main id="main">', async ({ page }) => {
  await page.goto('/es')

  // El skip-link es el primer focusable del <body>: un Tab desde el documento
  // lo enfoca y lo hace visible (clase .skip-link, fuera de pantalla en reposo).
  await page.keyboard.press('Tab')
  const skipLink = page.getByRole('link', { name: 'Saltar al contenido' })
  await expect(skipLink).toBeFocused()

  await skipLink.press('Enter')

  // Tras activarlo, el foco queda en el contenido principal.
  const activeId = await page.evaluate(() => document.activeElement?.id ?? '')
  expect(activeId).toBe('main')
})

test('tras navegar por un Link, el foco queda en el <h1> del destino', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el nav superior con el link Authors vive en el chrome desktop')

  await page.goto('/es')
  await page.getByRole('link', { name: 'Autores' }).click()
  await expect(page).toHaveURL(/\/authors$/)

  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toBeVisible()
  // Defensa en profundidad: el provider persigue el foco a lo largo de varios
  // frames (commit de React 19 / intercambio de la View Transition), así que
  // esperamos a que el foco aterrice de forma observable antes de aseverar, en
  // vez de asumir que ya corrió. La aserción sigue siendo significativa: el h1
  // del destino DEBE quedar enfocado (objetivo a11y de la f28).
  await page.waitForFunction(
    () => document.activeElement?.tagName === 'H1' &&
      document.activeElement?.textContent === 'Autores'
  )
  await expect(heading).toBeFocused()
})

test('el dialog del cover (CoverImagePicker) atrapa el foco con teclado y Escape lo devuelve al disparador (A-004)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el editor de /write usa la sidebar Story settings, solo-desktop por el frame P9L6xs')

  const SEED_EMAIL = 'maya.linde@gusblog.dev'
  const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/write')
  // f42: la galería de ilustraciones vive tras "Choose from library"; la
  // dropzone principal ahora sube un archivo propio a Storage.
  const trigger = page.getByRole('button', { name: 'Elegir de la biblioteca' })
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Elige una imagen de portada' })
  await expect(dialog).toHaveAttribute('aria-modal', 'true')

  // Al abrir, el foco vive dentro del diálogo (primer "Use cover …").
  const firstOption = dialog.getByRole('button', { name: /^Usar la portada/ }).first()
  await expect(firstOption).toBeFocused()

  // El foco no escapa: tabular muchas veces lo mantiene dentro del diálogo.
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    const inside = await dialog.evaluate((node) => node.contains(document.activeElement))
    expect(inside).toBe(true)
  }

  // Escape cierra y devuelve el foco al disparador.
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('GET /sitemap.xml responde 200 con urls de posts', async ({ request }) => {
  const res = await request.get('/sitemap.xml')
  expect(res.status()).toBe(200)
  const body = await res.text()
  expect(body).toContain('<urlset')
  expect(body).toContain('/post/')
})

test('GET /robots.txt responde 200, apunta al sitemap y bloquea rutas privadas', async ({ request }) => {
  const res = await request.get('/robots.txt')
  expect(res.status()).toBe(200)
  const body = await res.text()
  expect(body).toContain('Sitemap:')
  expect(body).toContain('/sitemap.xml')
  expect(body).toContain('Disallow: /write')
})

test('el HTML SSR de un post trae meta OpenGraph y el bloque JSON-LD Article', async ({ page, request }) => {
  // Tomamos un slug real del feed para no acoplar el test al seed.
  await page.goto('/es')
  const href = await page
    .locator('#latest article a[href*="/post/"]')
    .first()
    .getAttribute('href')
  // El href lleva el prefijo de locale (/es/post/…) que añade next-intl (f56).
  expect(href).toMatch(/\/post\//)

  const res = await request.get(href as string)
  expect(res.status()).toBe(200)
  const html = await res.text()

  expect(html).toContain('property="og:type"')
  expect(html).toContain('content="article"')
  expect(html).toContain('property="og:title"')
  expect(html).toContain('application/ld+json')
  expect(html).toContain('"@type":"Article"')
})
