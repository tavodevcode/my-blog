import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

// Claps y bookmarks (feature 11), contra pnpm dev + Supabase local seedeado.
// Usuario e2e NUEVO por run (patrón f8): el tope de 50 claps por usuario
// nunca interfiere y la suite es re-ejecutable sin db:reset. Las filas que
// quedan no rompen los int tests (asserts acotados/relativos).

const E2E_PASSWORD = 'gusblog-e2e-2026'
// Artículo del seed; los asserts de claps son relativos al total que se lea.
const ARTICLE_PATH = '/post/el-rio-recuerda'

function clapButton (page: Page): Locator {
  return page.getByRole('button', { name: /^Aplaude esta historia/ })
}

// El total viaja en el nombre accesible: "Clap for this story (N claps, M yours)".
async function readClapTotal (button: Locator): Promise<number> {
  const label = await button.getAttribute('aria-label')
  const total = /\((\d+) aplausos/.exec(label ?? '')?.[1]
  if (total === undefined) throw new Error(`aria-label sin total de claps: ${label}`)
  return Number(total)
}

test('clap incrementa y bookmark persiste para un usuario autenticado', async ({ page, isMobile }) => {
  // El clap es solo-desktop por ahora (decisión f21A: la barra mobile de
  // k2AKJQ solo trae bookmark/share/ellipsis); revisable en la f22.
  test.skip(isMobile, 'el clap es solo-desktop (frame k2AKJQ); revisable en la f22')

  const email = `e2e+engagement-${Date.now()}@test.local`

  // ── Usuario nuevo por run (signup ya cubierto a fondo por auth.spec) ──
  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Clapper')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  // ── Clap: el contador visible del byline incrementa con el total REAL ──
  await page.goto(ARTICLE_PATH)
  const clap = clapButton(page)
  await expect(clap).toHaveAttribute('aria-pressed', 'false')
  const initialTotal = await readClapTotal(clap)
  // El contador visible junto al icono muestra el mismo total.
  await expect(clap.locator('..').getByText(String(initialTotal), { exact: true })).toBeVisible()

  await clap.click()
  await expect(clap).toHaveAttribute(
    'aria-label', `Aplaude esta historia (${initialTotal + 1} aplausos, 1 tuyos)`
  )
  await expect(clap).toHaveAttribute('aria-pressed', 'true')
  await expect(
    clap.locator('..').getByText(String(initialTotal + 1), { exact: true })
  ).toBeVisible()

  // Segundo clap del mismo usuario: la fila única incrementa su count.
  await clap.click()
  await expect(clap).toHaveAttribute(
    'aria-label', `Aplaude esta historia (${initialTotal + 2} aplausos, 2 tuyos)`
  )

  // ── Bookmark del byline: toggle real ──
  const bookmark = page.getByRole('button', { name: 'Guardar esta historia' })
  await expect(bookmark).toHaveAttribute('aria-pressed', 'false')
  await bookmark.click()
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true')

  // ── Reload: claps y bookmark persisten (DB, no estado de cliente) ──
  await page.reload()
  await expect(clapButton(page)).toHaveAttribute(
    'aria-label', `Aplaude esta historia (${initialTotal + 2} aplausos, 2 tuyos)`
  )
  await expect(clapButton(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Guardar esta historia' }))
    .toHaveAttribute('aria-pressed', 'true')

  // ── Signout para el tramo anónimo ──
  await page.getByRole('button', { name: 'Menú de cuenta de E2E Clapper' }).click()
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('link', { name: 'Iniciar sesión', exact: true })).toBeVisible()

  // ── Anónimo: clap y bookmark redirigen a /signin ──
  await page.goto(ARTICLE_PATH)
  await clapButton(page).click()
  await expect(page).toHaveURL('/es/signin')

  await page.goto(ARTICLE_PATH)
  await page.getByRole('button', { name: 'Guardar esta historia' }).click()
  await expect(page).toHaveURL('/es/signin')
})
