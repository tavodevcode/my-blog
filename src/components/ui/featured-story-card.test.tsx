import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { PostCardPost } from './post-card'
import { FeaturedStoryCard } from './featured-story-card'

// 440 palabras a 220 wpm -> "2 min read"
const CONTENT_440_WORDS = Array.from({ length: 440 }, (_, i) => `palabra${i}`).join(' ')

function makePost (overrides: Partial<PostCardPost> = {}): PostCardPost {
  return {
    id: 'post-atlas',
    slug: 'my-grandmothers-atlas',
    title: "My grandmother's atlas had countries that no longer exist",
    excerpt: 'On inherited maps, borders that moved, and the comfort of outdated knowledge.',
    content: CONTENT_440_WORDS,
    cover_image: '/images/generated-1781129325239.png',
    published_at: '2026-06-02T09:00:00Z',
    author: {
      name: 'Lena Horvat',
      avatar_url: '/images/generated-1781140626268.png',
    },
    topics: [{ name: 'Essays', slug: 'essays' }],
    ...overrides,
  }
}

describe('FeaturedStoryCard', () => {
  it('lleva las clases de microinteracción: entrada animada + hover-lift (f26)', () => {
    render(<FeaturedStoryCard post={makePost()} />)
    expect(screen.getByRole('article')).toHaveClass('motion-card-rise', 'motion-hover-lift')
  })

  it('renderiza la card con pills, título Playfair 36 y excerpt', () => {
    render(<FeaturedStoryCard post={makePost()} />)
    expect(screen.getByRole('article')).toHaveClass('shadow-featured', 'rounded-xl')
    expect(screen.getByText('Featured')).toHaveClass('bg-accent-primary')
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: "My grandmother's atlas had countries that no longer exist",
      })
    ).toHaveClass('font-heading', 'text-4xl', 'font-bold')
    expect(
      screen.getByText('On inherited maps, borders that moved, and the comfort of outdated knowledge.')
    ).toHaveClass('font-body', 'text-base')
  })

  it('el pill del topic enlaza a /topic/[slug] y el pill Featured NO es link', () => {
    render(<FeaturedStoryCard post={makePost()} />)
    expect(screen.getByRole('link', { name: 'Essays' })).toHaveAttribute('href', '/topic/essays')
    expect(screen.queryByRole('link', { name: 'Featured' })).toBeNull()
    expect(screen.getByText('Featured').tagName).toBe('SPAN')
  })

  it('"Read the story" navega a /post/[slug] con el crayon del Button', () => {
    render(<FeaturedStoryCard post={makePost()} />)
    const cta = screen.getByRole('link', { name: 'Read the story' })
    expect(cta).toHaveAttribute('href', '/post/my-grandmothers-atlas')
    expect(cta).toHaveClass('shadow-crayon', 'bg-surface-card')
  })

  it('muestra la meta del diseño: autor + "Jun 2 · 2 min read" con avatar 32', () => {
    const { container } = render(<FeaturedStoryCard post={makePost()} />)
    expect(screen.getByText('Lena Horvat')).toHaveClass('font-caption')
    expect(screen.getByText('Jun 2 · 2 min read')).toHaveClass('text-text-muted')
    expect(container.querySelector('img[width="32"]')).not.toBeNull()
    // A-001: el avatar del autor lleva el nombre como alt (retrato no decorativo).
    expect(screen.getByRole('img', { name: 'Lena Horvat' })).toHaveAttribute('width', '32')
  })

  it('sin cover_image deja el placeholder 560×414 surface-secondary sin <img>', () => {
    const { container } = render(<FeaturedStoryCard post={makePost({ cover_image: null })} />)
    const cover = container.querySelector('.bg-surface-secondary')
    expect(cover).toHaveClass('h-[414px]', 'w-[560px]')
    expect(cover?.querySelector('img')).toBeNull()
  })

  it('sin topic solo muestra el pill Featured (sin link roto)', () => {
    render(<FeaturedStoryCard post={makePost({ topics: [] })} />)
    expect(screen.getByText('Featured')).toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(1) // solo Read the story
  })

  it('<768px (M Featured rqTYe, f21): 1 columna con imagen 200h y sin CTA', () => {
    const { container } = render(<FeaturedStoryCard post={makePost()} />)
    expect(screen.getByRole('article')).toHaveClass('max-md:flex-col')
    expect(container.querySelector('.bg-surface-secondary')).toHaveClass(
      'max-md:h-[200px]', 'max-md:w-full'
    )
    // El frame mobile cierra la card en la meta: el CTA es solo desktop.
    expect(screen.getByRole('link', { name: 'Read the story' }).parentElement)
      .toHaveClass('max-md:hidden')
  })
})
