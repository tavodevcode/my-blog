import { render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'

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
    render(<FeedTabs active='latest' />)
    const nav = screen.getByRole('navigation', { name: 'Feed tabs' })
    expect(within(nav).getByRole('link', { name: 'Latest' })).toHaveAttribute('href', '/')
    expect(within(nav).getByRole('link', { name: 'Popular' })).toHaveAttribute('href', '/?feed=popular')
    expect(within(nav).getByRole('link', { name: 'Following' })).toHaveAttribute('href', '/?feed=following')
  })

  it('NO renderiza la pestaña Audio (no hay modelo de audio)', () => {
    render(<FeedTabs active='latest' />)
    expect(screen.queryByRole('link', { name: 'Audio' })).toBeNull()
    expect(screen.queryByText('Audio')).toBeNull()
  })

  it('marca el tab activo con aria-current=page y font-semibold según el param', () => {
    render(<FeedTabs active='popular' />)
    const nav = screen.getByRole('navigation', { name: 'Feed tabs' })
    const popular = within(nav).getByRole('link', { name: 'Popular' })
    expect(popular).toHaveAttribute('aria-current', 'page')
    expect(within(popular).getByText('Popular')).toHaveClass('font-semibold')
    // Los demás no están activos.
    const latest = within(nav).getByRole('link', { name: 'Latest' })
    expect(latest).not.toHaveAttribute('aria-current')
    expect(within(latest).getByText('Latest')).not.toHaveClass('font-semibold')
  })

  it('cada valor del param marca su propio tab activo', () => {
    const { rerender } = render(<FeedTabs active='following' />)
    expect(
      within(screen.getByRole('link', { name: 'Following' })).getByText('Following')
    ).toHaveClass('font-semibold')

    rerender(<FeedTabs active='latest' />)
    expect(
      within(screen.getByRole('link', { name: 'Latest' })).getByText('Latest')
    ).toHaveClass('font-semibold')
  })

  // f51: el cambio de pestaña navega a la misma ruta (solo cambia ?feed=). Cada
  // tab debe pasar scroll={false} para que Next NO resetee el scroll al tope.
  it('cada tab pasa scroll={false} para no saltar al inicio al cambiar (f51)', () => {
    render(<FeedTabs active='latest' />)
    const nav = screen.getByRole('navigation', { name: 'Feed tabs' })
    for (const name of ['Latest', 'Popular', 'Following']) {
      expect(within(nav).getByRole('link', { name })).toHaveAttribute('data-scroll', 'false')
    }
  })
})
