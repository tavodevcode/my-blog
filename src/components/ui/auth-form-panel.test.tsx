import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthFormPanel } from './auth-form-panel'

function renderPanel (active: 'signin' | 'signup' = 'signin') {
  return render(
    <AuthFormPanel
      heading='Welcome back'
      subheading='Sign in to keep reading and writing.'
      active={active}
      googleLabel='Continue with Google'
    >
      <form aria-label='Sign in'>el formulario</form>
    </AuthFormPanel>
  )
}

describe('AuthFormPanel', () => {
  it('renderiza heading h1 Playfair, subheading y el children (formulario)', () => {
    renderPanel()
    const heading = screen.getByRole('heading', { level: 1, name: 'Welcome back' })
    expect(heading).toHaveClass('font-heading', 'font-bold')
    expect(screen.getByText('Sign in to keep reading and writing.')).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Sign in' })).toHaveTextContent('el formulario')
  })

  it('el toggle es navegación real /signin ↔ /signup con aria-current en el activo', () => {
    renderPanel('signin')
    const toggle = screen.getByRole('navigation', { name: 'Authentication' })
    const signIn = within(toggle).getByRole('link', { name: 'Sign in' })
    const signUp = within(toggle).getByRole('link', { name: 'Create account' })

    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signUp).toHaveAttribute('href', '/signup')
    expect(signIn).toHaveAttribute('aria-current', 'page')
    expect(signIn).toHaveClass('bg-accent-primary', 'text-text-inverse')
    expect(signUp).not.toHaveAttribute('aria-current')
    expect(signUp).toHaveClass('text-text-muted')
  })

  it('con active signup el segmento activo se invierte', () => {
    renderPanel('signup')
    const toggle = screen.getByRole('navigation', { name: 'Authentication' })
    expect(within(toggle).getByRole('link', { name: 'Create account' })).toHaveAttribute('aria-current', 'page')
    expect(within(toggle).getByRole('link', { name: 'Sign in' })).not.toHaveAttribute('aria-current')
  })

  it('el botón de Google está deshabilitado honesto, con label por props y title', () => {
    renderPanel()
    const google = screen.getByRole('button', { name: 'Continue with Google' })
    expect(google).toBeDisabled()
    expect(google).toHaveAttribute('title', 'Google sign-in is not available yet')
  })

  it('muestra la marca gusblog y la nota legal', () => {
    renderPanel()
    expect(screen.getByText('gusblog')).toHaveClass('font-heading')
    expect(screen.getByText(/quiet terms/)).toHaveClass('font-caption')
  })
})
