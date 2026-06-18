import { expect, test } from '@playwright/test'

// Feature 40 (post_visibility_unlisted): publicar como Unlisted. Reusa el
// patrón de write.spec.ts (post REAL con título único por run, re-ejecutable
// sin db:reset). Un unlisted sigue siendo published: su /post/[slug] responde
// 200, pero NO aparece en el feed de / ni en la búsqueda.

const SEED_EMAIL = 'maya.linde@gusblog.dev'
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

test('publicar como Unlisted → accesible por /post/[slug] pero NO en el feed', async ({ page, isMobile }) => {
  // El flujo usa la sidebar Story settings (radios Visibility + topic picker),
  // que es solo-desktop por el frame P9L6xs: mismo skip que write.spec.ts.
  test.skip(isMobile, 'la sidebar Story settings (Visibility) es solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E unlisted lighthouse ${runId}`
  const slug = `e2e-unlisted-lighthouse-${runId}`
  const body = [
    'The keeper of the unlisted lighthouse counts the ships that never write back.',
    'Only those who already hold the link will ever read this page.',
  ].join('\n\n')

  // ── Signin ──
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  // ── /write: título, cuerpo, topic ──
  await page.goto('/es/write')
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)
  await page.getByRole('button', { name: 'Añadir etiqueta' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()

  // ── Elegir Unlisted (radio habilitado en f40) ──
  const unlisted = page.getByRole('radio', { name: /No listada/ })
  await expect(unlisted).toBeEnabled()
  await unlisted.check()
  await expect(unlisted).toBeChecked()

  // ── Publish → /post/[slug] responde 200 (legible por link directo) ──
  // El publish es server action + escritura + redirect: bajo la carga de la
  // suite completa puede exceder el timeout por defecto, así que se amplía.
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/${slug}$`), { timeout: 15000 })
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // El acceso directo a la URL del unlisted responde 200 (no 404).
  const direct = await page.goto(`/es/post/${slug}`)
  expect(direct?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // ── NO aparece en el feed de / ──
  await page.goto('/es')
  await expect(
    page.locator('#latest article').filter({ hasText: title })
  ).toHaveCount(0)

  // ── NI en la búsqueda (no se indexa) ──
  await page.goto(`/es/search?q=${encodeURIComponent(`unlisted lighthouse ${runId}`)}`)
  await expect(page.locator('article').filter({ hasText: title })).toHaveCount(0)
})

test('publicar como Public → SÍ aparece en el feed (control de la f40)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'la sidebar Story settings (Visibility) es solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E public harbor ${runId}`
  const body = [
    'The public harbor keeps its lamps on for anyone who walks the pier at dusk.',
    'This story is meant to be found.',
  ].join('\n\n')

  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/write')
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)
  await page.getByRole('button', { name: 'Añadir etiqueta' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()

  // Public es el default: no se toca el radio.
  await expect(page.getByRole('radio', { name: /Pública/ })).toBeChecked()

  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-public-harbor-${runId}$`), { timeout: 15000 })

  await page.goto('/es')
  await expect(
    page.locator('#latest article').filter({ hasText: title }).first()
  ).toBeVisible()
})
