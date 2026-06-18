import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import SearchLoading from './loading'

describe('search loading — skeleton de resultados', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<SearchLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Buscando…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra la malla STORIES de 6 cards fantasma en grid de 3 columnas', () => {
    renderWithIntl(<SearchLoading />)
    const cards = screen.getAllByTestId('post-card-skeleton')
    expect(cards).toHaveLength(6)
    expect(cards[0].parentElement).toHaveClass('grid-cols-3')
  })
})
