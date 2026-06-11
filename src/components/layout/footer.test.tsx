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

  it('renderiza los links Help, Privacy, Terms y RSS con nombre accesible', () => {
    render(<Footer />)
    const nav = screen.getByRole('navigation', { name: 'Footer' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(['Help', 'Privacy', 'Terms', 'RSS'])
    for (const link of links) {
      expect(link).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
    }
  })

  it('muestra el copyright "© 2026 gusblog" en Geist 13 muted', () => {
    render(<Footer />)
    const copyright = screen.getByText('© 2026 gusblog')
    expect(copyright).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
  })
})
