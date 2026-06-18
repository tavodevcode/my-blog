import { expect, test } from '@playwright/test'

// View Transitions zero-dep (feature 24): la VT envuelve la navegación soft del
// App Router sin romperla. Corre en desktop-1440 y mobile-390 (ambos projects).

test('Home → post → back: el contenido carga en cada paso (la VT no rompe la navegación)', async ({ page }) => {
  await page.goto('/es')

  // Los hrefs llevan el prefijo de locale (/es/post/…) que añade next-intl (f56).
  const firstCardLink = page.locator('#latest article a[href*="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''
  expect(title).not.toBe('')

  await firstCardLink.click()
  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  await page.goBack()
  // La home con prefijo es /es (o /es?…).
  await expect(page).toHaveURL(/\/es$|\/es\?/)
  await expect(page.locator('#latest article a[href*="/post/"]').first()).toBeVisible()
})

test('navegar entre rutas del nav deja la página interactiva (sin congelarse por una VT pendiente)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el nav superior con links Authors/About vive en el chrome desktop')

  await page.goto('/es')
  await page.getByRole('link', { name: 'Autores' }).click()
  await expect(page).toHaveURL(/\/authors$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.getByRole('link', { name: 'Acerca de' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

// f54: navegar cross-pathname desde el TopNav debe dejar SIEMPRE la página arriba
// (scrollY 0) con el nav visible, aunque la ruta de origen estuviera scrolleada.
// El bug: con la VT, el scroll-to-top implícito de Next "a veces" llegaba tarde y
// la ruta nueva conservaba el scrollY anterior, tapando el nav. Encadenamos varias
// navegaciones para cubrir el carácter intermitente del síntoma.
test('cross-pathname desde el TopNav resetea el scroll al tope (f54)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el nav superior con links Authors/About vive en el chrome desktop')

  await page.goto('/es')

  const topNav = page.getByRole('navigation', { name: 'Principal' })
  const goAndAssertTop = async (linkName: string, urlRe: RegExp) => {
    // Scrolleamos abajo en la ruta de origen para reproducir el escenario del bug.
    await page.evaluate(() => window.scrollTo(0, 1200))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

    await topNav.getByRole('link', { name: linkName, exact: true }).click()
    await expect(page).toHaveURL(urlRe)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // La ruta nueva queda arriba (scroll 0) y el TopNav es visible.
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect(topNav).toBeInViewport()
  }

  // El chrome (links del nav) está traducido (f56); las URLs llevan prefijo /es.
  await goAndAssertTop('Autores', /\/authors$/)
  await goAndAssertTop('Acerca de', /\/about$/)
  await goAndAssertTop('Temas', /\/topics$/)
  await goAndAssertTop('Historias', /\/es$|\/es\?/)
})

test('ancla same-page (#latest en Home): sin TimeoutError y hace scroll al ancla', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => { pageErrors.push(error) })

  await page.goto('/es')

  const startReading = page.getByRole('link', { name: 'Empezar a leer' })
  await expect(startReading).toHaveAttribute('href', '#latest')
  await startReading.click()

  // El ancla #latest debe entrar en el viewport (scroll nativo del navegador).
  await expect(page.locator('#latest')).toBeInViewport()

  // Damos margen por si una VT colgada fuese a expirar (~4s) e inyectar el error.
  await page.waitForTimeout(500)
  const timeoutErrors = pageErrors.filter((error) => /TimeoutError|timeout in DOM update/i.test(error.message))
  expect(timeoutErrors, timeoutErrors.map((e) => e.message).join('\n')).toHaveLength(0)
})

test('con prefers-reduced-motion: reduce la navegación es instantánea y correcta', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/es')

  const firstCardLink = page.locator('#latest article a[href*="/post/"]').first()
  const title = (await firstCardLink.textContent())?.trim() ?? ''

  await firstCardLink.click()
  await expect(page).toHaveURL(/\/post\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
})
