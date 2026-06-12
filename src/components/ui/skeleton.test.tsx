import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Skeleton } from './skeleton'

describe('Skeleton', () => {
  it('es un bloque decorativo (aria-hidden) con pulso y fill surface-secondary/50', () => {
    render(<Skeleton />)
    const block = screen.getByTestId('skeleton')
    expect(block).toHaveAttribute('aria-hidden', 'true')
    expect(block).toHaveClass('animate-pulse', 'bg-surface-secondary/50')
    // Sin radio por defecto: lo decide cada shape vía className (el default
    // competiría en el CSS generado con rounded-full/rounded-xl).
    expect(block.className).not.toMatch(/rounded/)
  })

  it('acepta className para fijar tamaño y radio de cada shape', () => {
    render(<Skeleton className='h-[220px] w-full rounded-xl' />)
    expect(screen.getByTestId('skeleton')).toHaveClass('h-[220px]', 'w-full', 'rounded-xl')
  })
})
