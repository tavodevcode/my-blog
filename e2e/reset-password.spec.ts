import { expect, test, type APIRequestContext } from '@playwright/test'

// Reset password (feature 9), contra pnpm dev + Supabase local. El correo de
// recovery se captura en Mailpit y se lee vía su API REST. Emails únicos por
// run + filtrado por destinatario: la suite es re-ejecutable sin db:reset y
// sin chocar con los correos de otros tests.

const MAILPIT_API = 'http://127.0.0.1:54324/api/v1'
const OLD_PASSWORD = 'gusblog-e2e-vieja-9'
const NEW_PASSWORD = 'gusblog-e2e-nueva-9'

// Espera el correo de recovery en Mailpit y devuelve el link de verificación
// (ConfirmationURL → /auth/v1/verify…). Poll con deadline, no sleep fijo:
// Mailpit puede tardar unos segundos en recibir el correo de Supabase.
async function waitForResetLink (request: APIRequestContext, email: string): Promise<string> {
  const deadline = Date.now() + 30_000

  while (Date.now() < deadline) {
    const search = await request.get(
      `${MAILPIT_API}/search?query=${encodeURIComponent(`to:${email}`)}`
    )
    if (search.ok()) {
      const { messages } = await search.json() as { messages: Array<{ ID: string }> }
      if (messages.length > 0) {
        const detail = await request.get(`${MAILPIT_API}/message/${messages[0].ID}`)
        const { Text: text } = await detail.json() as { Text: string }
        const match = text.match(/https?:\/\/\S+\/auth\/v1\/verify\S+/)
        if (match !== null) return match[0]
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  throw new Error(`No llegó el correo de reset para ${email} a Mailpit en 30s`)
}

test('flujo completo: solicitud → Mailpit → nueva password → signin', async ({ page, request, isMobile }) => {
  // Las pantallas auth ya son responsive (f21), pero este flujo asserta el
  // nav DESKTOP tras el signout ('Sign in' exact chocaría además con el
  // icono homónimo del MobileNav en strict mode). Cobertura mobile de las
  // pantallas auth: e2e/mobile-core.spec.ts.
  test.skip(isMobile, 'asserts del nav desktop; auth mobile en e2e/mobile-core.spec.ts')

  const email = `e2e-reset+${Date.now()}@test.local`
  const accountMenu = page.getByRole('button', { name: 'Menú de cuenta de E2E Reset' })

  // ── Usuario e2e propio del test (autoconfirm local: sin correo de signup) ──
  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Reset')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(OLD_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')
  await expect(accountMenu).toBeVisible()

  // El flujo real empieza sin sesión ("olvidé mi password").
  await accountMenu.click()
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('link', { name: 'Iniciar sesión', exact: true })).toBeVisible()

  // ── /signin → Forgot your password? → /reset-password ──
  await page.goto('/es/signin')
  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click()
  await expect(page).toHaveURL('/es/reset-password')
  await expect(page.getByRole('heading', { level: 1, name: 'Restablece tu contraseña' })).toBeVisible()

  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByRole('button', { name: 'Enviar enlace de restablecimiento' }).click()

  // ── /check-email con el email real del solicitante ──
  await expect(page).toHaveURL(`/es/check-email?email=${encodeURIComponent(email)}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Revisa tu bandeja' })).toBeVisible()
  await expect(page.getByText(`Enviamos un enlace de restablecimiento a ${email}.`)).toBeVisible()

  // ── El correo aparece en Mailpit; su link abre la sesión de recovery ──
  const resetLink = await waitForResetLink(request, email)
  await page.goto(resetLink)

  // verify → /new-password?code= → /auth/recovery (exchange) → /new-password limpia.
  await expect(page).toHaveURL('/es/new-password')
  await expect(page.getByRole('heading', { level: 1, name: 'Elige una contraseña nueva' })).toBeVisible()

  // ── Cambiar la password (≥8 y coincidencia) deja la sesión iniciada ──
  await page.getByLabel('Nueva contraseña', { exact: true }).fill(NEW_PASSWORD)
  await page.getByLabel('Repite la nueva contraseña', { exact: true }).fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Guardar nueva contraseña' }).click()

  await expect(page).toHaveURL('/es')
  await expect(accountMenu).toBeVisible()

  // ── Signout y signin con la NUEVA password ──
  await accountMenu.click()
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('link', { name: 'Iniciar sesión', exact: true })).toBeVisible()

  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  await expect(page).toHaveURL('/es')
  await expect(accountMenu).toBeVisible()
})

test('/new-password sin sesión de recovery muestra el estado honesto', async ({ page }) => {
  await page.goto('/es/new-password')
  await expect(page.getByText(/enlace de restablecimiento caducó o ya se usó/)).toBeVisible()
  const cta = page.getByRole('link', { name: 'Pedir un enlace nuevo' })
  await expect(cta).toBeVisible()
  await expect(cta).toHaveAttribute('href', '/es/reset-password')
})
