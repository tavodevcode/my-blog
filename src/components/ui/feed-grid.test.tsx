import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { PostCardPost } from './post-card'
import { FeedGrid } from './feed-grid'

function makePosts (count: number): PostCardPost[] {
  return Array.from({ length: count }, (_, i) => ({
    slug: `post-${i + 1}`,
    title: `Post ${i + 1}`,
    excerpt: `Excerpt del post ${i + 1}`,
    content: 'palabra '.repeat(200),
    cover_image: null,
    published_at: '2026-06-04T09:00:00Z',
    author: { name: 'Maya Linde', avatar_url: null },
    topics: [{ name: 'Essays', slug: 'essays' }],
  }))
}

describe('FeedGrid', () => {
  it('muestra como máximo 6 posts inicialmente (2 filas del diseño)', () => {
    render(<FeedGrid posts={makePosts(8)} />)
    expect(screen.getAllByRole('article')).toHaveLength(6)
    expect(screen.getByRole('heading', { name: 'Post 6' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Post 7' })).toBeNull()
  })

  it('"Show more stories" expande los posts ya cargados y desaparece al agotarlos', async () => {
    const user = userEvent.setup()
    render(<FeedGrid posts={makePosts(8)} />)

    await user.click(screen.getByRole('button', { name: 'Show more stories' }))

    expect(screen.getAllByRole('article')).toHaveLength(8)
    expect(screen.getByRole('heading', { name: 'Post 8' })).toBeInTheDocument()
    // Honestidad: sin más posts que mostrar, el botón no se renderiza.
    expect(screen.queryByRole('button', { name: 'Show more stories' })).toBeNull()
  })

  it('no renderiza el botón cuando no hay más de 6 posts', () => {
    render(<FeedGrid posts={makePosts(3)} />)
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: 'Show more stories' })).toBeNull()
  })
})
