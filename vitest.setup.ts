import { createElement, forwardRef } from 'react'
import { afterEach, expect, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import * as axeMatchers from 'vitest-axe/matchers'

// Mock global de la navegación locale-aware de next-intl (feature 56). El `Link`
// real de next-intl exige NextIntlClientProvider (usa useLocale por dentro), lo
// que obligaría a envolver TODOS los tests que renderizan componentes con
// TransitionLink. En su lugar lo stubbeamos a un <a href> plano SIN prefijo de
// locale, que es justo lo que los tests existentes afirman (mismo espíritu que
// mockear next/link antes). usePathname devuelve '/' por defecto; useRouter/
// redirect/getPathname son stubs. Los tests que necesiten otro comportamiento
// (provider de VT, nav active-state, language-switcher) definen su propio
// vi.mock('@/i18n/navigation', …), que tiene prioridad sobre este global.
vi.mock('@/i18n/navigation', () => {
  const Link = forwardRef(function MockLink (
    { href, ...props }: { href?: unknown } & Record<string, unknown>,
    ref: unknown
  ) {
    const resolved = typeof href === 'string'
      ? href
      : (href as { pathname?: string } | null)?.pathname ?? ''
    return createElement('a', { href: resolved, ref, ...props })
  })
  return {
    Link,
    usePathname: () => '/',
    useRouter: () => ({
      push: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
    }),
    redirect: vi.fn(),
    getPathname: ({ href }: { href: string }) => href,
  }
})

// next/font/google no es importable bajo vitest (lo procesa el plugin de Next en
// build). Los componentes que aportan <html> con fuentes (global-error, el
// not-found raíz) ahora se importan en tests, así que stubbeamos las familias a un
// objeto con `variable`/`className` vacíos (feature 56).
vi.mock('next/font/google', () => {
  const font = () => ({ variable: '', className: '', style: { fontFamily: '' } })
  return {
    Playfair_Display: font,
    Inter: font,
    Geist: font,
  }
})

// getLocale() de next-intl/server resuelve el locale del request; en tests RTL no
// hay request context, así que lo stubbeamos a 'es' (locale por defecto). El resto
// de next-intl/server (getTranslations, setRequestLocale) se preserva con
// importOriginal — ningún test lo invoca en render, solo getLocale (para los
// redirects de Server Actions/pages). Tests que necesiten otro locale lo
// sobreescriben con su propio vi.mock.
vi.mock('next-intl/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-intl/server')>()
  return {
    ...actual,
    getLocale: async () => 'es',
  }
})

// Matcher toHaveNoViolations (axe-core vía vitest-axe). Añadido para la f45
// (acceptance: "sin violaciones axe serias/críticas"): el date picker custom
// (popover con role dialog/grid y foco gestionado) lo justifica. El resto del
// repo valida a11y por roles/atributos y no necesita axe. Solo afecta a tests.
expect.extend(axeMatchers)

// Con globals: false, RTL no registra su auto-cleanup: se hace explícito aquí
// para que cada `it` parta de un DOM limpio.
afterEach(() => {
  cleanup()
})
