import { render, screen } from '@testing-library/react'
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

  it('compone TopNav + children + Footer', async () => {
    getSessionProfileMock.mockResolvedValue(null)
    await renderLayout(<p>contenido de la página</p>)
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByText('contenido de la página')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('sin sesión: el nav muestra Sign in / Get started y no Write', async () => {
    getSessionProfileMock.mockResolvedValue(null)
    await renderLayout(<p>contenido</p>)
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get started' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Write' })).toBeNull()
  })

  it('con sesión: el nav muestra Write y el avatar con menú del usuario', async () => {
    getSessionProfileMock.mockResolvedValue(PROFILE)
    await renderLayout(<p>contenido</p>)
    expect(screen.getByRole('link', { name: 'Write' })).toHaveAttribute('href', '/write')
    expect(screen.getByRole('button', { name: `Account menu for ${PROFILE.name}` })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: PROFILE.name })).toHaveClass('border-crayon')
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  })
})
