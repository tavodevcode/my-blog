import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import CheckEmailPage from './page'

vi.mock('@/lib/actions/auth', () => ({
  requestPasswordReset: vi.fn(),
}))

// La page es un Server Component async: se renderiza el árbol ya resuelto
// con `await`, pasando los searchParams como Promise (contrato de Next 15+).
async function renderPage (email?: string) {
  const searchParams = Promise.resolve(email !== undefined ? { email } : {})
  renderWithIntl(await CheckEmailPage({ searchParams }))
}

describe('CheckEmailPage (/check-email, frame c7b1zI)', () => {
  it('muestra el heading y el subtítulo con el email REAL del solicitante', async () => {
    await renderPage('june@example.com')
    expect(screen.getByRole('heading', { level: 1, name: 'Revisa tu bandeja' }))
      .toHaveClass('font-heading', 'font-bold')
    expect(
      screen.getByText('Enviamos un enlace de restablecimiento a june@example.com. Caduca en 24 horas.')
    ).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página cinco de la guía de campo', async () => {
    await renderPage('june@example.com')
    expect(screen.getByText('«El correo siempre llega, al final.»')).toBeInTheDocument()
    expect(screen.getByText('— La guía de campo de gusblog, página cinco')).toBeInTheDocument()
  })

  it('renderiza el Mail Mark 64 como badge entre el logo y el heading', async () => {
    const searchParams = Promise.resolve({ email: 'june@example.com' })
    const { container } = renderWithIntl(await CheckEmailPage({ searchParams }))
    expect(container.querySelector('[data-slot="mail-mark"]')).toHaveClass('h-16', 'w-16')
  })

  it('el botón Resend email reenvía con el email del solicitante', async () => {
    await renderPage('june@example.com')
    expect(screen.getByRole('button', { name: 'Reenviar correo' })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Reenviar correo de restablecimiento' })).toBeInTheDocument()
  })

  it('sin email en la URL el copy es genérico y no hay resend (no habría a quién reenviar)', async () => {
    await renderPage()
    expect(
      screen.getByText('Enviamos un enlace de restablecimiento a tu correo. Caduca en 24 horas.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reenviar correo' })).toBeNull()
  })

  it('Back to sign in enlaza a /signin y la legal es la del spam folder', async () => {
    await renderPage('june@example.com')
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' }))
      .toHaveAttribute('href', '/signin')
    expect(screen.getByText(/¿No te llegó\? Revisa tu carpeta de spam/))
      .toHaveClass('font-caption', 'text-text-muted')
  })

  it('no renderiza toggle ni Google (nodos enabled:false del frame)', async () => {
    await renderPage('june@example.com')
    expect(screen.queryByRole('navigation', { name: 'Autenticación' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()
  })
})
