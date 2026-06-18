import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { LibraryTabs } from './library-tabs'

describe('LibraryTabs', () => {
  it('"Historias guardadas" es el tab activo: Geist semibold + underline accent', () => {
    const { container } = renderWithIntl(<LibraryTabs />)
    const active = screen.getByText('Historias guardadas')
    expect(active).toHaveClass('font-caption', 'font-semibold', 'text-text-primary')
    expect(container.querySelector('.bg-accent-primary')).not.toBeNull()
  })

  it('"Historial de lectura" y "Destacados" son texto muted, sin botones falsos', () => {
    renderWithIntl(<LibraryTabs />)
    for (const label of ['Historial de lectura', 'Destacados']) {
      expect(screen.getByText(label)).toHaveClass('text-text-muted')
      expect(screen.queryByRole('button', { name: label })).toBeNull()
      expect(screen.queryByRole('link', { name: label })).toBeNull()
    }
  })

  it('cierra la fila con el rule border-subtle del diseño', () => {
    const { container } = renderWithIntl(<LibraryTabs />)
    expect(container.querySelector('.border-border-subtle')).not.toBeNull()
  })
})
