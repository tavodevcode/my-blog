import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthBackLink } from './auth-back-link'

describe('AuthBackLink', () => {
  it('enlaza a /signin con el copy Back to sign in en accent-primary', () => {
    render(<AuthBackLink />)
    const link = screen.getByRole('link', { name: 'Back to sign in' })
    expect(link).toHaveAttribute('href', '/signin')
    expect(link).toHaveClass('text-accent-primary', 'font-medium')
  })

  it('lleva la flecha arrow-left decorativa (oculta a lectores de pantalla)', () => {
    const { container } = render(<AuthBackLink />)
    const icon = container.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})
