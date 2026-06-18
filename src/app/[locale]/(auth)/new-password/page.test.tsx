import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import NewPasswordPage from './page'

vi.mock('@/lib/actions/auth', () => ({
  updatePassword: vi.fn(),
}))

const { getUserMock, redirectMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    // Como en Next real: redirect() corta el render lanzando.
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({ auth: { getUser: getUserMock } })),
}))

vi.mock('next/navigation', () => ({
  redirect: redirectMock,
}))

function mockSession (hasUser: boolean) {
  getUserMock.mockResolvedValue({
    data: { user: hasUser ? { id: 'user-recovery' } : null },
  })
}

async function renderPage (params: { code?: string } = {}) {
  render(await NewPasswordPage({ searchParams: Promise.resolve(params) }))
}

describe('NewPasswordPage (/new-password, frame r4RbTx)', () => {
  beforeEach(() => {
    getUserMock.mockReset()
    redirectMock.mockClear()
  })

  it('con sesión de recovery muestra heading, subtítulo y el formulario del diseño', async () => {
    mockSession(true)
    await renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Choose a new password' }))
      .toHaveClass('font-heading', 'font-bold')
    expect(screen.getByText('Almost there — make this one memorable.')).toBeInTheDocument()
    expect(screen.getByLabelText('New password')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Repeat new password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Save new password' })).toBeInTheDocument()
    expect(screen.getByText(/You'll stay signed in on this device/))
      .toHaveClass('font-caption', 'text-text-muted')
  })

  it('muestra la cita y el caption de la página cuatro de la guía de campo', async () => {
    mockSession(true)
    await renderPage()
    expect(screen.getByText('“A fresh key for an old door.”')).toBeInTheDocument()
    expect(screen.getByText('— The gusblog field guide, page four')).toBeInTheDocument()
  })

  it('sin sesión de recovery muestra el estado honesto con CTA a /reset-password', async () => {
    mockSession(false)
    await renderPage()
    expect(screen.getByText(/This reset link has expired or was already used/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Request a new link' }))
      .toHaveAttribute('href', '/reset-password')
    expect(screen.queryByLabelText('New password')).toBeNull()
    expect(screen.queryByText(/You'll stay signed in/)).toBeNull()
  })

  it('con ?code= delega en /auth/recovery, que sí puede escribir las cookies del exchange', async () => {
    mockSession(true)
    // Con rutas [locale] el redirect al handler de recovery va prefijado (es en tests).
    await expect(renderPage({ code: 'pkce-code-123' }))
      .rejects.toThrow('NEXT_REDIRECT:/es/auth/recovery?code=pkce-code-123')
    expect(redirectMock).toHaveBeenCalledWith('/es/auth/recovery?code=pkce-code-123')
  })

  it('no renderiza toggle ni Google (nodos enabled:false del frame)', async () => {
    mockSession(true)
    await renderPage()
    expect(screen.queryByRole('navigation', { name: 'Authentication' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()
  })
})
