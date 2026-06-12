import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LibraryTabs } from './library-tabs'

describe('LibraryTabs', () => {
  it('"Saved stories" es el tab activo: Geist semibold + underline accent', () => {
    const { container } = render(<LibraryTabs />)
    const active = screen.getByText('Saved stories')
    expect(active).toHaveClass('font-caption', 'font-semibold', 'text-text-primary')
    expect(container.querySelector('.bg-accent-primary')).not.toBeNull()
  })

  it('"Reading history" y "Highlights" son texto muted, sin botones falsos', () => {
    render(<LibraryTabs />)
    for (const label of ['Reading history', 'Highlights']) {
      expect(screen.getByText(label)).toHaveClass('text-text-muted')
      expect(screen.queryByRole('button', { name: label })).toBeNull()
      expect(screen.queryByRole('link', { name: label })).toBeNull()
    }
  })

  it('cierra la fila con el rule border-subtle del diseño', () => {
    const { container } = render(<LibraryTabs />)
    expect(container.querySelector('.border-border-subtle')).not.toBeNull()
  })
})
