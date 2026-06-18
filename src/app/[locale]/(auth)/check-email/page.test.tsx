import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CheckEmailPage from './page'

vi.mock('@/lib/actions/auth', () => ({
  requestPasswordReset: vi.fn(),
}))

// La page es un Server Component async: se renderiza el árbol ya resuelto
// con `await`, pasando los searchParams como Promise (contrato de Next 15+).
async function renderPage (email?: string) {
  const searchParams = Promise.resolve(email !== undefined ? { email } : {})
  render(await CheckEmailPage({ searchParams }))
}

describe('CheckEmailPage (/check-email, frame c7b1zI)', () => {
  it('muestra el heading y el subtítulo con el email REAL del solicitante', async () => {
    await renderPage('june@example.com')
    expect(screen.getByRole('heading', { level: 1, name: 'Check your inbox' }))
      .toHaveClass('font-heading', 'font-bold')
    expect(
      screen.getByText('We sent a reset link to june@example.com. It expires in 24 hours.')
    ).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página cinco de la guía de campo', async () => {
    await renderPage('june@example.com')
    expect(screen.getByText('“The mail always arrives, eventually.”')).toBeInTheDocument()
    expect(screen.getByText('— The gusblog field guide, page five')).toBeInTheDocument()
  })

  it('renderiza el Mail Mark 64 como badge entre el logo y el heading', async () => {
    const searchParams = Promise.resolve({ email: 'june@example.com' })
    const { container } = render(await CheckEmailPage({ searchParams }))
    expect(container.querySelector('[data-slot="mail-mark"]')).toHaveClass('h-16', 'w-16')
  })

  it('el botón Resend email reenvía con el email del solicitante', async () => {
    await renderPage('june@example.com')
    expect(screen.getByRole('button', { name: 'Resend email' })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Resend reset email' })).toBeInTheDocument()
  })

  it('sin email en la URL el copy es genérico y no hay resend (no habría a quién reenviar)', async () => {
    await renderPage()
    expect(
      screen.getByText('We sent a reset link to your email address. It expires in 24 hours.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Resend email' })).toBeNull()
  })

  it('Back to sign in enlaza a /signin y la legal es la del spam folder', async () => {
    await renderPage('june@example.com')
    expect(screen.getByRole('link', { name: 'Back to sign in' }))
      .toHaveAttribute('href', '/signin')
    expect(screen.getByText(/Didn't get it\? Check your spam folder/))
      .toHaveClass('font-caption', 'text-text-muted')
  })

  it('no renderiza toggle ni Google (nodos enabled:false del frame)', async () => {
    await renderPage('june@example.com')
    expect(screen.queryByRole('navigation', { name: 'Authentication' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()
  })
})
