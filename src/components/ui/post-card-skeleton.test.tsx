import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PostCardSkeleton } from './post-card-skeleton'

describe('PostCardSkeleton', () => {
  it('replica las shapes del componente WF7s1: cover 180, tag 64×22, dos líneas 18 y meta', () => {
    render(<PostCardSkeleton />)
    const card = screen.getByTestId('post-card-skeleton')
    const shapes = within(card).getAllByTestId('skeleton')
    // cover + tag + 2 líneas + avatar + nombre = 6 shapes (WF7s1 / R13FeO)
    expect(shapes).toHaveLength(6)
    expect(shapes[0]).toHaveClass('h-[180px]', 'w-full', 'rounded-xl')
    expect(shapes[1]).toHaveClass('h-[22px]', 'w-16', 'rounded-full')
    expect(shapes[2]).toHaveClass('h-[18px]', 'w-full', 'rounded-md')
    expect(shapes[3]).toHaveClass('h-[18px]', 'w-[240px]', 'rounded-md')
    expect(shapes[4]).toHaveClass('h-7', 'w-7', 'rounded-full')
    expect(shapes[5]).toHaveClass('h-[13px]', 'w-[120px]', 'rounded-md')
  })

  it('no expone contenido accesible: todas las shapes son aria-hidden', () => {
    render(<PostCardSkeleton />)
    for (const shape of screen.getAllByTestId('skeleton')) {
      expect(shape).toHaveAttribute('aria-hidden', 'true')
    }
  })
})
