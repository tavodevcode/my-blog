import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WavyRule } from './wavy-rule'

describe('WavyRule', () => {
  it('es un SVG decorativo estirado al ancho, pegado abajo por defecto', () => {
    const { container } = render(<WavyRule />)
    const rule = container.querySelector('svg[viewBox="0 0 1440 3"]')
    expect(rule).not.toBeNull()
    expect(rule).toHaveAttribute('aria-hidden', 'true')
    expect(rule).toHaveAttribute('preserveAspectRatio', 'none')
    expect(rule).toHaveClass('text-border-subtle', 'bottom-0')
  })

  it('con position="top" se pega al borde superior (regla del TabBar)', () => {
    const { container } = render(<WavyRule position='top' />)
    const rule = container.querySelector('svg')
    expect(rule).toHaveClass('top-0')
    expect(rule).not.toHaveClass('bottom-0')
  })
})
