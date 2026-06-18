import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PostCardPost } from './post-card'
import { renderWithIntl } from '@/test/render-intl'
import { FeedGrid } from './feed-grid'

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

describe('FeedGrid', () => {
  it('muestra como máximo 6 posts inicialmente (2 filas del diseño)', () => {
    renderWithIntl(<FeedGrid posts={makePosts(8)} />)
    expect(screen.getAllByRole('article')).toHaveLength(6)
    expect(screen.getByRole('heading', { name: 'Post 6' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Post 7' })).toBeNull()
  })

  it('"Show more stories" expande los posts ya cargados y desaparece al agotarlos', async () => {
    const user = userEvent.setup()
    renderWithIntl(<FeedGrid posts={makePosts(8)} />)

    await user.click(screen.getByRole('button', { name: 'Ver más historias' }))

    expect(screen.getAllByRole('article')).toHaveLength(8)
    expect(screen.getByRole('heading', { name: 'Post 8' })).toBeInTheDocument()
    // Honestidad: sin más posts que mostrar, el botón no se renderiza.
    expect(screen.queryByRole('button', { name: 'Ver más historias' })).toBeNull()
  })

  it('no renderiza el botón cuando no hay más de 6 posts', () => {
    renderWithIntl(<FeedGrid posts={makePosts(3)} />)
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: 'Ver más historias' })).toBeNull()
  })

  it('el grid es de 3 columnas desktop y 1 columna <768px (M Feed rqTYe, f21)', () => {
    const { container } = renderWithIntl(<FeedGrid posts={makePosts(3)} />)
    expect(container.querySelector('.grid')).toHaveClass(
      'grid-cols-3', 'max-md:grid-cols-1', 'max-md:gap-y-8'
    )
  })

  it('bookmarkedPostIds marca como guardadas solo las cards correspondientes', () => {
    renderWithIntl(<FeedGrid posts={makePosts(3)} bookmarkedPostIds={['id-post-2']} />)

    expect(screen.getByRole('button', { name: 'Guardar Post 2' }))
      .toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Guardar Post 1' }))
      .toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Guardar Post 3' }))
      .toHaveAttribute('aria-pressed', 'false')
  })
})
