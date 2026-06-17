import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardTabs } from './dashboard-tabs'

describe('DashboardTabs', () => {
  it('Published, Drafts y Archived son links reales con counts, navegables por ?tab=', () => {
    render(<DashboardTabs active='published' publishedCount={5} draftsCount={2} archivedCount={3} />)
    expect(screen.getByRole('link', { name: 'Published (5)' })).toHaveAttribute(
      'href', '/dashboard'
    )
    expect(screen.getByRole('link', { name: 'Drafts (2)' })).toHaveAttribute(
      'href', '/dashboard?tab=drafts'
    )
    expect(screen.getByRole('link', { name: 'Archived (3)' })).toHaveAttribute(
      'href', '/dashboard?tab=archived'
    )
  })

  it('el tab activo lleva semibold + underline accent y aria-current', () => {
    render(<DashboardTabs active='published' publishedCount={5} draftsCount={2} archivedCount={3} />)
    const published = screen.getByRole('link', { name: 'Published (5)' })
    expect(published).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Published (5)')).toHaveClass('font-semibold', 'text-text-primary')
    expect(published.querySelector('[aria-hidden]')).toHaveClass('bg-accent-primary')

    const drafts = screen.getByRole('link', { name: 'Drafts (2)' })
    expect(drafts).not.toHaveAttribute('aria-current')
    expect(screen.getByText('Drafts (2)')).toHaveClass('text-text-muted')
  })

  it('con active=drafts el underline se mueve al tab Drafts', () => {
    render(<DashboardTabs active='drafts' publishedCount={5} draftsCount={2} archivedCount={3} />)
    expect(screen.getByText('Drafts (2)')).toHaveClass('font-semibold')
    expect(screen.getByText('Published (5)')).toHaveClass('text-text-muted')
  })

  it('con active=archived el tab Archived queda activo (f46: ya no es inerte)', () => {
    render(<DashboardTabs active='archived' publishedCount={5} draftsCount={2} archivedCount={3} />)
    const archived = screen.getByRole('link', { name: 'Archived (3)' })
    expect(archived).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Archived (3)')).toHaveClass('font-semibold', 'text-text-primary')
    expect(archived.querySelector('[aria-hidden]')).toHaveClass('bg-accent-primary')
  })
})
