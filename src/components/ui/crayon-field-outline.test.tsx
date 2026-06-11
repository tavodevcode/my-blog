import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CrayonFieldOutline } from './crayon-field-outline'

describe('CrayonFieldOutline', () => {
  it('es decorativo: svg aria-hidden que no intercepta clicks', () => {
    const { container } = render(<CrayonFieldOutline />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveClass('pointer-events-none', 'absolute', 'inset-0')
  })

  it('estira la geometry 320×44 al contenedor real con preserveAspectRatio none', () => {
    const { container } = render(<CrayonFieldOutline />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('viewBox', '0 0 320 44')
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none')
    expect(svg).toHaveClass('h-full', 'w-full')
  })

  it('el trazo usa el token crayon vía currentColor (cero hex)', () => {
    const { container } = render(<CrayonFieldOutline />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveClass('text-crayon')
    const path = container.querySelector('path')
    expect(path).toHaveAttribute('stroke', 'currentColor')
    expect(path).toHaveAttribute('stroke-width', '1.3')
  })
})
