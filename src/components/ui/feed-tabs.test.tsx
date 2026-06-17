import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FeedTabs } from './feed-tabs'

// TransitionLink usa el provider de View Transitions; fuera de él cae a <Link>
// nativo (router null), que en jsdom renderiza un <a href> normal — suficiente
// para asertar hrefs y estado activo sin montar el provider.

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
})
