import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { NewsletterForm } from './newsletter-form'

describe('NewsletterForm', () => {
  it('renderiza un input de email real con label accesible y placeholder del diseño', () => {
    render(<NewsletterForm />)
    const input = screen.getByLabelText('Email address')
    expect(input).toHaveAttribute('type', 'email')
    expect(input).toHaveAttribute('placeholder', 'you@example.com')
  })

  it('el submit es un no-op honesto: botón deshabilitado con title explicativo', () => {
    render(<NewsletterForm />)
    const submit = screen.getByRole('button', { name: 'Subscribe' })
    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('title', 'Subscriptions are not available yet')
  })

  it('escribir en el input no dispara ningún estado de éxito falso', async () => {
    const user = userEvent.setup()
    render(<NewsletterForm />)
    const input = screen.getByLabelText('Email address')
    await user.type(input, 'reader@example.com{Enter}')
    expect(input).toHaveValue('reader@example.com')
    expect(screen.queryByText(/thanks|subscribed|success/i)).toBeNull()
  })

  it('incluye el outline crayon decorativo del .pen (aria-hidden, viewBox 320×44)', () => {
    const { container } = render(<NewsletterForm />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('viewBox', '0 0 320 44')
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none')
  })

  it('el contenedor del input lleva crayon-field rounded-full (anillo de foco limpio, f35)', () => {
    render(<NewsletterForm />)
    const input = screen.getByLabelText('Email address')
    expect(input.parentElement).toHaveClass('crayon-field', 'rounded-full')
  })
})
