import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SignInPage from './page'

vi.mock('@/lib/actions/auth', () => ({
  signIn: vi.fn(),
}))

describe('SignInPage (/signin, frame WLzu1)', () => {
  it('muestra el heading Playfair y el subtítulo del diseño', () => {
    render(<SignInPage />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Welcome back' })
    expect(heading).toHaveClass('font-heading', 'text-[34px]', 'font-bold')
    expect(screen.getByText('Sign in to keep reading and writing stories.')).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página uno de la guía de campo', () => {
    render(<SignInPage />)
    expect(screen.getByText('“Every story begins with someone opening the book.”')).toBeInTheDocument()
    expect(screen.getByText('— The gusblog field guide, page one')).toBeInTheDocument()
  })

  it('el toggle navega entre /signin y /signup y marca Sign in como activo', () => {
    render(<SignInPage />)
    const toggle = screen.getByRole('navigation', { name: 'Authentication' })
    expect(toggle).toBeInTheDocument()
    const signIn = screen.getByRole('link', { name: 'Sign in' })
    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signIn).toHaveAttribute('aria-current', 'page')
    const createAccount = screen.getByRole('link', { name: 'Create account' })
    expect(createAccount).toHaveAttribute('href', '/signup')
    expect(createAccount).not.toHaveAttribute('aria-current')
  })

  it('el formulario tiene campos email y password con labels accesibles', () => {
    render(<SignInPage />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })

  it('Forgot your password? enlaza a /reset-password', () => {
    render(<SignInPage />)
    expect(screen.getByRole('link', { name: 'Forgot your password?' }))
      .toHaveAttribute('href', '/reset-password')
  })

  it('el botón de Google está deshabilitado honesto con title (OAuth fuera de alcance)', () => {
    render(<SignInPage />)
    const google = screen.getByRole('button', { name: 'Continue with Google' })
    expect(google).toBeDisabled()
    expect(google).toHaveAttribute('title', 'Google sign-in is not available yet')
  })

  it('muestra el texto legal de los quiet terms', () => {
    render(<SignInPage />)
    expect(
      screen.getByText(/By continuing you agree to gusblog's quiet terms/)
    ).toHaveClass('font-caption', 'text-[11px]', 'text-text-muted')
  })
})
