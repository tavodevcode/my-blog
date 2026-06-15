import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NotFoundContent } from './not-found-content'

// Componente puro compartido por el not-found raíz y el del grupo (main): solo
// el <main> con el contenido del frame iDUxR/Q2IWC, sin chrome ni sesión.

describe('NotFoundContent', () => {
  it('renderiza el bloque <main id="main" tabIndex={-1}> con el contenido del 404', () => {
    render(<NotFoundContent />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
    expect(screen.getByText('ERROR 404')).toHaveClass('text-accent-text')
    expect(
      screen.getByRole('heading', { level: 1, name: 'This page wandered off' })
    ).toHaveClass('font-heading')
    expect(screen.getByText(/It was here a moment ago/)).toBeInTheDocument()
  })

  it('CTAs Back home → / y Search stories → /search', () => {
    render(<NotFoundContent />)
    expect(screen.getByRole('link', { name: 'Back home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Search stories' })).toHaveAttribute('href', '/search')
  })

  it('no aporta chrome (sin navigation ni footer) y la ilustración es decorativa', () => {
    render(<NotFoundContent />)
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    const main = screen.getByRole('main')
    expect(main.querySelector('img[src*="generated-1781143385295"]')).not.toBeNull()
  })
})
