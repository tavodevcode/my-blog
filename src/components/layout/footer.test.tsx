import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Footer } from './footer'

describe('Footer', () => {
  it('expone el landmark contentinfo', () => {
    render(<Footer />)
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('renderiza el logo gusblog en Playfair 18/700', () => {
    render(<Footer />)
    const logo = within(screen.getByRole('contentinfo')).getByText('gusblog')
    expect(logo).toHaveClass('font-heading', 'text-lg', 'font-bold')
  })

  it('renderiza Help, Privacy, Terms y RSS como botones deshabilitados honestos (sin destino real, A-003)', () => {
    render(<Footer />)
    const nav = screen.getByRole('navigation', { name: 'Footer' })
    // Ya no son enlaces con href='#' (que navegaban al top): sin destino real
    // se renderizan como botones disabled con title explicativo.
    expect(within(nav).queryAllByRole('link')).toHaveLength(0)
    const buttons = within(nav).getAllByRole('button')
    expect(buttons.map((button) => button.textContent)).toEqual(['Help', 'Privacy', 'Terms', 'RSS'])
    for (const button of buttons) {
      expect(button).toBeDisabled()
      expect(button).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
    }
    expect(within(nav).getByRole('button', { name: 'Help' })).toHaveAttribute('title', 'Help is not available yet')
  })

  it('muestra el copyright "© 2026 gusblog" en Geist 13 muted', () => {
    render(<Footer />)
    const copyright = screen.getByText('© 2026 gusblog')
    expect(copyright).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
  })
})
