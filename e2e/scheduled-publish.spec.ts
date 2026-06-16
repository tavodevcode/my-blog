import { expect, test } from '@playwright/test'

// Feature 41 (scheduled_publish): "Publish date" funcional. Reusa el patrón de
// write/post-visibility specs (post REAL con título único por run,
// re-ejecutable sin db:reset).
//   * Programar con fecha FUTURA → el post no aparece en el home (anon/feed).
//   * "Publish now" (sin fecha) → aparece en el home de inmediato.

const SEED_EMAIL = 'maya.linde@gusblog.dev'
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

// Formato del input datetime-local: 'YYYY-MM-DDTHH:mm' (hora local del server).
function localDatetimeValue (date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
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
  // Un año en el futuro: inequívocamente programado.
  const future = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)

  await page.goto('/signin')
  await page.getByLabel('Email', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')

  await page.goto('/write')
  await page.getByRole('textbox', { name: 'Title' }).fill(title)
  await page.getByRole('textbox', { name: 'Story' }).fill(body)
  await page.getByRole('button', { name: 'Add tag' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()

  // Elegir una fecha futura en el control "Publish date".
  await page.getByLabel('Publish date').fill(localDatetimeValue(future))

  // Publish → redirige a /post/[slug]; el DUEÑO sí ve su programado por slug.
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page).toHaveURL(new RegExp(`/post/${slug}$`), { timeout: 15000 })
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // En el home NO aparece (programado, defensa en profundidad del feed).
  await page.goto('/')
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

  await page.goto('/signin')
  await page.getByLabel('Email', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')

  await page.goto('/write')
  await page.getByRole('textbox', { name: 'Title' }).fill(title)
  await page.getByRole('textbox', { name: 'Story' }).fill(body)
  await page.getByRole('button', { name: 'Add tag' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()

  // No se toca "Publish date" → publica ya.
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-instant-beacon-${runId}$`), { timeout: 15000 })

  await page.goto('/')
  await expect(
    page.locator('#latest article').filter({ hasText: title }).first()
  ).toBeVisible()
})
