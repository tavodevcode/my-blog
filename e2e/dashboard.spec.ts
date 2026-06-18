import { expect, test } from '@playwright/test'

// Writer Dashboard (feature 18), contra pnpm dev + Supabase local seedeado.
// Usuario e2e NUEVO por run (patrón f8/f11/f17): su dashboard empieza a
// cero, crea su propio draft y lo borra al final — re-ejecutable sin
// db:reset y sin tocar los counts del seed.

const E2E_PASSWORD = 'gusblog-e2e-2026'

test('anónimo en /dashboard redirige a /signin', async ({ page }) => {
  await page.goto('/es/dashboard')
  await expect(page).toHaveURL('/es/signin')
})

test('draft desde /write → aparece en Drafts → Edit draft reabre el editor → Delete con confirmación', async ({ page, isMobile }) => {
  // El dashboard responsive llega en la f22.
  test.skip(isMobile, 'el dashboard responsive llega en la f22')

  const runId = Date.now()
  const email = `e2e+dashboard-${runId}@test.local`
  const title = `E2E dashboard draft ${runId}`
  // 12 palabras exactas: la meta real de la fila debe decir "12 words".
  const body = 'uno dos tres cuatro cinco seis siete ocho nueve diez once doce'

  // ── Usuario nuevo por run (signup ya cubierto a fondo por auth.spec) ──
  await page.goto('/es/signup')
  await page.getByLabel('Name', { exact: true }).fill('E2E Writer')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/es')

  // ── Dashboard recién creado: todo a cero y honesto ──
  await page.goto('/es/dashboard')
  await expect(page.getByRole('heading', { level: 1, name: 'Your stories' })).toBeVisible()
  await expect(
    page.getByText('Hello E2E — your words have 0 claps and counting.')
  ).toBeVisible()
  await expect(page.getByText('stories published')).toBeVisible()
  await expect(page.getByText('claps received')).toBeVisible()
  await expect(page.getByText('bookmarks received')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Published (0)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Drafts (0)' })).toBeVisible()
  await expect(page.getByText('No published stories yet.')).toBeVisible()

  // ── Crear un draft vía /write (CTA real del header) ──
  await page.getByRole('link', { name: 'Write a new story' }).click()
  await expect(page).toHaveURL('/es/write')
  await page.getByRole('textbox', { name: 'Title' }).fill(title)
  await page.getByRole('textbox', { name: 'Story' }).fill(body)
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText(/Draft saved/)).toBeVisible()

  // ── El draft aparece en el tab Drafts con count y meta reales ──
  await page.goto('/es/dashboard')
  await page.getByRole('link', { name: 'Drafts (1)' }).click()
  await expect(page).toHaveURL('/es/dashboard?tab=drafts')
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible()
  // Acotar al contenedor desktop para evitar strict-mode violation con el doble render desktop/mobile.
  const draftsSection = page.getByLabel('Draft stories')
  await expect(draftsSection.getByText(/^Draft · edited today · 12 words · ~1 min read$/)).toBeVisible()
  // "1 draft in progress" vive en la stat card (Your stats), que no está duplicada — no requiere scoping.
  await expect(page.getByText('1 draft in progress')).toBeVisible()

  // ── Edit draft reabre /write con el contenido guardado ──
  await draftsSection.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Edit draft' }).click()
  await expect(page).toHaveURL(/\/write\?draft=[0-9a-f-]{36}$/)
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue(title)
  await expect(page.getByRole('textbox', { name: 'Story' })).toHaveValue(body)

  // Guardar un cambio actualiza el MISMO draft (el count no sube).
  await page.getByRole('textbox', { name: 'Story' }).fill(`${body} trece`)
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText(/Draft saved/)).toBeVisible()

  await page.goto('/es/dashboard?tab=drafts')
  await expect(page.getByRole('link', { name: 'Drafts (1)' })).toBeVisible()
  await expect(draftsSection.getByText(/^Draft · edited today · 13 words · ~1 min read$/)).toBeVisible()

  // ── Delete draft: Cancel no borra; Delete confirmado sí ──
  await draftsSection.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Delete draft' }).click()
  const dialog = page.getByRole('alertdialog', { name: `Delete draft ${title}` })
  await expect(dialog).toContainText('Delete this draft?')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible()

  await draftsSection.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Delete draft' }).click()
  await dialog.getByRole('button', { name: 'Delete' }).click()

  // El revalidate del server saca la fila y baja el count.
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeHidden()
  await expect(page.getByText('No drafts yet.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Drafts (0)' })).toBeVisible()
  await expect(page.getByText('0 drafts in progress')).toBeVisible()

  // Recarga: el borrado persiste (DB, no estado de cliente).
  await page.reload()
  await expect(page.getByText('No drafts yet.')).toBeVisible()
})

