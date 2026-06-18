import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { NotFoundContent } from './not-found-content'

// Componente puro compartido por el not-found raíz y el del grupo (main): solo
// el <main> con el contenido del frame iDUxR/Q2IWC, sin chrome ni sesión.
// i18n (f57): copy desde states.notFound (por defecto español en el test).

describe('NotFoundContent', () => {
  it('renderiza el bloque <main id="main" tabIndex={-1}> con el contenido del 404', () => {
    renderWithIntl(<NotFoundContent />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
    expect(screen.getByText('ERROR 404')).toHaveClass('text-accent-text')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Esta página se perdió' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/Estaba aquí hace un momento/)).toBeInTheDocument()
  })

  it('CTAs Volver al inicio → / y Buscar historias → /search', () => {
    renderWithIntl(<NotFoundContent />)
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Buscar historias' })).toHaveAttribute('href', '/search')
  })

  it('no aporta chrome (sin navigation ni footer) y la ilustración es decorativa', () => {
    renderWithIntl(<NotFoundContent />)
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    const main = screen.getByRole('main')
    expect(main.querySelector('img[src*="generated-1781143385295"]')).not.toBeNull()
  })
})
