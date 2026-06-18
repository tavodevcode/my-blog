import { expect, test } from '@playwright/test'

// Dark mode (feature 27 → 30): la paleta dark oficial de Pencil se aplica por
// prefers-color-scheme (sin tema forzado) Y por data-theme (toggle + cookie).
// Corre en desktop-1440 y mobile-390 (ambos projects de Playwright).

// Luminancia relativa WCAG de un color rgb(a) computado, para distinguir
// "fondo oscuro" (dark) de "fondo claro" (light) sin acoplarse a hex exactos.
function relativeLuminance (rgb: string): number {
  const match = rgb.match(/\d+(\.\d+)?/g)
  if (match === null || match.length < 3) throw new Error(`color no parseable: ${rgb}`)
  const [r, g, b] = match.slice(0, 3).map((c) => {
    const v = Number(c) / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test.describe('dark mode (prefers-color-scheme: dark)', () => {
  test.use({ colorScheme: 'dark' })

  test('Home: el fondo es oscuro y el texto claro, sin regresión del feed', async ({ page }) => {
    await page.goto('/es')

    // El hero sigue presente (no hay regresión estructural en dark).
    await expect(
      page.getByRole('heading', { level: 1, name: 'Historias que merecen ir despacio' })
    ).toBeVisible()
    await expect.poll(() => page.getByRole('article').count()).toBeGreaterThanOrEqual(3)

    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    const fg = await page.evaluate(() => getComputedStyle(document.body).color)
    // surface-primary dark (#1c1714) es muy oscuro; text-primary dark (#f1e8dd) muy claro.
    expect(relativeLuminance(bg)).toBeLessThan(0.1)
    expect(relativeLuminance(fg)).toBeGreaterThan(0.6)
  })

  test('Article: un post carga en dark con el fondo oscuro', async ({ page }) => {
    await page.goto('/es')
    const firstCardLink = page.locator('#latest article a[href*="/post/"]').first()
    const title = (await firstCardLink.textContent())?.trim() ?? ''
    expect(title).not.toBe('')

    await firstCardLink.click()
    await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(relativeLuminance(bg)).toBeLessThan(0.1)
  })
})

test('light mode (default): el fondo permanece claro (la paleta light queda intacta)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/es')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Historias que merecen ir despacio' })
  ).toBeVisible()

  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  // surface-primary light (#f3ebe2) es muy claro.
  expect(relativeLuminance(bg)).toBeGreaterThan(0.6)
})

// rgb() exacto del surface-primary oficial dark (#1A1714) para verificar que se
// aplica la paleta de Pencil, no una derivada cualquiera.
const DARK_SURFACE_PRIMARY = 'rgb(26, 23, 20)'

test.describe('theme toggle (feature 30: data-theme + cookie)', () => {
  test('a) emulateMedia dark sin cookie → fondo dark OFICIAL de Pencil', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/es')
    // Sin cookie no se pinta data-theme: manda el @media.
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/)
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(bg).toBe(DARK_SURFACE_PRIMARY)
  })

  test('b) click en el toggle fuerza dark y PERSISTE tras reload sin flash', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/es')

    const toggle = page.getByRole('switch', { name: 'Cambiar el modo oscuro' }).first()
    await toggle.click()

    // Forzado por atributo + cookie.
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor))
      .toBe(DARK_SURFACE_PRIMARY)
    const cookies = await page.context().cookies()
    expect(cookies.find((c) => c.name === 'theme')?.value).toBe('dark')

    // Tras recargar (sistema en light), el SSR pinta data-theme=dark desde la
    // cookie → el primer byte del HTML ya es dark (sin flash claro).
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor))
      .toBe(DARK_SURFACE_PRIMARY)
  })

  test('c) forzar LIGHT con el sistema en dark se respeta', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.context().addCookies([
      { name: 'theme', value: 'light', url: 'http://localhost:3000' },
    ])
    await page.goto('/es')

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    // surface-primary light (#f3ebe2): claro pese al sistema dark.
    expect(relativeLuminance(bg)).toBeGreaterThan(0.6)
  })
})
