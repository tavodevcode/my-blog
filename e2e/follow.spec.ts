import { expect, test } from '@playwright/test'

// Sistema de follows (feature 48), contra pnpm dev + Supabase local seedeado.
// Usuario e2e NUEVO por run (patrón f8/engagement): la suite es re-ejecutable
// sin db:reset y no choca con los conteos del seed.

const E2E_PASSWORD = 'gusblog-e2e-2026'

// Autor del perfil a seguir, DISTINTO por project: con fullyParallel los dos
// projects (desktop-1440 y mobile-390) corren este mismo test a la vez sobre la
// MISMA DB; el assert del conteo de followers es absoluto (before+1), así que si
// ambos siguieran al mismo autor competirían por su contador (race) y el conteo
// esperado fallaría. Cada project sigue a un autor del seed propio (ningún otro
// E2E los muta) → sin carrera. (Antes el test usaba mayalinde en ambos projects;
// quedaba enmascarado por estado acumulado en la DB, expuesto al resetear, f52.)
const PROFILE_AUTHOR: Record<string, { path: string, name: string }> = {
  'desktop-1440': { path: '/author/mayalinde', name: 'Maya Linde' },
  'mobile-390': { path: '/author/tomasrey', name: 'Tomás Rey' },
}

test('estando logueado, seguir a un autor desde su perfil persiste tras recargar', async ({ page }, testInfo) => {
  const author = PROFILE_AUTHOR[testInfo.project.name] ?? PROFILE_AUTHOR['desktop-1440']
  const email = `e2e+follow-${testInfo.project.name}-${Date.now()}@test.local`

  // ── Usuario nuevo por run (signup ya cubierto a fondo por auth.spec) ──
  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Follower')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  // ── Perfil del autor: estado inicial Follow (aún no lo sigo) ──
  await page.goto(author.path)
  const followButton = page.getByRole('button', { name: `Seguir a ${author.name}` })
  await expect(followButton).toBeVisible()
  await expect(followButton).toHaveAttribute('aria-pressed', 'false')

  // El stat de followers viaja en el header: leemos el número actual.
  const stats = page.getByText(/\d+ seguidor(es)?/)
  const before = Number(/(\d+) seguidor(es)?/.exec((await stats.textContent()) ?? '')?.[1] ?? '0')

  // ── Seguir: el botón pasa a Following (estado activo) ──
  await followButton.click()
  const followingButton = page.getByRole('button', { name: `Siguiendo a ${author.name}` })
  await expect(followingButton).toBeVisible()
  await expect(followingButton).toHaveAttribute('aria-pressed', 'true')
  await expect(followingButton).toHaveText('Siguiendo')

  // ── Reload: el estado Following persiste (DB, no estado de cliente) ──
  await page.reload()
  const afterReload = page.getByRole('button', { name: `Siguiendo a ${author.name}` })
  await expect(afterReload).toBeVisible()
  await expect(afterReload).toHaveAttribute('aria-pressed', 'true')
  // El conteo de followers (SSR) refleja la DB: +1 respecto al inicial.
  await expect(page.getByText(`${before + 1} seguidor${before + 1 === 1 ? '' : 'es'}`)).toBeVisible()

  // ── Dejar de seguir: vuelve a Follow y el conteo baja ──
  await afterReload.click()
  await expect(page.getByRole('button', { name: `Seguir a ${author.name}` })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: `Seguir a ${author.name}` })).toHaveAttribute('aria-pressed', 'false')

  // ── Signout para el tramo anónimo ──
  await page.getByRole('button', { name: 'Menú de cuenta de E2E Follower' }).click()
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('link', { name: 'Iniciar sesión', exact: true })).toBeVisible()

  // ── Anónimo: pulsar Follow redirige a /signin ──
  await page.goto(author.path)
  await page.getByRole('button', { name: `Seguir a ${author.name}` }).click()
  await expect(page).toHaveURL('/es/signin')
})

// f52: el botón Follow del directorio /authors (antes inerte) está cableado al
// mismo FollowButton/acciones de la f48. Usuario nuevo por run (no choca con el
// seed). El botón es solo-desktop (max-md:hidden), así que este flujo se salta
// en mobile-390 (el frame del directorio no dibuja Follow). Sigue a Iris Okafor,
// un autor del seed que ningún otro E2E muta, para no interferir con el test del
// perfil (que sigue a mayalinde y asserta su conteo absoluto de followers).
const DIR_AUTHOR_NAME = 'Iris Okafor'
const DIR_AUTHOR_PATH = '/author/irisokafor'

test('estando logueado, seguir a un autor desde el directorio /authors persiste tras recargar', async ({ page }, testInfo) => {
  // El Follow del directorio es solo-desktop (frame mobile xUDZJ no lo dibuja).
  test.skip(testInfo.project.name === 'mobile-390', 'El Follow del directorio es solo-desktop (max-md:hidden)')

  const email = `e2e+follow-dir-${Date.now()}@test.local`

  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Directory Follower')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  // ── Directorio: la card del autor del seed muestra Follow (no seguido aún) ──
  await page.goto('/es/authors')
  const followButton = page.getByRole('button', { name: `Seguir a ${DIR_AUTHOR_NAME}` })
  await expect(followButton).toBeVisible()
  await expect(followButton).toHaveAttribute('aria-pressed', 'false')

  // ── Seguir desde la card: pasa a Following sin navegar fuera de /authors ──
  await followButton.click()
  const followingButton = page.getByRole('button', { name: `Siguiendo a ${DIR_AUTHOR_NAME}` })
  await expect(followingButton).toBeVisible()
  await expect(followingButton).toHaveAttribute('aria-pressed', 'true')
  // El Follow va por encima del stretched link de la card: el click NO navega.
  await expect(page).toHaveURL('/es/authors')

  // ── Reload: el estado Following persiste (DB, no estado de cliente) ──
  await page.reload()
  const afterReload = page.getByRole('button', { name: `Siguiendo a ${DIR_AUTHOR_NAME}` })
  await expect(afterReload).toBeVisible()
  await expect(afterReload).toHaveAttribute('aria-pressed', 'true')

  // ── El mismo estado se refleja en el perfil del autor (mismo backend f48) ──
  await page.goto(DIR_AUTHOR_PATH)
  await expect(page.getByRole('button', { name: `Siguiendo a ${DIR_AUTHOR_NAME}` })).toHaveAttribute('aria-pressed', 'true')

  // ── Limpieza: dejar de seguir para no arrastrar estado entre runs ──
  await page.goto('/es/authors')
  await page.getByRole('button', { name: `Siguiendo a ${DIR_AUTHOR_NAME}` }).click()
  await expect(page.getByRole('button', { name: `Seguir a ${DIR_AUTHOR_NAME}` })).toBeVisible()
})
