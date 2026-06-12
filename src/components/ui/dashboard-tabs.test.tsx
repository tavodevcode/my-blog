import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardTabs } from './dashboard-tabs'

describe('DashboardTabs', () => {
  it('Published y Drafts son links reales con counts, navegables por ?tab=', () => {
    render(<DashboardTabs active='published' publishedCount={5} draftsCount={2} />)
    expect(screen.getByRole('link', { name: 'Published (5)' })).toHaveAttribute(
      'href', '/dashboard'
    )
    expect(screen.getByRole('link', { name: 'Drafts (2)' })).toHaveAttribute(
      'href', '/dashboard?tab=drafts'
    )
  })

  it('el tab activo lleva semibold + underline accent y aria-current', () => {
    render(<DashboardTabs active='published' publishedCount={5} draftsCount={2} />)
    const published = screen.getByRole('link', { name: 'Published (5)' })
    expect(published).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Published (5)')).toHaveClass('font-semibold', 'text-text-primary')
    expect(published.querySelector('[aria-hidden]')).toHaveClass('bg-accent-primary')

    const drafts = screen.getByRole('link', { name: 'Drafts (2)' })
    expect(drafts).not.toHaveAttribute('aria-current')
    expect(screen.getByText('Drafts (2)')).toHaveClass('text-text-muted')
  })

  it('con active=drafts el underline se mueve al tab Drafts', () => {
    render(<DashboardTabs active='drafts' publishedCount={5} draftsCount={2} />)
    expect(screen.getByText('Drafts (2)')).toHaveClass('font-semibold')
    expect(screen.getByText('Published (5)')).toHaveClass('text-text-muted')
  })

  it('Archived es presentacional muted: ni link ni botón (no existe en el esquema)', () => {
    render(<DashboardTabs active='published' publishedCount={5} draftsCount={2} />)
    expect(screen.getByText('Archived')).toHaveClass('text-text-muted')
    expect(screen.queryByRole('link', { name: 'Archived' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Archived' })).toBeNull()
  })
})
