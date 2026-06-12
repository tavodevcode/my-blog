import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PostCardSkeleton } from './post-card-skeleton'

describe('PostCardSkeleton', () => {
  it('replica las shapes de la card del diseño: cover, pill, dos líneas y meta', () => {
    render(<PostCardSkeleton />)
    const card = screen.getByTestId('post-card-skeleton')
    const shapes = within(card).getAllByTestId('skeleton')
    // cover + pill + 2 líneas + avatar + línea meta = 6 shapes (R13FeO)
    expect(shapes).toHaveLength(6)
    expect(shapes[0]).toHaveClass('h-[220px]', 'rounded-xl')
    expect(shapes[1]).toHaveClass('rounded-full')
    expect(shapes[4]).toHaveClass('h-7', 'w-7', 'rounded-full')
  })

  it('no expone contenido accesible: todas las shapes son aria-hidden', () => {
    render(<PostCardSkeleton />)
    for (const shape of screen.getAllByTestId('skeleton')) {
      expect(shape).toHaveAttribute('aria-hidden', 'true')
    }
  })
})
