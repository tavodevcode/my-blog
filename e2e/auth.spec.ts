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
  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Tester')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  // Autoconfirm local: aterriza en / ya con sesión. El chrome está traducido
  // (feature 56): "Escribir" (Write), "Menú de cuenta de…", "Cerrar sesión",
  // "Iniciar sesión". El contenido de las pantallas (botones del form, headings)
  // sigue en inglés (se traduce en la f57).
  // exact: el Home tiene un CTA "Become a writer" que también contiene Escribir.
  await expect(page).toHaveURL('/es')
  await expect(page.getByRole('link', { name: 'Escribir', exact: true })).toBeVisible()
  const accountMenu = page.getByRole('button', { name: 'Menú de cuenta de E2E Tester' })
  await expect(accountMenu).toBeVisible()

  // ── Signout (menú accesible del avatar) ──
  await accountMenu.click()
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('link', { name: 'Iniciar sesión', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Escribir', exact: true })).toHaveCount(0)

  // ── Signin con el mismo usuario ──
  await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).click()
  await expect(page).toHaveURL('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  await expect(page).toHaveURL('/es')
  await expect(accountMenu).toBeVisible()
})

// f37: el dashboard y la library en desktop solo se alcanzan desde el menú del
// avatar (no hay link en el chrome ni TabBar). Con sesión, el menú navega a
// ambas rutas protegidas SIN escribir la URL.
test('el menú del avatar navega a Dashboard y Your Library sin escribir la URL', async ({ page, isMobile }) => {
  // El menú es el mismo componente en ambos chromes; el avatar mobile vive en
  // el MobileNav (f21), cubierto por su propia suite. Aquí usamos el TopNav.
  test.skip(isMobile, 'avatar del TopNav desktop; el MobileNav lo cubre su suite')

  const email = `e2e+menu-${Date.now()}@test.local`

  await page.goto('/es/signup')
  await page.getByLabel('Nombre', { exact: true }).fill('E2E Menu')
  await page.getByLabel('Correo', { exact: true }).fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL('/es')

  const accountMenu = page.getByRole('button', { name: 'Menú de cuenta de E2E Menu' })

  // ── Dashboard desde el menú del avatar (chrome traducido: "Panel", "Cuenta") ──
  await accountMenu.click()
  await page.getByRole('menuitem', { name: 'Panel' }).click()
  await expect(page).toHaveURL('/es/dashboard')
  await expect(page.getByRole('heading', { level: 1, name: 'Tus historias' })).toBeVisible()
  // El menú se cierra al navegar.
  await expect(page.getByRole('menu', { name: 'Cuenta' })).toHaveCount(0)

  // ── Your Library desde el menú del avatar ("Tu biblioteca") ──
  await accountMenu.click()
  await page.getByRole('menuitem', { name: 'Tu biblioteca' }).click()
  await expect(page).toHaveURL('/es/library')
  await expect(page.getByRole('heading', { level: 1, name: 'Tu biblioteca' })).toBeVisible()
})

// Corre en AMBOS projects: /signin es responsive desde la f21 (ksJo2) y el
// test solo toca elementos de la propia pantalla.
test('credenciales malas muestran el error inline sin romper la pantalla', async ({ page }) => {
  await page.goto('/es/signin')
  await page.getByLabel('Correo', { exact: true }).fill('nadie@test.local')
  await page.getByLabel('Contraseña', { exact: true }).fill('password-incorrecta')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  // Scoped al form: el route announcer de Next también tiene role=alert.
  await expect(
    page.getByRole('form', { name: 'Iniciar sesión' }).getByRole('alert')
  ).toContainText(/no coinciden con nuestros registros/)
  await expect(page).toHaveURL('/es/signin')
  await expect(page.getByRole('heading', { level: 1, name: 'Bienvenida de nuevo' })).toBeVisible()
})

test('una ruta protegida sin sesión redirige a /signin', async ({ page }) => {
  await page.goto('/es/write')
  await expect(page).toHaveURL('/es/signin')
  await expect(page.getByRole('heading', { level: 1, name: 'Bienvenida de nuevo' })).toBeVisible()
})

// f35: al enfocar el email de /signin (los inputs activan :focus-visible
// también con click de ratón) el anillo de foco se pinta en el CONTENEDOR
// rounded-full (.crayon-field), no como un rectángulo radius-md sobre el
// <input> interno. Sin esto se ve un borde doble desalineado.
test('el foco del campo email pinta el anillo en el contenedor, no en el input', async ({ page }) => {
  await page.goto('/es/signin')
  const email = page.getByLabel('Correo', { exact: true })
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
