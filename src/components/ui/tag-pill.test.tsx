import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TagPill } from './tag-pill'

describe('TagPill', () => {
  it('renderiza el label del tag', () => {
    render(<TagPill>Design</TagPill>)
    expect(screen.getByText('Design')).toBeInTheDocument()
  })

  it('usa fondo accent-secondary, radius-full y tipografía caption 12 medium', () => {
    render(<TagPill>Design</TagPill>)
    const pill = screen.getByText('Design')
    expect(pill).toHaveClass(
      'bg-accent-secondary',
      'rounded-full',
      'font-caption',
      'text-xs',
      'font-medium',
      // El label de los tres tonos es text-primary en el .pen (binding tematizado):
      // claro en dark, oscuro en light. accent-secondary invierte con el tema, así
      // que el label invierte con él y mantiene contraste AA en ambos.
      'text-text-primary'
    )
  })

  it('aplica el padding 5/14 del .pen', () => {
    render(<TagPill>Design</TagPill>)
    const pill = screen.getByText('Design')
    expect(pill).toHaveClass('px-3.5', 'py-[5px]')
  })

  it('incluye el trazo crayon del .pen como SVG decorativo (aria-hidden)', () => {
    render(<TagPill>Design</TagPill>)
    const pill = screen.getByText('Design')
    const svg = pill.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('viewBox', '0 0 100 26')
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none')
    expect(svg?.querySelector('path')).toHaveAttribute('stroke-width', '1.2')
  })

  it('acepta className adicional sin perder las clases base', () => {
    render(<TagPill className='mt-2'>Design</TagPill>)
    const pill = screen.getByText('Design')
    expect(pill).toHaveClass('mt-2', 'bg-accent-secondary')
  })

  it('tone="muted" usa fill surface-secondary y label text-primary (sigue al tema)', () => {
    // surface-secondary invierte con el tema (claro en light, oscuro en dark),
    // así que el label text-primary invierte con él y mantiene contraste.
    render(<TagPill tone='muted'>Draft</TagPill>)
    const pill = screen.getByText('Draft')
    expect(pill).toHaveClass('bg-surface-secondary', 'rounded-full', 'text-text-primary')
    expect(pill).not.toHaveClass('bg-accent-secondary')
  })

  it('tone="featured" usa fill accent-primary y label text-primary (sigue al tema, Featured Card de Home)', () => {
    // El .pen liga el label a $text-primary también en featured (binding tematizado).
    // En dark queda claro sobre el accent terracota: desviación AA aceptada (f36).
    render(<TagPill tone='featured'>Featured</TagPill>)
    const pill = screen.getByText('Featured')
    expect(pill).toHaveClass('bg-accent-primary', 'rounded-full', 'text-text-primary')
    expect(pill).not.toHaveClass('bg-accent-secondary')
  })

  it('sin href no es link: se renderiza como span sin rol de navegación', () => {
    render(<TagPill>Design</TagPill>)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('Design').tagName).toBe('SPAN')
  })

  it('con href navega al topic (f13) conservando las clases y el trazo crayon', () => {
    render(<TagPill href='/topic/design'>Design</TagPill>)
    const pill = screen.getByRole('link', { name: 'Design' })
    expect(pill).toHaveAttribute('href', '/topic/design')
    expect(pill).toHaveClass('bg-accent-secondary', 'rounded-full', 'font-caption', 'relative')
    expect(pill.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
