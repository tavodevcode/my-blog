import { expect, test } from '@playwright/test'

// Write Post (feature 10), contra pnpm dev + Supabase local seedeado.
// Publica posts REALES: título único por run para que la suite sea
// re-ejecutable sin db:reset (mismo criterio que los usuarios e2e de la f8;
// seed.int.test.ts está acotado a los autores del seed y no se ve afectado).

const SEED_EMAIL = 'maya.linde@gusblog.dev'
// Password compartida del seed, documentada en .env.example.
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

test('signin → /write → draft → topic → cover → publish → visible en el feed', async ({ page, isMobile }) => {
  // El editor ya es responsive (f21, frame P9L6xs), pero este flujo usa la
  // sidebar Story settings (topic picker), que es solo-desktop por diseño:
  // el frame mobile no la dibuja.
  test.skip(isMobile, 'el flujo usa la sidebar Story settings, solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E night bus bakery ${runId}`
  const body = [
    'The N47 terminates at a roundabout that smells of warm bread from four in the morning onwards.',
    'Rosa, who owns the bakery, says the first batch belongs to the drivers.',
  ].join('\n\n')

  // ── Signin con un usuario del seed ──
  await page.goto('/signin')
  await page.getByLabel('Email', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')

  // ── /write: editor con badge Draft y settings ──
  await page.goto('/write')
  await expect(page.getByText('Draft', { exact: true })).toBeVisible()
  await page.getByRole('textbox', { name: 'Title' }).fill(title)
  await page.getByRole('textbox', { name: 'Story' }).fill(body)

  // Stats reales del sidebar (el cuerpo tiene 30 palabras).
  await expect(page.getByText(/\d+ words/)).toBeVisible()

  // ── Draft: el badge refleja el guardado real ──
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText(/Draft saved/)).toBeVisible()

  // ── Topic real del seed (≥1 exigido para publicar). 'Craft' a propósito:
  // ningún int test asume su lista exacta de posts (poetry sí, ver
  // get-topic-with-posts.int.test.ts), así que la suite sigue verde sin reset.
  await page.getByRole('button', { name: 'Add tag' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()
  await expect(page.getByRole('button', { name: 'Remove tag Craft' })).toBeVisible()

  // ── Cover desde las ilustraciones de public/images (galería, f42: ahora tras
  // "Choose from library"; la dropzone principal sube un archivo propio) ──
  await page.getByRole('button', { name: 'Choose from library' }).click()
  await page.getByRole('button', { name: /^Use cover generated-/ }).first().click()
  await expect(page.getByRole('img', { name: 'Cover image' })).toBeVisible()

  // ── Publish → /post/[slug] con slug derivado del título ──
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-night-bus-bakery-${runId}$`))
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // ── El post publicado aparece en el feed de / (published_at desc) ──
  await page.goto('/')
  await expect(
    page.locator('#latest article').filter({ hasText: title }).first()
  ).toBeVisible()
})

test('usuario anónimo en /write es redirigido a /signin', async ({ page }) => {
  await page.goto('/write')
  await expect(page).toHaveURL('/signin')
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible()
})
