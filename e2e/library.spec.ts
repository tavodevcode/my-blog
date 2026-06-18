import { expect, test } from '@playwright/test'

// Your Library (feature 17), contra pnpm dev + Supabase local seedeado.
// Usuario e2e NUEVO por run (patrón f8/f11): su biblioteca empieza vacía y
// la suite es re-ejecutable sin db:reset (al final queda sin bookmarks).

const E2E_PASSWORD = 'gusblog-e2e-2026'
// Artículo del seed (published): se guarda desde su byline (f11).
const ARTICLE_PATH = '/post/el-rio-recuerda'
const ARTICLE_TITLE = 'El río recuerda'

test('anónimo en /library redirige a /signin', async ({ page }) => {
  await page.goto('/es/library')
  await expect(page).toHaveURL('/es/signin')
})

test('bookmark desde un artículo aparece en /library y al quitarlo vuelve el estado vacío', async ({ page, isMobile }) => {
  // La biblioteca responsive llega en la f22.
  test.skip(isMobile, 'la biblioteca responsive llega en la f22')

  const email = `e2e+library-${Date.now()}@test.local`

  // ── Usuario nuevo por run (signup ya cubierto a fondo por auth.spec) ──
  await page.goto('/es/signup')
  await page.getByLabel('Name', { exact: true }).fill('E2E Librarian')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/es')

  // ── /library recién creado: estado vacío del diseño ──
  await page.goto('/es/library')
  await expect(page.getByRole('heading', { level: 1, name: 'Your library' })).toBeVisible()
  await expect(page.getByText('No stories saved yet')).toBeVisible()
  await expect(page.getByText('Tap the bookmark on any story to add it here.')).toBeVisible()

  // ── Bookmark desde el artículo (byline de la f11) ──
  await page.goto(ARTICLE_PATH)
  const bylineBookmark = page.getByRole('button', { name: 'Bookmark this story' })
  await expect(bylineBookmark).toHaveAttribute('aria-pressed', 'false')
  await bylineBookmark.click()
  await expect(bylineBookmark).toHaveAttribute('aria-pressed', 'true')

  // ── Aparece en /library: card + count real + meta "Saved today" ──
  await page.goto('/es/library')
  await expect(
    page.getByRole('heading', { level: 3, name: ARTICLE_TITLE })
  ).toBeVisible()
  // Acotar al contenedor de Saved stories para evitar strict-mode violation con el doble render desktop/mobile.
  await expect(
    page.getByLabel('Saved stories').getByText(/^1 story saved · about \d+ minutes? of reading$/)
  ).toBeVisible()
  await expect(page.getByText('Saved today')).toBeVisible()

  const cardBookmark = page.getByRole('button', { name: `Bookmark ${ARTICLE_TITLE}` })
  await expect(cardBookmark).toHaveAttribute('aria-pressed', 'true')

  // ── Quitar el bookmark desde la card: el revalidate saca la story ──
  await cardBookmark.click()
  await expect(page.getByText('No stories saved yet')).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: ARTICLE_TITLE })).toBeHidden()

  // Recarga: el vacío persiste (DB, no estado de cliente).
  await page.reload()
  await expect(page.getByText('No stories saved yet')).toBeVisible()
})
