import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthPlate } from './auth-plate'

describe('AuthPlate', () => {
  it('es decorativa (alt vacío) con el estilo crayon del frame y solo-mobile (md:hidden)', () => {
    const { container } = render(<AuthPlate width={230} height={200} rotate={2} />)
    const plate = container.firstElementChild
    expect(plate).toHaveClass('rounded-xl', 'border-crayon', 'shadow-crayon', 'md:hidden', 'rotate-2')
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('aplica el tamaño por pantalla (estilo inline width/height del explore)', () => {
    const { container } = render(<AuthPlate width={200} height={170} rotate={-2} />)
    const plate = container.firstElementChild as HTMLElement
    expect(plate.style.width).toBe('200px')
    expect(plate.style.height).toBe('170px')
  })

  it('con rotate -2 usa la rotación inversa (-rotate-2) como K06an/YPutl', () => {
    const { container } = render(<AuthPlate width={230} height={200} rotate={-2} />)
    expect(container.firstElementChild).toHaveClass('-rotate-2')
    expect(container.firstElementChild).not.toHaveClass('rotate-2')
  })
})
