import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionProfile } from '@/lib/queries/get-session-profile'
import NotFound from './not-found'

vi.mock('next/navigation', () => ({
  usePathname: () => '/no-such-page',
}))

// El boundary es un Server Component async (lee la sesión para el TopNav):
// se mockean el cliente Supabase y la query, patrón del layout (main).
const { createClientMock, getSessionProfileMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getSessionProfileMock: vi.fn<() => Promise<SessionProfile | null>>(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: createClientMock,
}))

vi.mock('@/lib/queries/get-session-profile', () => ({
  getSessionProfile: getSessionProfileMock,
}))

vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

// El not-found raíz aporta <html>/<body> y lee la cookie de tema (SSR sin flash):
// se mockea next/headers (sin cookie → sigue el sistema, sin data-theme).
vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ get: () => undefined }),
}))

// Tras la feature 32 el contenido del 404 vive en <NotFoundContent /> y este
// boundary solo añade el chrome (TopNav/MobileNav/Footer + lectura de sesión)
// porque cubre URLs sin match, que solo tienen el root layout. Estos tests
// siguen comprobando que el root renderiza chrome + contenido sin duplicar.
describe('not-found raíz (iDUxR)', () => {
  beforeEach(() => {
    createClientMock.mockResolvedValue({})
    getSessionProfileMock.mockReset()
    getSessionProfileMock.mockResolvedValue(null)
  })

  it('muestra el 404 del diseño: kicker ERROR 404, título y texto de ayuda', async () => {
    render(await NotFound())
    expect(screen.getByText('ERROR 404')).toHaveClass('text-accent-text')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Esta página se perdió' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/Estaba aquí hace un momento/)).toBeInTheDocument()
  })

  it('CTAs del diseño: Volver al inicio → / y Buscar historias → /search', async () => {
    render(await NotFound())
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
    // El 404 monta MobileNav (Q2IWC, f22) que también tiene un link "Buscar historias";
    // el CTA secundario vive en <main>; se aísla con querySelector.
    const main = screen.getByRole('main')
    const searchCta = main.querySelector('a[href="/search"]')
    expect(searchCta).not.toBeNull()
    expect(searchCta).toHaveAttribute('href', '/search')
  })

  it('monta el chrome completo: TopNav y Footer alrededor del 404', async () => {
    render(await NotFound())
    // El root not-found provee su propio NextIntlClientProvider (es): el chrome
    // se muestra en español.
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('con sesión el nav muestra Write (la misma lectura server-side del layout)', async () => {
    getSessionProfileMock.mockResolvedValue({
      id: '11111111-1111-4111-a111-111111111111',
      username: 'mayalinde',
      name: 'Maya Linde',
      avatar_url: '/images/generated-1781140626268.png',
    })
    render(await NotFound())
    expect(screen.getByRole('link', { name: 'Escribir' })).toHaveAttribute('href', '/write')
  })

  it('la ilustración del erizo es decorativa (sin role img)', async () => {
    render(await NotFound())
    const main = screen.getByRole('main')
    // El único img accesible posible sería el avatar del nav (sin sesión no hay).
    expect(screen.queryByRole('img')).toBeNull()
    expect(main.querySelector('img[src*="generated-1781143385295"]')).not.toBeNull()
  })
})
