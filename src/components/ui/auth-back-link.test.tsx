import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { AuthBackLink } from './auth-back-link'

describe('AuthBackLink', () => {
  it('enlaza a /signin con el copy Back to sign in en accent-text accesible', () => {
    renderWithIntl(<AuthBackLink />)
    const link = screen.getByRole('link', { name: 'Volver a iniciar sesión' })
    expect(link).toHaveAttribute('href', '/signin')
    // accent-text (token a11y) en vez de accent-primary: legible en light (4.5:1+)
    expect(link).toHaveClass('text-accent-text', 'font-medium')
  })

  it('lleva la flecha arrow-left decorativa (oculta a lectores de pantalla)', () => {
    const { container } = renderWithIntl(<AuthBackLink />)
    const icon = container.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})
