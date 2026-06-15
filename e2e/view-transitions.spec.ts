import { expect, test } from '@playwright/test'

// View Transitions zero-dep (feature 24): la VT envuelve la navegación soft del
// App Router sin romperla. Corre en desktop-1440 y mobile-390 (ambos projects).

test('Home → post → back: el contenido carga en cada paso (la VT no rompe la navegación)', async ({ page }) => {
  await page.goto('/')

  const firstCardLink = page.locator('#latest article a[href^="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''
  expect(title).not.toBe('')

  await firstCardLink.click()
  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/\/$|\/\?/)
  await expect(page.locator('#latest article a[href^="/post/"]').first()).toBeVisible()
})

test('navegar entre rutas del nav deja la página interactiva (sin congelarse por una VT pendiente)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el nav superior con links Authors/About vive en el chrome desktop')

  await page.goto('/')
  await page.getByRole('link', { name: 'Authors' }).click()
  await expect(page).toHaveURL(/\/authors$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.getByRole('link', { name: 'About' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('con prefers-reduced-motion: reduce la navegación es instantánea y correcta', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const firstCardLink = page.locator('#latest article a[href^="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''

  await firstCardLink.click()
  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
})
