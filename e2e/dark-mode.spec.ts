import { expect, test } from '@playwright/test'

// Dark mode automático (feature 27): con prefers-color-scheme: dark el SO
// activa la segunda paleta de tokens (bloque @media de globals.css). Sin toggle.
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
    await page.goto('/')

    // El hero sigue presente (no hay regresión estructural en dark).
    await expect(
      page.getByRole('heading', { level: 1, name: 'Stories worth slowing down for' })
    ).toBeVisible()
    await expect.poll(() => page.getByRole('article').count()).toBeGreaterThanOrEqual(3)

    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    const fg = await page.evaluate(() => getComputedStyle(document.body).color)
    // surface-primary dark (#1c1714) es muy oscuro; text-primary dark (#f1e8dd) muy claro.
    expect(relativeLuminance(bg)).toBeLessThan(0.1)
    expect(relativeLuminance(fg)).toBeGreaterThan(0.6)
  })

  test('Article: un post carga en dark con el fondo oscuro', async ({ page }) => {
    await page.goto('/')
    const firstCardLink = page.locator('#latest article a[href^="/post/"]').first()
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
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Stories worth slowing down for' })
  ).toBeVisible()

  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  // surface-primary light (#f3ebe2) es muy claro.
  expect(relativeLuminance(bg)).toBeGreaterThan(0.6)
})
