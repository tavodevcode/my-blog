import { expect, test } from '@playwright/test'

// Smoke del Home Feed (feature 6), contra pnpm dev + Supabase local seedeado.
// Sustituye al smoke del placeholder de bootstrap.
test('la home responde y muestra el hero con el feed real del seed', async ({ page }) => {
  await page.goto('/es')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Historias que merecen ir despacio' })
  ).toBeVisible()

  // Acceptance: al menos 3 posts visibles (cards del feed + featured, todos <article>)
  const articles = page.getByRole('article')
  await expect.poll(() => articles.count()).toBeGreaterThanOrEqual(3)

  // Las cards enlazan a /post/[slug] (la ruta llega en la f7; el link ya existe)
  const postLinks = page.locator('article a[href*="/post/"]')
  expect(await postLinks.count()).toBeGreaterThanOrEqual(3)
})

// Tabs del feed Latest/Popular/Following (feature 49). Funcionales vía
// searchParam ?feed= (SSR). La pestaña Audio ya no existe.
test('las pestañas del feed cambian el contenido vía ?feed= (anon)', async ({ page }) => {
  await page.goto('/es')

  const tabs = page.getByRole('navigation', { name: 'Pestañas del feed' })
  await expect(tabs).toBeVisible()

  // Audio se eliminó del frame.
  await expect(tabs.getByRole('link', { name: 'Audio' })).toHaveCount(0)

  // Latest es el tab activo por defecto (sin param).
  await expect(tabs.getByRole('link', { name: 'Recientes' })).toHaveAttribute('aria-current', 'page')

  // ── Popular: cambia la URL, marca Popular activo y sigue mostrando cards ──
  await tabs.getByRole('link', { name: 'Populares' }).click()
  await expect(page).toHaveURL(/\?feed=popular$/)
  await expect(
    page.getByRole('navigation', { name: 'Pestañas del feed' }).getByRole('link', { name: 'Populares' })
  ).toHaveAttribute('aria-current', 'page')
  await expect
    .poll(() => page.locator('section[aria-label="Historias"] article').count())
    .toBeGreaterThanOrEqual(1)

  // ── Following anónimo: prompt de sign-in (no revienta) ──
  await page.getByRole('navigation', { name: 'Pestañas del feed' }).getByRole('link', { name: 'Siguiendo' }).click()
  await expect(page).toHaveURL(/\?feed=following$/)
  const stories = page.locator('section[aria-label="Historias"]')
  await expect(
    stories.getByRole('heading', { name: 'Historias de autores que sigues' })
  ).toBeVisible()
  // El CTA del empty state (acotado a la sección para no chocar con el "Iniciar
  // sesión" del TopNav) lleva a /signin. Este texto es de PANTALLA (no chrome),
  // sigue en inglés hasta la f57.
  await expect(stories.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/es/signin')
})

// f51: cambiar de pestaña del feed NO debe saltar al inicio. Las tabs navegan a
// la misma ruta (`/`, solo cambia ?feed=) con scroll={false}, así que el push de
// Next conserva la posición de scroll en vez de resetearla al tope (el síntoma
// del bug es que scrollY vuelve a 0). Scrolleamos a un offset MODESTO en la
// región estable sobre el grid del feed: así el cambio de contenido del feed (de
// distinta altura entre Latest/Popular) no clampa la posición y aislamos el
// reset-to-top. Viewport-agnóstico (desktop-1440 y mobile-390).
test('cambiar de pestaña del feed conserva la posición de scroll (f51)', async ({ page }) => {
  await page.goto('/es')

  const tabs = page.getByRole('navigation', { name: 'Pestañas del feed' })
  await expect(tabs.getByRole('link', { name: 'Populares' })).toBeVisible()

  const TARGET = 300
  await page.evaluate((y) => window.scrollTo(0, y), TARGET)
  const scrollBefore = await page.evaluate(() => window.scrollY)
  expect(scrollBefore).toBeGreaterThan(0)

  // force: la tab puede quedar fuera del viewport tras el scroll; el click sin
  // auto-scroll del navegador evita que el propio click contamine la medición.
  await tabs.getByRole('link', { name: 'Populares' }).click({ force: true })
  await expect(page).toHaveURL(/\?feed=popular$/)
  await expect(
    page.getByRole('navigation', { name: 'Pestañas del feed' }).getByRole('link', { name: 'Populares' })
  ).toHaveAttribute('aria-current', 'page')

  // La posición se conserva (~TARGET), NO se resetea a 0. Sin el fix, scrollY
  // sería 0 (scroll-to-top por defecto de Next). Margen amplio por reflows.
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(TARGET - 100)
})

// Following con sesión: tras seguir a un autor del seed, sus stories aparecen en
// el tab Following. Usuario e2e nuevo por run (patrón follow.spec / engagement).
test('el feed Following muestra las stories del autor que sigo (logueado)', async ({ page }) => {
  const E2E_PASSWORD = 'gusblog-e2e-2026'
  const email = `e2e+feed-following-${Date.now()}@test.local`

  // ── Usuario nuevo + login (signup cubierto a fondo por auth.spec) ──
  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Feed Reader')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  // ── Following sin follows todavía: empty state "Nobody here yet" ──
  await page.goto('/es/?feed=following')
  await expect(page.getByRole('heading', { name: 'Aquí todavía no hay nadie' })).toBeVisible()

  // ── Seguir a un autor del seed desde su perfil ──
  await page.goto('/es/author/mayalinde')
  await page.getByRole('button', { name: 'Seguir a Maya Linde' }).click()
  await expect(page.getByRole('button', { name: 'Siguiendo a Maya Linde' })).toBeVisible()

  // ── Volver al feed Following: ahora hay stories (las de Maya Linde) ──
  await page.goto('/es/?feed=following')
  await expect(
    page.getByRole('navigation', { name: 'Pestañas del feed' }).getByRole('link', { name: 'Siguiendo' })
  ).toHaveAttribute('aria-current', 'page')
  await expect
    .poll(() => page.locator('section[aria-label="Historias"] article').count())
    .toBeGreaterThanOrEqual(1)
  // No queda el empty state.
  await expect(page.getByRole('heading', { name: 'Aquí todavía no hay nadie' })).toHaveCount(0)
})
