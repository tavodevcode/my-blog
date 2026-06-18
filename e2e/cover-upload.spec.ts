import { expect, test } from '@playwright/test'

// Feature 42 (cover_image_upload): subir un cover propio a Supabase Storage
// desde /write (browse vía setInputFiles), verlo como cover, publicar y
// comprobar que el cover (URL pública de Storage, no /images/…) se renderiza en
// /post/[slug]. Contra pnpm dev + Supabase local seedeado. Título único por run
// para que la suite sea re-ejecutable sin db:reset (mismo criterio que write.spec).

const SEED_EMAIL = 'maya.linde@gusblog.dev'
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

// PNG 1x1 válido en memoria: no necesita un fichero en disco.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

test('subir un cover propio a Storage → cover en el editor → publish → cover de storage en el artículo', async ({ page, isMobile }) => {
  // El flujo usa la sidebar Story settings (topic picker), solo-desktop por el
  // frame P9L6xs — igual que write.spec.
  test.skip(isMobile, 'el flujo usa la sidebar Story settings, solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E storage cover ${runId}`
  const body = [
    'A short story whose cover lives in Supabase Storage rather than the bundled gallery.',
    'The N47 still terminates at the bakery roundabout.',
  ].join('\n\n')

  // ── Signin con un usuario del seed ──
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  // ── /write: subir el cover propio vía el input file (browse) ──
  await page.goto('/es/write')
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)

  await page.getByLabel('Subir una imagen de portada').setInputFiles({
    name: 'my-cover.png',
    mimeType: 'image/png',
    buffer: PNG_1X1,
  })

  // El upload termina y el cover elegido aparece como imagen, servido desde la
  // URL pública de Storage (no de /images/…).
  const cover = page.getByRole('img', { name: 'Imagen de portada' })
  await expect(cover).toBeVisible({ timeout: 15000 })
  const coverSrc = await cover.getAttribute('src')
  // next/image reescribe el src a /_next/image?url=…; la URL original va dentro.
  expect(decodeURIComponent(coverSrc ?? '')).toContain('/storage/v1/object/public/covers/')
  // Path único del objeto subido en este run (carpeta del autor + nombre).
  const objectPath = decodeURIComponent(coverSrc ?? '').match(/\/public\/covers\/[^&"]+/)?.[0]
  expect(objectPath).toBeTruthy()

  // ── Topic real del seed (≥1 exigido para publicar) ──
  await page.getByRole('button', { name: 'Añadir etiqueta' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()
  await expect(page.getByRole('button', { name: 'Quitar la etiqueta Craft' })).toBeVisible()

  // ── Feature 43: el cover debe CARGAR de verdad, no solo estar en el DOM.
  // Antes (con dangerouslyAllowLocalIP=false) next/image devolvía 400 '"url"
  // parameter is not allowed' para el host local de Storage (anti-SSRF de Next
  // 16), así que el <img> quedaba roto pero presente — por eso el e2e de la f42
  // no lo detectó. Escuchamos la respuesta del optimizador (/_next/image?url=…)
  // del objeto subido en este run DURANTE la navegación a /post/[slug] y
  // exigimos que sea 200. Lo enganchamos ANTES del Publish (que navega) para no
  // perder la respuesta; el path único del objeto descarta covers de otras runs
  // en los "related posts". ──
  const encodedObjectPath = encodeURIComponent(objectPath ?? '__none__')
  const coverOptimizerResponse = page.waitForResponse(
    res => res.url().includes('/_next/image') &&
      decodeURIComponent(res.url()).includes(objectPath ?? '__none__'),
    { timeout: 15000 }
  )

  // ── Publish → /post/[slug] ──
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-storage-cover-${runId}$`))
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // ── El cover del artículo es exactamente la imagen subida a Storage en este
  // run. El hero es decorativo (alt=''), así que se localiza por el path EXACTO
  // del objeto (carpeta del autor + nombre único), inmune a covers de otras runs
  // que aparezcan en los "related posts". ──
  const articleCover = page.locator(`img[src*="${encodedObjectPath}"]`).first()
  await expect(articleCover).toBeVisible()
  expect(await articleCover.getAttribute('src')).toContain('/_next/image')

  // El optimizador aceptó la URL local de Storage y devolvió la imagen (200).
  // Con el bug de la f42 esto sería 400 y el test fallaría aquí.
  const optimizerResponse = await coverOptimizerResponse
  expect(optimizerResponse.status()).toBe(200)
})

test('arrastrar un archivo no soportado (gif) muestra error y no sube nada', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el flujo de la dropzone se prueba en desktop')

  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/write')

  // El input file está limitado a accept=image/png,jpeg,webp; un drop de gif lo
  // saltaría y la validación pura lo rechaza con un mensaje claro. Lo probamos
  // directamente con el helper de validación a través del input forzando el gif
  // por setInputFiles (browse) y comprobando el error inline.
  await page.getByLabel('Subir una imagen de portada').setInputFiles({
    name: 'animation.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('GIF89a', 'ascii'),
  })

  // Scoped al alert del picker (Next monta otro role=alert vacío, el route
  // announcer): se localiza por el texto del mensaje de validación.
  await expect(page.getByText(/Usa una imagen PNG, JPEG o WebP/)).toBeVisible()
  await expect(page.getByRole('img', { name: 'Imagen de portada' })).toHaveCount(0)
})