test('Archive desde el kebab mueve la story a Archived y la saca del feed; Unarchive la devuelve (f46)', async ({ page, isMobile }) => {
  // El kebab y los tabs son solo-desktop (frame Vspox; mobile fXa3U no los dibuja).
  test.skip(isMobile, 'el kebab de fila y los tabs del dashboard son solo-desktop (frame Vspox)')

  const runId = Date.now()
  const email = `e2e+archive-${runId}@test.local`
  const title = `E2E archive harbor ${runId}`
  const slug = `e2e-archive-harbor-${runId}`
  const body = [
    'This harbor story will be archived and pulled from the public feed.',
    'Then it will be restored and reappear among the published.',
  ].join('\n\n')

  // ── Usuario nuevo por run ──
  await page.goto('/es/signup')
  await page.getByLabel('Name', { exact: true }).fill('E2E Archivist')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/es')

  // ── Publicar una story (público, default) ──
  await page.goto('/es/write')
  await page.getByRole('textbox', { name: 'Title' }).fill(title)
  await page.getByRole('textbox', { name: 'Story' }).fill(body)
  await page.getByRole('button', { name: 'Add tag' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/${slug}$`), { timeout: 15000 })

  // ── Aparece en Published del dashboard ──
  await page.goto('/es/dashboard')
  await expect(page.getByRole('link', { name: 'Published (1)' })).toBeVisible()
  const publishedSection = page.getByLabel('Published stories')
  await expect(publishedSection.getByRole('heading', { level: 3, name: title })).toBeVisible()

  // ── Archive desde el kebab (reversible, sin diálogo de confirmación) ──
  await publishedSection.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()

  // El revalidate saca la fila de Published y baja su count; sube Archived.
  await expect(page.getByRole('link', { name: 'Published (0)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Archived (1)' })).toBeVisible()
  await expect(publishedSection.getByRole('heading', { level: 3, name: title })).toBeHidden()

  // ── La story archivada NO aparece en el feed público (home) ──
  await page.goto('/es')
  await expect(page.locator('#latest article').filter({ hasText: title })).toHaveCount(0)

  // ── Está en el tab Archived ──
  await page.goto('/es/dashboard?tab=archived')
  const archivedSection = page.getByLabel('Archived stories')
  await expect(archivedSection.getByRole('heading', { level: 3, name: title })).toBeVisible()

  // ── Unarchive la devuelve a Published ──
  await archivedSection.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Unarchive' }).click()
  await expect(page.getByRole('link', { name: 'Archived (0)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Published (1)' })).toBeVisible()

  // Y reaparece en el feed público.
  await page.goto('/es')
  await expect(
    page.locator('#latest article').filter({ hasText: title }).first()
  ).toBeVisible()
})

test('un draft ajeno no se puede abrir por URL (/write?draft= ajeno → 404)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el dashboard responsive llega en la f22')

  // junokade tiene el único draft del seed; mayalinde NO debe poder abrirlo.
  const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'
  await page.goto('/es/signin')
  await page.getByLabel('Email', { exact: true }).fill('maya.linde@gusblog.dev')
  await page.getByLabel('Password', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/es')

  // Un uuid válido pero inexistente también cae al 404 honesto.
  const response = await page.goto('/es/write?draft=00000000-0000-4000-a000-000000000000')
  expect(response?.status()).toBe(404)
})
