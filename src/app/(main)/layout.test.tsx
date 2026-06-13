import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionProfile } from '@/lib/queries/get-session-profile'
import MainLayout from './layout'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}))

// El layout es un Server Component async: se mockean el cliente Supabase y
// la query de sesión, y se renderiza el JSX que devuelve (patrón RTL para
// async RSC).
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

const PROFILE: SessionProfile = {
  id: '11111111-1111-4111-a111-111111111111',
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
}

async function renderLayout (children: React.ReactNode) {
  render(await MainLayout({ children }))
}

describe('(main) layout', () => {
  beforeEach(() => {
    createClientMock.mockResolvedValue({})
    getSessionProfileMock.mockReset()
  })

  it('compone TopNav + MobileNav + children + Footer + TabBar (f21)', async () => {
    getSessionProfileMock.mockResolvedValue(null)
    await renderLayout(<p>contenido de la página</p>)
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Mobile tabs' })).toBeInTheDocument()
    expect(screen.getByText('contenido de la página')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('el chrome desktop (TopNav, Footer) es solo ≥768px y el mobile solo <768px', async () => {
    getSessionProfileMock.mockResolvedValue(null)
    await renderLayout(<p>contenido</p>)
    expect(screen.getByRole('navigation', { name: 'Main' }).parentElement)
      .toHaveClass('max-md:hidden')
    expect(screen.getByRole('contentinfo').parentElement).toHaveClass('max-md:hidden')
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toHaveClass('md:hidden')
    expect(screen.getByRole('navigation', { name: 'Mobile tabs' })).toHaveClass('md:hidden')
  })

  it('sin sesión: el nav muestra Sign in / Get started y no Write', async () => {
    getSessionProfileMock.mockResolvedValue(null)
    await renderLayout(<p>contenido</p>)
    // Scoped al TopNav: el MobileNav tiene su propio link "Sign in" (icono).
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Get started' })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Write' })).toBeNull()
  })

  it('con sesión: TopNav y MobileNav muestran el avatar con menú del usuario', async () => {
    getSessionProfileMock.mockResolvedValue(PROFILE)
    await renderLayout(<p>contenido</p>)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Write' })).toHaveAttribute('href', '/write')
    // Un UserMenu por nav (desktop 36 + mobile 30): cada viewport ve el suyo.
    const accountMenus = screen.getAllByRole('button', {
      name: `Account menu for ${PROFILE.name}`,
    })
    expect(accountMenus).toHaveLength(2)
    for (const avatar of screen.getAllByRole('img', { name: PROFILE.name })) {
      expect(avatar).toHaveClass('border-crayon')
    }
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  })
})
