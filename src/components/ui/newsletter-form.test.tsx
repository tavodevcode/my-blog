import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { NewsletterForm } from './newsletter-form'

const EMAIL_LABEL = 'Correo electrónico'

describe('NewsletterForm', () => {
  it('renderiza un input de email real con label accesible y placeholder del diseño', () => {
    renderWithIntl(<NewsletterForm />)
    const input = screen.getByLabelText(EMAIL_LABEL)
    expect(input).toHaveAttribute('type', 'email')
    expect(input).toHaveAttribute('placeholder', 'tu@ejemplo.com')
  })

  it('el submit es un no-op honesto: botón deshabilitado con title explicativo', () => {
    renderWithIntl(<NewsletterForm />)
    const submit = screen.getByRole('button', { name: 'Suscribirme' })
    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('title', 'Las suscripciones aún no están disponibles')
  })

  it('escribir en el input no dispara ningún estado de éxito falso', async () => {
    const user = userEvent.setup()
    renderWithIntl(<NewsletterForm />)
    const input = screen.getByLabelText(EMAIL_LABEL)
    await user.type(input, 'reader@example.com{Enter}')
    expect(input).toHaveValue('reader@example.com')
    expect(screen.queryByText(/thanks|subscribed|success|gracias|suscrito/i)).toBeNull()
  })

  it('incluye el outline crayon decorativo del .pen (aria-hidden, viewBox 320×44)', () => {
    const { container } = renderWithIntl(<NewsletterForm />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('viewBox', '0 0 320 44')
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none')
  })

  it('el contenedor del input lleva crayon-field rounded-full (anillo de foco limpio, f35)', () => {
    renderWithIntl(<NewsletterForm />)
    const input = screen.getByLabelText(EMAIL_LABEL)
    expect(input.parentElement).toHaveClass('crayon-field', 'rounded-full')
  })
})
