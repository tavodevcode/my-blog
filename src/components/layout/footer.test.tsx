import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { Footer } from './footer'

// El Footer usa useTranslations: se renderiza con NextIntlClientProvider (es) y
// los labels se afirman en español. Los hrefs (sin prefijo) no cambian.
describe('Footer', () => {
  it('expone el landmark contentinfo', () => {
    renderWithIntl(<Footer />)
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('renderiza el logo gusblog en Playfair 18/700', () => {
    renderWithIntl(<Footer />)
    const logo = within(screen.getByRole('contentinfo')).getByText('gusblog')
    expect(logo).toHaveClass('font-heading', 'text-lg', 'font-bold')
  })

  it('cablea Help/Privacy/Terms como enlaces internos y RSS al feed (feature 55)', () => {
    renderWithIntl(<Footer />)
    const nav = screen.getByRole('navigation', { name: 'Pie de página' })

    // Ya no hay botones deshabilitados: las 4 acciones tienen destino real.
    expect(within(nav).queryAllByRole('button')).toHaveLength(0)

    const links = within(nav).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(['Ayuda', 'Privacidad', 'Términos', 'RSS'])

    expect(within(nav).getByRole('link', { name: 'Ayuda' })).toHaveAttribute('href', '/help')
    expect(within(nav).getByRole('link', { name: 'Privacidad' })).toHaveAttribute('href', '/privacy')
    expect(within(nav).getByRole('link', { name: 'Términos' })).toHaveAttribute('href', '/terms')
    expect(within(nav).getByRole('link', { name: 'RSS' })).toHaveAttribute('href', '/feed.xml')

    for (const link of links) {
      expect(link).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
    }
  })

  it('el enlace RSS apunta al feed como recurso (type rss y sin title de "no disponible")', () => {
    renderWithIntl(<Footer />)
    const rss = within(screen.getByRole('navigation', { name: 'Pie de página' }))
      .getByRole('link', { name: 'RSS' })
    expect(rss).toHaveAttribute('type', 'application/rss+xml')
    expect(rss).not.toHaveAttribute('title')
  })

  it('muestra el copyright "© 2026 gusblog" en Geist 13 muted', () => {
    renderWithIntl(<Footer />)
    const copyright = screen.getByText('© 2026 gusblog')
    expect(copyright).toHaveClass('font-caption', 'text-[13px]', 'text-text-muted')
  })
})
