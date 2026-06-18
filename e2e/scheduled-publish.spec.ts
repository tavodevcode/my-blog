import { expect, test, type Page } from '@playwright/test'

// Feature 41 (scheduled_publish) + f45 (date picker custom): "Publish date"
// funcional. Reusa el patrón de write/post-visibility specs (post REAL con
// título único por run, re-ejecutable sin db:reset).
//   * Programar con fecha FUTURA (con el picker) → el post no aparece en el home.
//   * "Publish now" (sin tocar el picker) → aparece en el home de inmediato.

const SEED_EMAIL = 'maya.linde@gusblog.dev'
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

// Programa una fecha inequívocamente futura con el date picker custom (f45):
// abre el popover desde el trigger "Publish date", avanza 12 meses (año
// siguiente → siempre futuro, sin depender del día actual) y elige el día 15
// (existe en todo mes), luego confirma con "Set date". La hora queda en el
// default 09:00 del componente.
async function scheduleFutureDate (page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Fecha de publicación' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  for (let i = 0; i < 12; i++) {
    await dialog.getByRole('button', { name: 'Mes siguiente' }).click()
  }
  await dialog.getByRole('grid').getByRole('button', { name: /^15 / }).click()
  await dialog.getByRole('button', { name: 'Fijar fecha' }).click()
  // Confirmado: el popover se cierra y el trigger pasa a "Scheduled for later".
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Programada para más tarde')).toBeVisible()
}

test('programar con fecha futura → NO aparece en el home (anon)', async ({ page, isMobile }) => {
  // La sidebar Story settings (Publish date + topic picker) es solo-desktop
  // por el frame P9L6xs: mismo skip que write/post-visibility specs.
  test.skip(isMobile, 'la sidebar Story settings (Publish date) es solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E scheduled comet ${runId}`
  const slug = `e2e-scheduled-comet-${runId}`
  const body = [
    'The comet is scheduled to pass long after this sentence is written.',
    'No reader should see this story until its appointed hour.',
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

  // Programar una fecha futura con el date picker custom (f45).
  await scheduleFutureDate(page)

  // Publish → redirige a /post/[slug]; el DUEÑO sí ve su programado por slug.
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/${slug}$`), { timeout: 15000 })
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // En el home NO aparece (programado, defensa en profundidad del feed).
  await page.goto('/es')
  await expect(
    page.locator('#latest article').filter({ hasText: title })
  ).toHaveCount(0)
})

test('"Publish now" (sin fecha) → SÍ aparece en el home de inmediato', async ({ page, isMobile }) => {
  test.skip(isMobile, 'la sidebar Story settings (Publish date) es solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E instant beacon ${runId}`
  const body = [
    'The beacon lights the moment the switch is thrown, with no date to wait for.',
    'This story is meant to be found right away.',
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

  // No se toca "Publish date" → publica ya.
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-instant-beacon-${runId}$`), { timeout: 15000 })

  await page.goto('/es')
  await expect(
    page.locator('#latest article').filter({ hasText: title }).first()
  ).toBeVisible()
})
