import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './avatar'

const SRC = '/images/generated-1781129325239.png'

describe('Avatar', () => {
  it('renderiza una imagen accesible por rol con su alt', () => {
    render(<Avatar src={SRC} alt='June Okafor' />)
    expect(screen.getByRole('img', { name: 'June Okafor' })).toBeInTheDocument()
  })

  it('es circular (rounded-full) y recorta la imagen (object-cover)', () => {
    render(<Avatar src={SRC} alt='June Okafor' />)
    const img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img).toHaveClass('rounded-full', 'object-cover')
  })

  it('mide 36×36 por defecto (tamaño base del .pen)', () => {
    render(<Avatar src={SRC} alt='June Okafor' />)
    const img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img).toHaveAttribute('width', '36')
    expect(img).toHaveAttribute('height', '36')
    expect(img).toHaveStyle({ width: '36px', height: '36px' })
  })

  it('acepta un size custom (28 en la meta de Post Card)', () => {
    render(<Avatar src={SRC} alt='June Okafor' size={28} />)
    const img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img).toHaveAttribute('width', '28')
    expect(img).toHaveAttribute('height', '28')
    expect(img).toHaveStyle({ width: '28px', height: '28px' })
  })

  it('con sizeMobile el diámetro va por CSS vars + clases responsive (f22)', () => {
    render(<Avatar src={SRC} alt='June Okafor' size={76} sizeMobile={62} />)
    const img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img).toHaveAttribute('width', '76')
    expect(img).toHaveClass(
      'h-[var(--avatar-size)]',
      'w-[var(--avatar-size)]',
      'max-md:h-[var(--avatar-size-m)]',
      'max-md:w-[var(--avatar-size-m)]'
    )
    expect(img.style.getPropertyValue('--avatar-size')).toBe('76px')
    expect(img.style.getPropertyValue('--avatar-size-m')).toBe('62px')
    // Sin inline width/height: el override max-md: debe poder ganar.
    expect(img.style.width).toBe('')
  })

  it('aplica viewTransitionName en el style cuando se pasa (shared element, f25)', () => {
    render(<Avatar src={SRC} alt='June Okafor' viewTransitionName='author-avatar-june' />)
    const img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img.getAttribute('style')).toContain('view-transition-name: author-avatar-june')
  })

  it('con sizeMobile y viewTransitionName conserva ambos en el style (f25)', () => {
    render(<Avatar src={SRC} alt='June Okafor' size={76} sizeMobile={62} viewTransitionName='author-avatar-june' />)
    const img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img.style.getPropertyValue('--avatar-size')).toBe('76px')
    expect(img.getAttribute('style')).toContain('view-transition-name: author-avatar-june')
  })

  it('sin outlined no lleva borde; con outlined añade el stroke crayon 1.5', () => {
    const { rerender } = render(<Avatar src={SRC} alt='June Okafor' />)
    let img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img).not.toHaveClass('border-crayon')

    rerender(<Avatar src={SRC} alt='June Okafor' outlined />)
    img = screen.getByRole('img', { name: 'June Okafor' })
    expect(img).toHaveClass('border-[1.5px]', 'border-crayon')
  })
})
