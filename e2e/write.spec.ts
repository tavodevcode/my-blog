import type { ConsoleMessage, Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

// Write Post (feature 10), contra pnpm dev + Supabase local seedeado.
// Publica posts REALES: título único por run para que la suite sea
// re-ejecutable sin db:reset (mismo criterio que los usuarios e2e de la f8;
// seed.int.test.ts está acotado a los autores del seed y no se ve afectado).

const SEED_EMAIL = 'maya.linde@gusblog.dev'
// Password compartida del seed, documentada en .env.example.
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

// f50: el editor mete UserMenu (que usa <form action={signOut}>) en la Editor
// Bar. Si la barra quedase dentro del <form action={publishAction}> habría
// <form> anidado → React lo reporta como Console Error de hidratación. Este
// helper recolecta los mensajes que delatan esa regresión (console.error y
// pageerror) para afirmar que NO aparecen. El patrón del listener sigue al guard
// de pageerror de view-transitions.spec.ts (f29).
const NESTED_FORM_PATTERN = /<form> cannot be a descendant of <form>|cannot be a descendant of <form>|hydrat/i

function collectHydrationErrors (page: Page): string[] {
  const errors: string[] = []
  const onConsole = (message: ConsoleMessage): void => {
    if (message.type() === 'error' && NESTED_FORM_PATTERN.test(message.text())) {
      errors.push(message.text())
    }
  }
  const onPageError = (error: Error): void => {
    if (NESTED_FORM_PATTERN.test(error.message)) errors.push(error.message)
  }
  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  return errors
}

test('signin → /write → draft → topic → cover → publish → visible en el feed', async ({ page, isMobile }) => {
  // El editor ya es responsive (f21, frame P9L6xs), pero este flujo usa la
  // sidebar Story settings (topic picker), que es solo-desktop por diseño:
  // el frame mobile no la dibuja.
  test.skip(isMobile, 'el flujo usa la sidebar Story settings, solo-desktop por el frame P9L6xs')

  // Guard f50: el flujo de publicar real no debe emitir el error de hidratación
  // de <form> anidado en ningún punto (carga + interacción).
  const hydrationErrors = collectHydrationErrors(page)

  const runId = Date.now()
  const title = `E2E night bus bakery ${runId}`
  const body = [
    'The N47 terminates at a roundabout that smells of warm bread from four in the morning onwards.',
    'Rosa, who owns the bakery, says the first batch belongs to the drivers.',
  ].join('\n\n')

  // ── Signin con un usuario del seed ──
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  // ── /write: editor con badge Draft y settings ──
  await page.goto('/es/write')
  await expect(page.getByText('Borrador', { exact: true })).toBeVisible()
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)

  // Stats reales del sidebar (el cuerpo tiene 30 palabras).
  await expect(page.getByText(/\d+ palabras/)).toBeVisible()

  // ── Draft: el badge refleja el guardado real ──
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page.getByText(/Borrador guardado/)).toBeVisible()

  // ── Topic real del seed (≥1 exigido para publicar). 'Craft' a propósito:
  // ningún int test asume su lista exacta de posts (poetry sí, ver
  // get-topic-with-posts.int.test.ts), así que la suite sigue verde sin reset.
  await page.getByRole('button', { name: 'Añadir etiqueta' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()
  await expect(page.getByRole('button', { name: 'Quitar la etiqueta Craft' })).toBeVisible()

  // ── Cover desde las ilustraciones de public/images (galería, f42: ahora tras
  // "Choose from library"; la dropzone principal sube un archivo propio) ──
  await page.getByRole('button', { name: 'Elegir de la biblioteca' }).click()
  await page.getByRole('button', { name: /^Usar la portada generated-/ }).first().click()
  await expect(page.getByRole('img', { name: 'Imagen de portada' })).toBeVisible()

  // ── Publish → /post/[slug] con slug derivado del título ──
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-night-bus-bakery-${runId}$`))
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // ── El post publicado aparece en el feed de / (published_at desc) ──
  await page.goto('/es')
  await expect(
    page.locator('#latest article').filter({ hasText: title }).first()
  ).toBeVisible()

  // El flujo completo no produjo el error de <form> anidado (f50).
  expect(hydrationErrors, hydrationErrors.join('\n')).toHaveLength(0)
})

test('modo Preview (f44): escribir con formato → Preview coincide → publicar → /post coincide', async ({ page, isMobile }) => {
  // Reusa la sidebar Story settings (topic picker), solo-desktop por el frame
  // P9L6xs; el toggle Write|Preview sí existe en mobile, pero el flujo de
  // publicado de este spec necesita elegir un topic.
  test.skip(isMobile, 'el flujo usa la sidebar Story settings, solo-desktop por el frame P9L6xs')

  const runId = Date.now()
  const title = `E2E preview lighthouse ${runId}`
  // Cuerpo con formato markdown: negrita, cita y lista. El preview debe
  // renderizarlo como el artículo (MarkdownContent, f39).
  const body = [
    'The keeper logs the weather every **four hours**, day and night.',
    '> Attention is not a talent. It is a shift you agree to keep.',
    '- Wind northwest, force four',
    '- Two trawlers southbound',
  ].join('\n')

  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/write')
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Historia' }).fill(body)

  // ── Preview: el cuerpo se ve renderizado, no como markdown crudo ──
  await page.getByRole('tab', { name: 'Vista previa' }).click()
  const preview = page.getByLabel('Vista previa de la historia')
  await expect(preview.getByRole('heading', { level: 1, name: title })).toBeVisible()
  // La negrita es un <strong> real (no quedan los asteriscos en el texto).
  await expect(preview.locator('strong', { hasText: 'four hours' })).toBeVisible()
  await expect(preview.locator('blockquote')).toContainText('Attention is not a talent')
  await expect(preview.locator('li').first()).toContainText('Wind northwest')
  await expect(preview.getByText('**four hours**')).toHaveCount(0)

  // ── Topic (≥1 para publicar; sidebar sigue visible en preview en desktop) ──
  await page.getByRole('button', { name: 'Añadir etiqueta' }).click()
  await page.getByRole('menuitem', { name: 'Craft' }).click()

  // ── Publish desde preview → /post/[slug]; el render del artículo coincide ──
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/post/e2e-preview-lighthouse-${runId}$`))
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  // El mismo formato que mostró el preview aparece en el artículo publicado.
  await expect(page.locator('article strong', { hasText: 'four hours' })).toBeVisible()
  await expect(page.locator('article blockquote')).toContainText('Attention is not a talent')
})

