import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import HomeLoading from './loading'

describe('(home) loading — skeleton del feed, scoped a /', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    render(<HomeLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading stories…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra la malla de 6 story cards fantasma en grid de 3 columnas', () => {
    render(<HomeLoading />)
    const cards = screen.getAllByTestId('post-card-skeleton')
    expect(cards).toHaveLength(6)
    expect(cards[0].parentElement).toHaveClass('grid-cols-3')
  })
})
