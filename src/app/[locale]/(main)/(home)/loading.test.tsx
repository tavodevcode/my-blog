import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import HomeLoading from './loading'

describe('(home) loading — skeleton del feed, scoped a /', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<HomeLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando historias…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra la malla de 6 story cards fantasma en grid de 3 columnas', () => {
    renderWithIntl(<HomeLoading />)
    const cards = screen.getAllByTestId('post-card-skeleton')
    expect(cards).toHaveLength(6)
    expect(cards[0].parentElement).toHaveClass('grid-cols-3')
  })
})
