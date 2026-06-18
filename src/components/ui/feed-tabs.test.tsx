import { screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithIntl } from '@/test/render-intl'
import { FeedTabs } from './feed-tabs'

// Mockeamos TransitionLink con un drop-in que reenvía las props relevantes a un
// <a> real y expone `scroll` como data-scroll. Así asertamos de forma robusta
// que las tabs pasan scroll={false} (f51) sin depender del comportamiento
// interno de next/link (que no refleja `scroll` como atributo del DOM), y a la
// vez conservamos href/aria-current/clases para el resto de las aserciones.
vi.mock('./transition-link', () => ({
  TransitionLink: ({ href, scroll, children, ...rest }: ComponentProps<'a'> & { scroll?: boolean }) => (
    <a href={typeof href === 'string' ? href : undefined} data-scroll={String(scroll)} {...rest}>
      {children}
    </a>
  ),
}))

describe('FeedTabs', () => {
  it('renderiza Latest/Popular/Following como enlaces con su ?feed=', () => {
    renderWithIntl(<FeedTabs active='latest' />)
    const nav = screen.getByRole('navigation', { name: 'Pestañas del feed' })
    expect(within(nav).getByRole('link', { name: 'Recientes' })).toHaveAttribute('href', '/')
    expect(within(nav).getByRole('link', { name: 'Populares' })).toHaveAttribute('href', '/?feed=popular')
    expect(within(nav).getByRole('link', { name: 'Siguiendo' })).toHaveAttribute('href', '/?feed=following')
  })

  it('NO renderiza la pestaña Audio (no hay modelo de audio)', () => {
    renderWithIntl(<FeedTabs active='latest' />)
    expect(screen.queryByRole('link', { name: 'Audio' })).toBeNull()
    expect(screen.queryByText('Audio')).toBeNull()
  })

  it('marca el tab activo con aria-current=page y font-semibold según el param', () => {
    renderWithIntl(<FeedTabs active='popular' />)
    const nav = screen.getByRole('navigation', { name: 'Pestañas del feed' })
    const popular = within(nav).getByRole('link', { name: 'Populares' })
    expect(popular).toHaveAttribute('aria-current', 'page')
    expect(within(popular).getByText('Populares')).toHaveClass('font-semibold')
    // Los demás no están activos.
    const latest = within(nav).getByRole('link', { name: 'Recientes' })
    expect(latest).not.toHaveAttribute('aria-current')
    expect(within(latest).getByText('Recientes')).not.toHaveClass('font-semibold')
  })

  it('cada valor del param marca su propio tab activo', () => {
    const { rerender } = renderWithIntl(<FeedTabs active='following' />)
    expect(
      within(screen.getByRole('link', { name: 'Siguiendo' })).getByText('Siguiendo')
    ).toHaveClass('font-semibold')

    rerender(<FeedTabs active='latest' />)
    expect(
      within(screen.getByRole('link', { name: 'Recientes' })).getByText('Recientes')
    ).toHaveClass('font-semibold')
  })

  // f51: el cambio de pestaña navega a la misma ruta (solo cambia ?feed=). Cada
  // tab debe pasar scroll={false} para que Next NO resetee el scroll al tope.
  it('cada tab pasa scroll={false} para no saltar al inicio al cambiar (f51)', () => {
    renderWithIntl(<FeedTabs active='latest' />)
    const nav = screen.getByRole('navigation', { name: 'Pestañas del feed' })
    for (const name of ['Recientes', 'Populares', 'Siguiendo']) {
      expect(within(nav).getByRole('link', { name })).toHaveAttribute('data-scroll', 'false')
    }
  })
})
