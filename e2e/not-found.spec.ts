import { expect, test } from '@playwright/test'

// Feature 32 + 56: el 404 ya no duplica chrome. Con rutas [locale], el
// not-found a nivel de [locale] vive en src/app/[locale]/(main)/not-found.tsx
// (solo contenido); el chrome lo pone el (main)/layout una sola vez, tanto para
// un notFound() programático (autor/topic inexistente) como para una URL sin
// match dentro de /es. El not-found raíz (src/app/not-found.tsx, fuera de
// [locale], con chrome propio) es la red de seguridad para URLs sin locale.

test('un notFound() dentro de (main) muestra UN solo TopNav y UN solo Footer', async ({ page, isMobile }) => {
  const response = await page.goto('/es/author/este-username-no-existe')
  expect(response?.status()).toBe(404)

  // El contenido del 404 está presente (no es un error genérico de Next).
  await expect(
    page.getByRole('heading', { level: 1, name: 'Esta página se perdió' })
  ).toBeVisible()

  if (isMobile) {
    // Mobile: exactamente un MobileNav (el del layout); el TabBar del (main)
    // sí aparece (consistente con el resto del grupo).
    await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toHaveCount(1)
  } else {
    // Desktop: exactamente un TopNav (nav "Main") y un Footer, sin duplicar.
    await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
  }
})

test('una URL raíz sin match sigue mostrando el 404 con su chrome propio', async ({ page, isMobile }) => {
  const response = await page.goto('/es/zzz-no-existe')
  expect(response?.status()).toBe(404)

  await expect(
    page.getByRole('heading', { level: 1, name: 'Esta página se perdió' })
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/es')

  if (isMobile) {
    await expect(page.getByRole('navigation', { name: 'Móvil', exact: true })).toHaveCount(1)
  } else {
    await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
  }
})
