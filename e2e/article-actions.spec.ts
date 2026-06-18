import { expect, test } from '@playwright/test'

// Acciones de compartir del lector de artículos (feature 53), contra pnpm dev
// + Supabase local seedeado. Sin backend: el camino determinista (sin depender
// de navigator.share, que no existe en Chromium headless) abre el menú "..." y
// copia el enlace, verificando la confirmación accesible. Corre en los dos
// projects (desktop-1440 y mobile-390): el menú existe en la byline desktop y
// en la M Article Bar mobile.

const ARTICLE_PATH = '/post/el-rio-recuerda'

test('abrir «...» → Copy link muestra la confirmación accesible', async ({ page, context }) => {
  // El clipboard es ruido frágil de leer en headless: concedemos permiso para
  // que writeText no rechace, pero el assert es la confirmación VISIBLE, no el
  // contenido del portapapeles.
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  await page.goto(ARTICLE_PATH)

  // En mobile el menú vive en la M Article Bar (arriba); en desktop, en la fila
  // de iconos del byline. En ambos casos hay un único trigger visible.
  const moreTrigger = page.getByRole('button', { name: 'Más opciones' })
  await expect(moreTrigger).toBeVisible()
  await expect(moreTrigger).toHaveAttribute('aria-expanded', 'false')

  await moreTrigger.click()
  await expect(moreTrigger).toHaveAttribute('aria-expanded', 'true')

  const menu = page.getByRole('menu', { name: 'Más opciones' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Copiar enlace' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Compartir en X' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Compartir por correo' })).toBeVisible()

  await menu.getByRole('menuitem', { name: 'Copiar enlace' }).click()

  // Confirmación accesible transitoria (role=status). El menú se cierra.
  await expect(page.getByRole('status').filter({ hasText: 'Enlace copiado' })).toBeVisible()
  await expect(menu).toBeHidden()
})

test('«Share on X» abre la intent con título y URL canónica codificados, en pestaña nueva y rel seguro', async ({ page }) => {
  await page.goto(ARTICLE_PATH)

  await page.getByRole('button', { name: 'Más opciones' }).click()
  const x = page.getByRole('menuitem', { name: 'Compartir en X' })

  const href = await x.getAttribute('href')
  expect(href).toContain('https://twitter.com/intent/tweet')
  // El título del seed y la URL canónica absoluta viajan codificados.
  expect(href).toContain(`text=${encodeURIComponent('El río recuerda')}`)
  expect(href).toContain(`url=${encodeURIComponent('http://localhost:3000/post/el-rio-recuerda')}`)
  await expect(x).toHaveAttribute('target', '_blank')
  await expect(x).toHaveAttribute('rel', 'noopener noreferrer')
})
