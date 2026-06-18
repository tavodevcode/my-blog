import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import NotFound from './not-found'

// El 404 del grupo (main) es un Server Component síncrono y puro: NO lee sesión
// ni monta chrome (lo aporta el (main)/layout). Por eso aquí no hace falta
// mockear Supabase ni la query de sesión, a diferencia del not-found raíz.

describe('not-found del grupo (main)', () => {
  it('renderiza el contenido del 404 (kicker, título y texto de ayuda)', () => {
    render(<NotFound />)
    expect(screen.getByText('ERROR 404')).toHaveClass('text-accent-text')
    expect(
      screen.getByRole('heading', { level: 1, name: 'This page wandered off' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/It was here a moment ago/)).toBeInTheDocument()
  })

  it('CTAs del diseño: Back home → / y Search stories → /search', () => {
    render(<NotFound />)
    expect(screen.getByRole('link', { name: 'Back home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Search stories' })).toHaveAttribute('href', '/search')
  })

  it('NO monta chrome: sin TopNav (navigation), sin Footer (contentinfo), sin MobileNav', () => {
    render(<NotFound />)
    // El (main)/layout ya aporta TopNav/MobileNav/Footer/TabBar; el boundary no
    // debe duplicarlos. Si lo hiciera, reaparecería el bug de la feature 32.
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  it('mantiene el <main id="main"> con foco programable para la a11y de la f28', () => {
    render(<NotFound />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })
})
