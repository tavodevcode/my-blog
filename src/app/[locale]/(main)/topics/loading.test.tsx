import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import TopicsLoading from './loading'

describe('topics loading — skeleton del índice', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<TopicsLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando temas…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra 6 topic cards fantasma (sin cover) en grid de 3 columnas', () => {
    renderWithIntl(<TopicsLoading />)
    // El índice no usa PostCardSkeleton (las topic cards no tienen portada).
    expect(screen.queryAllByTestId('post-card-skeleton')).toHaveLength(0)
    const grid = screen.getByRole('region', { name: 'Todos los temas' }).querySelector('.grid')
    expect(grid).toHaveClass('grid-cols-3')
    expect(grid?.children).toHaveLength(6)
  })
})
