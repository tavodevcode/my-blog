import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DashboardTabs } from './dashboard-tabs'

// Mockeamos TransitionLink con un drop-in que reenvía las props relevantes a un
// <a> real y expone `scroll` como data-scroll. Así asertamos de forma robusta
// que las tabs pasan scroll={false} (f51) sin depender del comportamiento
// interno de next/link, conservando href/aria-current/clases para el resto.
vi.mock('./transition-link', () => ({
  TransitionLink: ({ href, scroll, children, ...rest }: ComponentProps<'a'> & { scroll?: boolean }) => (
    <a href={typeof href === 'string' ? href : undefined} data-scroll={String(scroll)} {...rest}>
      {children}
    </a>
  ),
}))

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

  // f51: las tabs navegan a la misma ruta (solo cambia ?tab=). Cada tab debe
  // pasar scroll={false} para que Next NO resetee el scroll al tope al cambiar.
  it('cada tab pasa scroll={false} para no saltar al inicio al cambiar (f51)', () => {
    render(<DashboardTabs active='published' publishedCount={5} draftsCount={2} archivedCount={3} />)
    for (const name of ['Published (5)', 'Drafts (2)', 'Archived (3)']) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('data-scroll', 'false')
    }
  })
})
