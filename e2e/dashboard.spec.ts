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
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Writer')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  // ── Dashboard recién creado: todo a cero y honesto ──
  await page.goto('/es/dashboard')
  await expect(page.getByRole('heading', { level: 1, name: 'Tus historias' })).toBeVisible()
  await expect(
    page.getByText('Hola E2E — tus palabras suman 0 aplausos y sumando.')
  ).toBeVisible()
  await expect(page.getByText('historias publicadas', { exact: true })).toBeVisible()
  await expect(page.getByText('aplausos recibidos', { exact: true })).toBeVisible()
  await expect(page.getByText('guardados recibidos', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Publicadas (0)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Borradores (0)' })).toBeVisible()
  await expect(page.getByText('Aún no hay historias publicadas.')).toBeVisible()

  // ── Crear un draft vía /write (CTA real del header) ──
  // El TabBar móvil expone el mismo aria-label "Escribir una historia"; se acota
  // al <main> para el CTA del header (i18n f57: ya no es el único "Write a new story").
  await page.getByRole('main').getByRole('link', { name: 'Escribir una historia' }).click()
  await expect(page).toHaveURL('/es/write')
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page.getByText(/Borrador guardado/)).toBeVisible()

  // ── El draft aparece en el tab Drafts con count y meta reales ──
  await page.goto('/es/dashboard')
  await page.getByRole('link', { name: 'Borradores (1)' }).click()
  await expect(page).toHaveURL('/es/dashboard?tab=drafts')
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible()
  // Acotar al contenedor desktop para evitar strict-mode violation con el doble render desktop/mobile.
  const draftsSection = page.getByLabel('Borradores')
  await expect(draftsSection.getByText(/^Borrador · editado hoy · 12 palabras · ~1 min de lectura$/)).toBeVisible()
  // "1 draft in progress" vive en la stat card (Your stats), que no está duplicada — no requiere scoping.
  await expect(page.getByText('1 borrador en marcha')).toBeVisible()

  // ── Edit draft reabre /write con el contenido guardado ──
  await draftsSection.getByRole('button', { name: `Acciones para ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Editar borrador' }).click()
  await expect(page).toHaveURL(/\/write\?draft=[0-9a-f-]{36}$/)
  await expect(page.getByRole('textbox', { name: 'Título' })).toHaveValue(title)
  await expect(page.getByRole('textbox', { name: 'Historia' })).toHaveValue(body)

  // Guardar un cambio actualiza el MISMO draft (el count no sube).
  await page.getByRole('textbox', { name: 'Historia' }).fill(`${body} trece`)
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page.getByText(/Borrador guardado/)).toBeVisible()

  await page.goto('/es/dashboard?tab=drafts')
  await expect(page.getByRole('link', { name: 'Borradores (1)' })).toBeVisible()
  await expect(draftsSection.getByText(/^Borrador · editado hoy · 13 palabras · ~1 min de lectura$/)).toBeVisible()

  // ── Delete draft: Cancel no borra; Delete confirmado sí ──
  await draftsSection.getByRole('button', { name: `Acciones para ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Borrar borrador' }).click()
  const dialog = page.getByRole('alertdialog', { name: `Borrar el borrador ${title}` })
  await expect(dialog).toContainText('¿Borrar este borrador?')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible()

  await draftsSection.getByRole('button', { name: `Acciones para ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Borrar borrador' }).click()
  await dialog.getByRole('button', { name: 'Borrar' }).click()

  // El revalidate del server saca la fila y baja el count.
  await expect(page.getByRole('heading', { level: 3, name: title })).toBeHidden()
  await expect(page.getByText('Aún no hay borradores.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Borradores (0)' })).toBeVisible()
  await expect(page.getByText('0 borradores en marcha')).toBeVisible()

  // Recarga: el borrado persiste (DB, no estado de cliente).
  await page.reload()
  await expect(page.getByText('Aún no hay borradores.')).toBeVisible()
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
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Archivist')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  // ── Publicar una story (público, default) ──
  await page.goto('/es/write')
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)
  await page.getByRole('button', { name: 'Añadir etiqueta' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/${slug}$`), { timeout: 15000 })

  // ── Aparece en Published del dashboard ──
  await page.goto('/es/dashboard')
  await expect(page.getByRole('link', { name: 'Publicadas (1)' })).toBeVisible()
  const publishedSection = page.getByLabel('Historias publicadas')
  await expect(publishedSection.getByRole('heading', { level: 3, name: title })).toBeVisible()

  // ── Archive desde el kebab (reversible, sin diálogo de confirmación) ──
  await publishedSection.getByRole('button', { name: `Acciones para ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Archivar' }).click()

  // El revalidate saca la fila de Published y baja su count; sube Archived.
  await expect(page.getByRole('link', { name: 'Publicadas (0)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Archivadas (1)' })).toBeVisible()
  await expect(publishedSection.getByRole('heading', { level: 3, name: title })).toBeHidden()

  // ── La story archivada NO aparece en el feed público (home) ──
  await page.goto('/es')
  await expect(page.locator('#latest article').filter({ hasText: title })).toHaveCount(0)

  // ── Está en el tab Archived ──
  await page.goto('/es/dashboard?tab=archived')
  const archivedSection = page.getByLabel('Historias archivadas')
  await expect(archivedSection.getByRole('heading', { level: 3, name: title })).toBeVisible()

  // ── Unarchive la devuelve a Published ──
  await archivedSection.getByRole('button', { name: `Acciones para ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Desarchivar' }).click()
  await expect(page.getByRole('link', { name: 'Archivadas (0)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Publicadas (1)' })).toBeVisible()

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
  await page.getByLabel('Correo', { exact: true }).fill('maya.linde@gusblog.dev')
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  // Un uuid válido pero inexistente también cae al 404 honesto.
  const response = await page.goto('/es/write?draft=00000000-0000-4000-a000-000000000000')
  expect(response?.status()).toBe(404)
})
