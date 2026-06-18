import { expect, test, type Page } from '@playwright/test'

// Settings (feature 19), contra pnpm dev + Supabase local seedeado.
// Usuario e2e NUEVO por run (patrón f8/f11/f17): cada test crea el suyo con
// credenciales únicas, así la suite es re-ejecutable sin db:reset aunque el
// usuario cambie su propio username o password.

const E2E_PASSWORD = 'gusblog-e2e-2026'
// Username del seed para provocar el unique_violation (23505).
const SEED_USERNAME = 'mayalinde'

async function signUp (page: Page, name: string, email: string, password: string = E2E_PASSWORD) {
  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill(name)
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')
}

test('anónimo en /settings redirige a /signin', async ({ page }) => {
  await page.goto('/es/settings')
  await expect(page).toHaveURL('/es/signin')
})

test('editar nombre, username, bio y avatar persiste y se refleja en el nav y el perfil público; el duplicado da error inline', async ({ page, isMobile }) => {
  // El settings responsive llega en la f22.
  test.skip(isMobile, 'el settings responsive llega en la f22')

  const runTag = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`
  await signUp(page, 'E2E Settler', `e2e+settings-${runTag}@test.local`)

  // ── Entrada real desde el UserMenu del nav (decisión 8) ──
  await page.getByRole('button', { name: 'Menú de cuenta de E2E Settler' }).click()
  await page.getByRole('menuitem', { name: 'Ajustes' }).click()
  await expect(page).toHaveURL('/es/settings')
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible()

  // ── Editar los cuatro campos del acceptance ──
  const newName = 'Settler Renamed'
  const newUsername = `e2e-settler-${runTag}`
  const newBio = 'Bio escrita desde el e2e de settings.'

  await page.getByLabel('Nombre visible').fill(newName)
  await page.getByLabel('Nombre de usuario').fill(newUsername)
  await page.getByLabel('Biografía').fill(newBio)
  await page.getByRole('button', { name: 'Cambiar foto' }).click()
  await page.getByRole('button', { name: 'Usar el retrato generated-1781129325239.png' }).click()
  await page.getByRole('button', { name: 'Guardar cambios' }).click()

  // "Last saved" REAL solo tras guardar (decisión 5).
  await expect(page.getByText('Guardado ahora mismo')).toBeVisible()

  // ── El nav refleja nombre y avatar sin recargar a mano (revalidate layout) ──
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await expect(nav.getByRole('button', { name: `Menú de cuenta de ${newName}` })).toBeVisible()
  await expect(nav.getByRole('img', { name: newName })).toHaveAttribute('src', /generated-1781129325239/)

  // ── El perfil público vive en el nuevo username, con nombre, bio y avatar ──
  await page.goto(`/es/author/${newUsername}`)
  await expect(page.getByRole('heading', { level: 1, name: newName })).toBeVisible()
  await expect(page.getByText(newBio)).toBeVisible()

  // ── Persistencia real: /settings recargado muestra los valores nuevos ──
  await page.goto('/es/settings')
  await expect(page.getByLabel('Nombre visible')).toHaveValue(newName)
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue(newUsername)
  await expect(page.getByLabel('Biografía')).toHaveValue(newBio)

  // ── Username duplicado (del seed): error inline sin perder lo tecleado ──
  await page.getByLabel('Nombre de usuario').fill(SEED_USERNAME)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Ese nombre de usuario ya está en uso.')).toBeVisible()
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue(SEED_USERNAME)
  await expect(page.getByText('Guardado ahora mismo')).toBeHidden()

  // El perfil NO cambió: el username sigue siendo el del run.
  await page.goto('/es/settings')
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue(newUsername)
})

test('el cambio de password funciona: sign out y re-login con la nueva', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el settings responsive llega en la f22')

  const runTag = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`
  const email = `e2e+settings-pass-${runTag}@test.local`
  const newPassword = `nueva-${runTag}-e2e`
  await signUp(page, 'E2E Keysmith', email)

  // ── Sección Account por el menú lateral ──
  await page.goto('/es/settings')
  await page.getByRole('link', { name: 'Cuenta' }).click()
  await expect(page).toHaveURL('/es/settings?section=account')

  // Validación inline antes de tocar Supabase: passwords distintas.
  await page.getByLabel('Nueva contraseña', { exact: true }).fill(newPassword)
  await page.getByLabel('Confirma la nueva contraseña', { exact: true }).fill('otra-distinta-123')
  await page.getByRole('button', { name: 'Actualizar contraseña' }).click()
  await expect(page.getByText(/no coinciden/)).toBeVisible()

  // ── Cambio real ──
  await page.getByLabel('Nueva contraseña', { exact: true }).fill(newPassword)
  await page.getByLabel('Confirma la nueva contraseña', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: 'Actualizar contraseña' }).click()
  await expect(
    page.getByText('Contraseña actualizada: úsala la próxima vez que inicies sesión.')
  ).toBeVisible()

  // ── Sign out desde el propio menú de settings (acción real, decisión 1) ──
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page).toHaveURL('/es')
  await expect(page.getByRole('link', { name: 'Empezar', exact: true })).toBeVisible()

  // ── La password VIEJA ya no entra ──
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page.getByText(/no coinciden con nuestros registros/)).toBeVisible()

  // ── Re-login REAL con la nueva (acceptance) ──
  // Tras el error, React 19 resetea el form de signin (campos no
  // controlados): hay que volver a rellenar también el email.
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')
  await expect(
    page.getByRole('button', { name: 'Menú de cuenta de E2E Keysmith' })
  ).toBeVisible()
})