test('usuario anónimo en /write es redirigido a /signin', async ({ page }) => {
  await page.goto('/es/write')
  await expect(page).toHaveURL('/es/signin')
  await expect(page.getByRole('heading', { level: 1, name: 'Bienvenida de nuevo' })).toBeVisible()
})

test('f50: /write no emite el Console Error de <form> anidado al cargar ni al abrir el UserMenu', async ({ page, isMobile }) => {
  // El UserMenu (con su <form action={signOut}>) es solo-desktop en el editor; en
  // mobile el acceso al dashboard lo cubre la X. La regresión f47 (form anidado)
  // se reproducía en desktop, así que el guard se centra ahí.
  test.skip(isMobile, 'el UserMenu del editor es solo-desktop (frame P9L6xs); en mobile la salida es la X')

  const hydrationErrors = collectHydrationErrors(page)

  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(SEED_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).toHaveURL('/es')

  await page.goto('/es/write')
  // El editor cargó e hidrató: el título es interactivo.
  await expect(page.getByRole('textbox', { name: 'Título' })).toBeVisible()

  // Abrir el UserMenu monta su <form action={signOut}> (la pieza que antes
  // anidaba). Debe quedar fuera del form de publicar, sin error.
  await page.getByRole('button', { name: /^Menú de cuenta de / }).click()
  await expect(page.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeVisible()
  // El editor sigue teniendo un único <form> propio (el de publicar) + el del
  // Sign out, NO anidados: el de Sign out no es descendiente del de publicar.
  const signOutNestedInPublishForm = page.locator('form[aria-label="Escribir una historia"] form')
  await expect(signOutNestedInPublishForm).toHaveCount(0)

  // Alternar a Preview y volver tampoco reintroduce el error (re-render del árbol).
  await page.getByRole('tab', { name: 'Vista previa' }).click()
  await page.getByRole('tab', { name: 'Escribir' }).click()

  // Margen para que cualquier console.error de hidratación tardío se registre.
  await page.waitForTimeout(300)
  expect(hydrationErrors, hydrationErrors.join('\n')).toHaveLength(0)
})
