import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import LibraryLoading from './loading'

describe('library loading — skeleton de saved stories', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<LibraryLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando tu biblioteca…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra la malla de 6 cards fantasma en grid de 3 columnas', () => {
    renderWithIntl(<LibraryLoading />)
    const cards = screen.getAllByTestId('post-card-skeleton')
    expect(cards).toHaveLength(6)
    expect(cards[0].parentElement).toHaveClass('grid-cols-3')
  })
})
