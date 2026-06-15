import { expect, test } from '@playwright/test'

// Feature 32: el 404 ya no duplica chrome. Dentro del grupo (main) un
// notFound() (autor/topic inexistente) lo captura src/app/(main)/not-found.tsx
// (solo contenido) y el chrome lo pone el (main)/layout una sola vez. Una URL
// raíz sin match la captura el not-found raíz, que monta su propio chrome.

test('un notFound() dentro de (main) muestra UN solo TopNav y UN solo Footer', async ({ page, isMobile }) => {
  const response = await page.goto('/author/este-username-no-existe')
  expect(response?.status()).toBe(404)

  // El contenido del 404 está presente (no es un error genérico de Next).
  await expect(
    page.getByRole('heading', { level: 1, name: 'This page wandered off' })
  ).toBeVisible()

  if (isMobile) {
    // Mobile: exactamente un MobileNav (el del layout); el TabBar del (main)
    // sí aparece (consistente con el resto del grupo).
    await expect(page.getByRole('navigation', { name: 'Mobile', exact: true })).toHaveCount(1)
  } else {
    // Desktop: exactamente un TopNav (nav "Main") y un Footer, sin duplicar.
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
  }
})

test('una URL raíz sin match sigue mostrando el 404 con su chrome propio', async ({ page, isMobile }) => {
  const response = await page.goto('/zzz-no-existe')
  expect(response?.status()).toBe(404)

  await expect(
    page.getByRole('heading', { level: 1, name: 'This page wandered off' })
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back home' })).toHaveAttribute('href', '/')

  if (isMobile) {
    await expect(page.getByRole('navigation', { name: 'Mobile', exact: true })).toHaveCount(1)
  } else {
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
  }
})
