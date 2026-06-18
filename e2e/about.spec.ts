import { expect, test } from '@playwright/test'

// About (feature 16): página estática, el E2E solo cubre la navegación
// desde el nav y que la ruta renderiza el hero con About activo.

test('el nav About lleva a /about con el hero y los CTAs del diseño', async ({ page, isMobile }) => {
  await page.goto('/es')
  const nav = page.getByRole('navigation', { name: 'Principal' })
  if (isMobile) {
    // <768px el TopNav no existe: se navega por el menú del MobileNav (f21).
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await page.getByRole('menuitem', { name: 'Acerca de' }).click()
  } else {
    await nav.getByRole('link', { name: 'Acerca de' }).click()
  }

  await expect(page).toHaveURL('/es/about')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Un rincón tranquilo de internet' })
  ).toBeVisible()

  // About queda marcado activo: squiggle por aria-current en el TopNav;
  // en mobile, aria-current en el menuitem del MobileNav.
  if (isMobile) {
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await expect(page.getByRole('menuitem', { name: 'Acerca de' })).toHaveAttribute('aria-current', 'page')
    await page.keyboard.press('Escape')
  } else {
    await expect(nav.getByRole('link', { name: 'Acerca de' })).toHaveAttribute('aria-current', 'page')
  }

  const cta = page.getByRole('region', { name: 'Acércate una silla' })
  await expect(cta.getByRole('link', { name: 'Empezar a escribir' })).toHaveAttribute('href', '/es/write')
  // Read stories es solo-desktop desde la f22 (el frame E4IT27 lo recorta):
  // en mobile se asserta oculto sobre el DOM.
  if (isMobile) {
    await expect(cta.locator('a[href="/es"]')).toBeHidden()
  } else {
    await expect(cta.getByRole('link', { name: 'Leer historias' })).toHaveAttribute('href', '/es')
  }
})
