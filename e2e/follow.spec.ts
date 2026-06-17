import { expect, test } from '@playwright/test'

// Sistema de follows (feature 48), contra pnpm dev + Supabase local seedeado.
// Usuario e2e NUEVO por run (patrón f8/engagement): la suite es re-ejecutable
// sin db:reset y no choca con los conteos del seed. El follow al autor del seed
// (mayalinde) solo suma 1 follower temporal; los asserts del perfil de otros
// E2E son relativos, así que no interfiere.

const E2E_PASSWORD = 'gusblog-e2e-2026'
// Autor del seed cuyo perfil seguimos.
const AUTHOR_PATH = '/author/mayalinde'

test('estando logueado, seguir a un autor desde su perfil persiste tras recargar', async ({ page }) => {
  const email = `e2e+follow-${Date.now()}@test.local`

  // ── Usuario nuevo por run (signup ya cubierto a fondo por auth.spec) ──
  await page.goto('/signup')
  await page.getByLabel('Name', { exact: true }).fill('E2E Follower')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/')

  // ── Perfil del autor: estado inicial Follow (aún no lo sigo) ──
  await page.goto(AUTHOR_PATH)
  const followButton = page.getByRole('button', { name: 'Follow Maya Linde' })
  await expect(followButton).toBeVisible()
  await expect(followButton).toHaveAttribute('aria-pressed', 'false')

  // El stat de followers viaja en el header: leemos el número actual.
  const stats = page.getByText(/\d+ followers?/)
  const before = Number(/(\d+) followers?/.exec((await stats.textContent()) ?? '')?.[1] ?? '0')

  // ── Seguir: el botón pasa a Following (estado activo) ──
  await followButton.click()
  const followingButton = page.getByRole('button', { name: 'Following Maya Linde' })
  await expect(followingButton).toBeVisible()
  await expect(followingButton).toHaveAttribute('aria-pressed', 'true')
  await expect(followingButton).toHaveText('Following')

  // ── Reload: el estado Following persiste (DB, no estado de cliente) ──
  await page.reload()
  const afterReload = page.getByRole('button', { name: 'Following Maya Linde' })
  await expect(afterReload).toBeVisible()
  await expect(afterReload).toHaveAttribute('aria-pressed', 'true')
  // El conteo de followers (SSR) refleja la DB: +1 respecto al inicial.
  await expect(page.getByText(`${before + 1} follower${before + 1 === 1 ? '' : 's'}`)).toBeVisible()

  // ── Dejar de seguir: vuelve a Follow y el conteo baja ──
  await afterReload.click()
  await expect(page.getByRole('button', { name: 'Follow Maya Linde' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Follow Maya Linde' })).toHaveAttribute('aria-pressed', 'false')

  // ── Signout para el tramo anónimo ──
  await page.getByRole('button', { name: 'Account menu for E2E Follower' }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()

  // ── Anónimo: pulsar Follow redirige a /signin ──
  await page.goto(AUTHOR_PATH)
  await page.getByRole('button', { name: 'Follow Maya Linde' }).click()
  await expect(page).toHaveURL('/signin')
})
