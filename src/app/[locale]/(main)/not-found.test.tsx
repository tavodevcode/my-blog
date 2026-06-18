import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import NotFound from './not-found'

// El 404 del grupo (main) es un Server Component síncrono y puro: NO lee sesión
// ni monta chrome (lo aporta el (main)/layout). Por eso aquí no hace falta
// mockear Supabase ni la query de sesión, a diferencia del not-found raíz.
// i18n (f57): NotFoundContent usa useTranslations → renderWithIntl (es).

describe('not-found del grupo (main)', () => {
  it('renderiza el contenido del 404 (kicker, título y texto de ayuda)', () => {
    renderWithIntl(<NotFound />)
    expect(screen.getByText('ERROR 404')).toHaveClass('text-accent-text')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Esta página se perdió' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/Estaba aquí hace un momento/)).toBeInTheDocument()
  })

  it('CTAs del diseño: Volver al inicio → / y Buscar historias → /search', () => {
    renderWithIntl(<NotFound />)
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Buscar historias' })).toHaveAttribute('href', '/search')
  })

  it('NO monta chrome: sin TopNav (navigation), sin Footer (contentinfo), sin MobileNav', () => {
    renderWithIntl(<NotFound />)
    // El (main)/layout ya aporta TopNav/MobileNav/Footer/TabBar; el boundary no
    // debe duplicarlos. Si lo hiciera, reaparecería el bug de la feature 32.
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  it('mantiene el <main id="main"> con foco programable para la a11y de la f28', () => {
    renderWithIntl(<NotFound />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })
})
