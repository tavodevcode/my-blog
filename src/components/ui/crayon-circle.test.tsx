import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CrayonCircle } from './crayon-circle'

describe('CrayonCircle', () => {
  it('es el círculo crayon decorativo: fill accent-primary + stroke crayon 1.5', () => {
    const { container } = render(<CrayonCircle />)
    const svg = container.querySelector('svg[viewBox="0 0 32 32"]')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    const path = svg?.querySelector('path')
    expect(path).toHaveClass('fill-accent-primary', 'stroke-crayon')
    expect(path).toHaveAttribute('stroke-width', '1.5')
  })

  it('se estira al tamaño del contenedor (inset-0 full)', () => {
    const { container } = render(<CrayonCircle />)
    expect(container.querySelector('svg')).toHaveClass('absolute', 'inset-0', 'h-full', 'w-full')
  })
})
