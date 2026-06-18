import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ResetPasswordPage from './page'

vi.mock('@/lib/actions/auth', () => ({
  requestPasswordReset: vi.fn(),
}))

describe('ResetPasswordPage (/reset-password, frame BBocL)', () => {
  it('muestra el heading Playfair y el subtítulo del diseño', () => {
    render(<ResetPasswordPage />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Reset your password' })
    expect(heading).toHaveClass('font-heading', 'text-[34px]', 'font-bold')
    expect(
      screen.getByText('Enter your email and we\'ll send you a link to choose a new one.')
    ).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página tres de la guía de campo', () => {
    render(<ResetPasswordPage />)
    expect(screen.getByText('“Even the best stories lose their keys sometimes.”')).toBeInTheDocument()
    expect(screen.getByText('— The gusblog field guide, page three')).toBeInTheDocument()
  })

  it('el formulario tiene el campo email y el submit Send reset link', () => {
    render(<ResetPasswordPage />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeInTheDocument()
  })

  it('Back to sign in enlaza a /signin', () => {
    render(<ResetPasswordPage />)
    expect(screen.getByRole('link', { name: 'Back to sign in' }))
      .toHaveAttribute('href', '/signin')
  })

  it('no renderiza toggle, divider ni Google (nodos enabled:false del frame)', () => {
    render(<ResetPasswordPage />)
    expect(screen.queryByRole('navigation', { name: 'Authentication' })).toBeNull()
    expect(screen.queryByText('or')).toBeNull()
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()
  })

  it('muestra la legal del spam folder en vez de los quiet terms', () => {
    render(<ResetPasswordPage />)
    expect(
      screen.getByText(/No email after a few minutes\? Check your spam folder/)
    ).toHaveClass('font-caption', 'text-[11px]', 'text-text-muted')
    expect(screen.queryByText(/quiet terms/)).toBeNull()
  })
})
