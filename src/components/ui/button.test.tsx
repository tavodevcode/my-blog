import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './button'

describe('Button', () => {
  it('renderiza un botón accesible por rol con su label', () => {
    render(<Button>Start writing</Button>)
    expect(screen.getByRole('button', { name: 'Start writing' })).toBeInTheDocument()
  })

  it('la variante primary (default) usa fill accent-primary, label inverso, crayon y radius-full', () => {
    render(<Button>Start writing</Button>)
    const button = screen.getByRole('button', { name: 'Start writing' })
    expect(button).toHaveClass(
      'bg-accent-primary',
      'text-text-inverse',
      'rounded-full',
      'shadow-crayon',
      'border-text-primary'
    )
  })

  it('la variante secondary usa fill surface-card y label text-primary, con crayon y radius-full', () => {
    render(<Button variant='secondary'>Read more</Button>)
    const button = screen.getByRole('button', { name: 'Read more' })
    expect(button).toHaveClass(
      'bg-surface-card',
      'text-text-primary',
      'rounded-full',
      'shadow-crayon',
      'border-text-primary'
    )
    expect(button).not.toHaveClass('bg-accent-primary')
  })

  it('incluye los dos trazos crayon del .pen como SVG decorativo (aria-hidden)', () => {
    render(<Button>Start writing</Button>)
    const button = screen.getByRole('button', { name: 'Start writing' })
    const svg = button.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('viewBox', '0 0 200 48')
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none')
    const paths = svg?.querySelectorAll('path')
    expect(paths).toHaveLength(2)
    expect(paths?.[0]).toHaveAttribute('stroke-width', '2')
    expect(paths?.[1]).toHaveAttribute('stroke-width', '1.2')
    expect(paths?.[1]).toHaveAttribute('opacity', '0.25')
  })

  it('incluye la clase de press crayon (microinteracción al :active, f26)', () => {
    render(<Button>Start writing</Button>)
    expect(screen.getByRole('button', { name: 'Start writing' })).toHaveClass('motion-press')
  })

  it('propaga atributos nativos del botón (type, disabled) y el onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button type='submit' onClick={onClick}>Start writing</Button>)
    const button = screen.getByRole('button', { name: 'Start writing' })
    expect(button).toHaveAttribute('type', 'submit')
    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('propaga las props nativas de asociación a un form (form, formAction) al <button>', () => {
    // f50: en el editor /write los botones Publish/Save draft viven FUERA del
    // <form> (para no anidar el form del UserMenu) y se asocian con form="...".
    // Save draft sobrescribe el action con formAction. Este test fija que Button
    // reenvía ambas props nativas al <button> subyacente.
    function noop () {}
    render(<Button type='submit' form='write-form' formAction={noop}>Save draft</Button>)
    const button = screen.getByRole('button', { name: 'Save draft' })
    expect(button).toHaveAttribute('form', 'write-form')
    expect(button).toHaveAttribute('formaction')
  })

  it('respeta disabled: no dispara onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>Read more</Button>)
    const button = screen.getByRole('button', { name: 'Read more' })
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('con href se renderiza como link manteniendo el mismo estilo crayon', () => {
    render(<Button href='/signup'>Get started</Button>)
    expect(screen.queryByRole('button')).toBeNull()
    const link = screen.getByRole('link', { name: 'Get started' })
    expect(link).toHaveAttribute('href', '/signup')
    expect(link).toHaveClass(
      'bg-accent-primary',
      'text-text-inverse',
      'rounded-full',
      'shadow-crayon',
      'border-text-primary'
    )
    const svg = link.querySelector('svg')
    expect(svg).toHaveAttribute('viewBox', '0 0 200 48')
  })

  it('con href acepta variante secondary', () => {
    render(<Button variant='secondary' href='/signin'>Sign in</Button>)
    const link = screen.getByRole('link', { name: 'Sign in' })
    expect(link).toHaveAttribute('href', '/signin')
    expect(link).toHaveClass('bg-surface-card', 'text-text-primary')
  })
})
