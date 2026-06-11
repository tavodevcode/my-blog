import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NavLink } from './nav-link'

describe('NavLink', () => {
  it('renderiza un link accesible por rol con su href', () => {
    render(<NavLink href='/topics'>Topics</NavLink>)
    const link = screen.getByRole('link', { name: 'Topics' })
    expect(link).toHaveAttribute('href', '/topics')
  })

  it('inactivo: Inter 15 en text-secondary, sin aria-current y sin squiggle', () => {
    render(<NavLink href='/topics'>Topics</NavLink>)
    const link = screen.getByRole('link', { name: 'Topics' })
    expect(link).toHaveClass('font-body', 'text-[15px]', 'text-text-secondary')
    expect(link).not.toHaveAttribute('aria-current')
    expect(link.querySelector('svg')).toBeNull()
  })

  it('activo: marca aria-current="page" y pasa a semibold text-primary', () => {
    render(<NavLink href='/' active>Stories</NavLink>)
    const link = screen.getByRole('link', { name: 'Stories' })
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link).toHaveClass('font-semibold', 'text-text-primary')
    expect(link).not.toHaveClass('text-text-secondary')
  })

  it('activo: dibuja el squiggle del .pen como SVG decorativo en accent-primary', () => {
    render(<NavLink href='/' active>Stories</NavLink>)
    const link = screen.getByRole('link', { name: 'Stories' })
    const svg = link.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('viewBox', '0 0 48 4')
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none')
    expect(svg).toHaveClass('text-accent-primary')
    expect(svg?.querySelector('path')).toHaveAttribute('stroke-width', '2')
  })
})
