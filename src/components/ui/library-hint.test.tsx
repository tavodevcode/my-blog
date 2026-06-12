import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LibraryHint } from './library-hint'

describe('LibraryHint', () => {
  it('muestra la guía del diseño en Geist 13 muted', () => {
    render(<LibraryHint />)
    expect(
      screen.getByText('Tap the bookmark on any story to add it here.')
    ).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
  })

  it('lleva el icono bookmark 14 accent como decorativo (aria-hidden)', () => {
    const { container } = render(<LibraryHint />)
    const icon = container.querySelector('svg')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon).toHaveClass('h-3.5', 'w-3.5', 'text-accent-primary')
  })
})
