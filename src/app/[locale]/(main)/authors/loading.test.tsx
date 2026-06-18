import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import AuthorsLoading from './loading'

describe('authors loading — skeleton del directorio', () => {
  it('anuncia el estado con role status y marca el main como busy', () => {
    renderWithIntl(<AuthorsLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando autores…')
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  })

  it('muestra 6 author cards fantasma (sin cover) en grid de 3 columnas', () => {
    renderWithIntl(<AuthorsLoading />)
    // El directorio no usa PostCardSkeleton (las author cards no tienen
    // portada): cada card es avatar + 3 líneas reusando el bloque base.
    expect(screen.queryAllByTestId('post-card-skeleton')).toHaveLength(0)
    const grid = screen.getByRole('region', { name: 'Todos los autores' }).querySelector('.grid')
    expect(grid).toHaveClass('grid-cols-3')
    expect(grid?.children).toHaveLength(6)
  })
})
