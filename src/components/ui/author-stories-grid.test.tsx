import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PostCardPost } from './post-card'
import { renderWithIntl } from '@/test/render-intl'
import { AuthorStoriesGrid } from './author-stories-grid'

// El BookmarkButton de cada card (f11) importa las Server Actions: mock.
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))

function makePosts (count: number): PostCardPost[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `id-post-${i + 1}`,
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

describe('AuthorStoriesGrid', () => {
  it('muestra como máximo 4 posts inicialmente en grid de 2 columnas', () => {
    const { container } = renderWithIntl(<AuthorStoriesGrid posts={makePosts(6)} />)
    expect(screen.getAllByRole('article')).toHaveLength(4)
    expect(screen.queryByRole('heading', { name: 'Post 5' })).toBeNull()
    expect(container.querySelector('.grid')).toHaveClass('grid-cols-2')
  })

  it('"Show all N stories" lleva el total real, expande y desaparece', async () => {
    const user = userEvent.setup()
    renderWithIntl(<AuthorStoriesGrid posts={makePosts(6)} />)

    await user.click(screen.getByRole('button', { name: 'Ver las 6 historias' }))

    expect(screen.getAllByRole('article')).toHaveLength(6)
    expect(screen.getByRole('heading', { name: 'Post 6' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ver las/ })).toBeNull()
  })

  it('no renderiza el botón con 4 posts o menos', () => {
    renderWithIntl(<AuthorStoriesGrid posts={makePosts(4)} />)
    expect(screen.getAllByRole('article')).toHaveLength(4)
    expect(screen.queryByRole('button', { name: /Ver las/ })).toBeNull()
  })

  it('sin posts muestra el estado vacío honesto en vez de una columna en blanco', () => {
    renderWithIntl(<AuthorStoriesGrid posts={[]} />)
    expect(screen.getByText('Aún no hay historias.')).toHaveClass('text-text-muted')
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('bookmarkedPostIds marca como guardadas solo las cards correspondientes', () => {
    renderWithIntl(<AuthorStoriesGrid posts={makePosts(2)} bookmarkedPostIds={['id-post-2']} />)
    expect(screen.getByRole('button', { name: 'Guardar Post 2' }))
      .toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Guardar Post 1' }))
      .toHaveAttribute('aria-pressed', 'false')
  })
})
