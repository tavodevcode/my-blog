import { expect, test } from '@playwright/test'

// Authors Directory (feature 15), contra pnpm dev + Supabase local seedeado.
// Asserts relativos (≥): la DB es real y otros E2E crean usuarios (signup,
// int de auth) cuyos profiles también aparecen en el directorio.

test('el nav Authors lleva a /authors y cada card navega al perfil', async ({ page, isMobile }) => {
  await page.goto('/es')
  if (isMobile) {
    // <768px el TopNav no existe: se navega por el menú del MobileNav (f21).
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await page.getByRole('menuitem', { name: 'Autores' }).click()
  } else {
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Autores' }).click()
  }

  await expect(page).toHaveURL('/es/authors')
  await expect(page.getByRole('heading', { level: 1, name: 'Autores' })).toBeVisible()

  // Stats reales del header (el dot es un span decorativo, el párrafo
  // concatena ambos labels). El regex completo evita el match con el copy
  // estático del CTA ("Join 38 writers…"). El frame mobile xUDZJ (f22) no
  // dibuja la línea de stats: oculta con CSS, sigue en el DOM.
  const headerStats = page.getByText(/^\d+ autor(es)?\d+ histor(ia|ias)$/)
  if (isMobile) {
    await expect(headerStats).toBeHidden()
  } else {
    await expect(headerStats).toBeVisible()
  }

  // Grid con una card por profile: ≥6 del seed (más los usuarios e2e).
  const grid = page.getByRole('region', { name: 'Todos los autores' })
  expect(await grid.locator('article').count()).toBeGreaterThanOrEqual(6)

  // Follow real (f52): FollowButton cableado, no un disabled honesto. Anónimo
  // → la action redirige a /signin. Solo-desktop (f22: la fila mobile usa el
  // chevron, el botón va con max-md:hidden en su wrapper).
  const anyFollow = grid.getByRole('button', { name: /^Seguir / }).first()
  if (isMobile) {
    await expect(anyFollow).toBeHidden()
  } else {
    await expect(anyFollow).toBeVisible()
    await expect(anyFollow).toBeEnabled()
  }

  // junokade no se muta en otros E2E: card → perfil con sus stats.
  await grid.getByRole('link', { name: 'Juno Kade' }).click()
  await expect(page).toHaveURL('/es/author/junokade')
  await expect(page.getByRole('heading', { level: 1, name: 'Juno Kade' })).toBeVisible()
})

test('el directorio muestra el Writers CTA con su acción a /signup', async ({ page }) => {
  await page.goto('/es/authors')

  const cta = page.getByRole('region', { name: 'Hazte autor' })
  await expect(
    cta.getByRole('heading', { name: 'Escribir te queda bien' })
  ).toBeVisible()
  await expect(cta.getByRole('link', { name: 'Hazte autor' })).toHaveAttribute(
    'href', '/es/signup'
  )
})
