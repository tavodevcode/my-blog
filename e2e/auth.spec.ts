import { expect, test } from '@playwright/test'

// Auth (feature 8), contra pnpm dev + Supabase local. El signup crea
// usuarios reales: email único por run para que la suite sea re-ejecutable.

const E2E_PASSWORD = 'gusblog-e2e-2026'

test('signup -> signout -> signin: el nav refleja la sesión en cada paso', async ({ page, isMobile }) => {
  // Los asserts de sesión de este flujo son del nav DESKTOP (links Write /
  // Sign in del TopNav, oculto <768px); en mobile el chrome es otro
  // (MobileNav/TabBar) y la pantalla Sign In la cubre e2e/mobile-core.spec.ts.
  test.skip(isMobile, 'asserts del nav desktop; signin mobile en e2e/mobile-core.spec.ts')

  const email = `e2e+${Date.now()}@test.local`

  // ── Signup ──
  await page.goto('/signup')
  await page.getByLabel('Name', { exact: true }).fill('E2E Tester')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()

  // Autoconfirm local: aterriza en / ya con sesión (Write + avatar).
  // exact: el Home tiene un CTA "Become a writer" que también contiene Write.
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: 'Write', exact: true })).toBeVisible()
  const accountMenu = page.getByRole('button', { name: 'Account menu for E2E Tester' })
  await expect(accountMenu).toBeVisible()

  // ── Signout (menú accesible del avatar) ──
  await accountMenu.click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Write', exact: true })).toHaveCount(0)

  // ── Signin con el mismo usuario ──
  await page.getByRole('link', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/signin')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page).toHaveURL('/')
  await expect(accountMenu).toBeVisible()
})

// Corre en AMBOS projects: /signin es responsive desde la f21 (ksJo2) y el
// test solo toca elementos de la propia pantalla.
test('credenciales malas muestran el error inline sin romper la pantalla', async ({ page }) => {
  await page.goto('/signin')
  await page.getByLabel('Email', { exact: true }).fill('nadie@test.local')
  await page.getByLabel('Password', { exact: true }).fill('password-incorrecta')
  await page.getByRole('button', { name: 'Sign in' }).click()

  // Scoped al form: el route announcer de Next también tiene role=alert.
  await expect(
    page.getByRole('form', { name: 'Sign in' }).getByRole('alert')
  ).toContainText(/don't match our records/)
  await expect(page).toHaveURL('/signin')
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible()
})

test('una ruta protegida sin sesión redirige a /signin', async ({ page }) => {
  await page.goto('/write')
  await expect(page).toHaveURL('/signin')
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible()
})

// f35: al enfocar el email de /signin (los inputs activan :focus-visible
// también con click de ratón) el anillo de foco se pinta en el CONTENEDOR
// rounded-full (.crayon-field), no como un rectángulo radius-md sobre el
// <input> interno. Sin esto se ve un borde doble desalineado.
test('el foco del campo email pinta el anillo en el contenedor, no en el input', async ({ page }) => {
  await page.goto('/signin')
  const email = page.getByLabel('Email', { exact: true })
  // Click real: los <input> de texto reciben :focus-visible incluso con ratón.
  await email.click()
  await expect(email).toBeFocused()

  // El input interno NO pinta su propio anillo: outline y box-shadow
  // neutralizados (vía .crayon-field input:focus-visible) aunque el input
  // case :focus-visible con el click.
  const inner = await email.evaluate((el) => {
    const s = getComputedStyle(el)
    return { matchesFocusVisible: el.matches(':focus-visible'), outlineStyle: s.outlineStyle, boxShadow: s.boxShadow }
  })
  expect(inner.matchesFocusVisible).toBe(true)
  expect(inner.outlineStyle).toBe('none')
  expect(inner.boxShadow).toBe('none')

  // El contenedor .crayon-field SÍ pinta un anillo visible (>=2px) que sigue
  // su forma rounded-full (radius muy grande, no los 6px de radius-md).
  const container = page.locator('.crayon-field').filter({ has: email })
  const ring = await container.evaluate((el) => {
    const style = getComputedStyle(el)
    return { width: style.outlineWidth, style: style.outlineStyle }
  })
  expect(parseFloat(ring.width)).toBeGreaterThanOrEqual(2)
  expect(ring.style).toBe('solid')
})
