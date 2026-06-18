import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SignUpPage from './page'

vi.mock('@/lib/actions/auth', () => ({
  signUp: vi.fn(),
}))

describe('SignUpPage (/signup, frame c5vZ7X)', () => {
  it('muestra el heading Playfair y el subtítulo del diseño', () => {
    render(<SignUpPage />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Begin your story' })
    expect(heading).toHaveClass('font-heading', 'text-[34px]', 'font-bold')
    expect(screen.getByText('It takes a minute. Your first draft can wait.')).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página dos de la guía de campo', () => {
    render(<SignUpPage />)
    expect(screen.getByText('“Blank pages are just stories waiting politely.”')).toBeInTheDocument()
    expect(screen.getByText('— The gusblog field guide, page two')).toBeInTheDocument()
  })

  it('el toggle marca Create account como activo y Sign in navegable', () => {
    render(<SignUpPage />)
    const createAccount = screen.getByRole('link', { name: 'Create account' })
    expect(createAccount).toHaveAttribute('href', '/signup')
    expect(createAccount).toHaveAttribute('aria-current', 'page')
    const signIn = screen.getByRole('link', { name: 'Sign in' })
    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signIn).not.toHaveAttribute('aria-current')
  })

  it('el formulario tiene name, email y password con labels accesibles', () => {
    render(<SignUpPage />)
    expect(screen.getByLabelText('Name')).toHaveAttribute('placeholder', 'What should we call you?')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('placeholder', 'Create a password')
  })

  it('muestra el hint de password del diseño (sparkles + Geist 12)', () => {
    render(<SignUpPage />)
    expect(
      screen.getByText(/At least 8 characters — make it something you'd write home about/)
    ).toHaveClass('font-caption', 'text-xs', 'text-text-muted')
  })

  it('el botón de Google está deshabilitado honesto con title', () => {
    render(<SignUpPage />)
    const google = screen.getByRole('button', { name: 'Sign up with Google' })
    expect(google).toBeDisabled()
    expect(google).toHaveAttribute('title', 'Google sign-in is not available yet')
  })
})
