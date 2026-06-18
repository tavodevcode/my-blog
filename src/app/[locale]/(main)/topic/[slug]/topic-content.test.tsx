import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTopicWithPosts } from '@/lib/queries/get-topic-with-posts'
import type { TopicWithPosts } from '@/lib/queries/get-topic-with-posts'
import { renderWithIntl } from '@/test/render-intl'
import { TopicContent } from './topic-content'

// TopicContent es el Server Component pesado que la page streamea dentro de
// <Suspense> (f20): se mockea la capa de datos (patrón del test de la Home)
// y se renderiza el árbol ya resuelto con `await`.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-topic-with-posts', () => ({
  getTopicWithPosts: vi.fn(),
}))
vi.mock('@/lib/queries/get-bookmarked-post-ids', () => ({
  getBookmarkedPostIds: vi.fn(async () => []),
}))
// Las cards montan BookmarkButton (client island de la f11): mock de acciones.
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))
// notFound() de Next lanza: aquí un sentinel verificable.
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

type TopicPost = TopicWithPosts['posts'][number]

function makeTopicPost (n: number, clapTotal: number): TopicPost {
  return {
    id: `00000000-0000-4000-a000-00000000000${n}`,
    title: `Historia ${n}`,
    slug: `historia-${n}`,
    excerpt: `Excerpt de la historia ${n}`,
    content: 'palabra '.repeat(220),
    cover_image: '/images/generated-1781129325239.png',
    published_at: `2026-05-${String(10 + n)}T09:00:00Z`,
    author: {
      username: 'mayalinde',
      name: 'Maya Linde',
      avatar_url: '/images/generated-1781140626268.png',
    },
    topics: [
      { name: 'Poetry', slug: 'poetry' },
      { name: 'Craft', slug: 'craft' },
    ],
    clapTotal,
  } as TopicPost
}

const TOPIC: TopicWithPosts = {
  id: 'topic-poetry',
  name: 'Poetry',
  slug: 'poetry',
  description: 'Versos, ritmo y la palabra exacta.',
  // historia-2 es la más aplaudida: featured; el grid ordena 3 > 1 por claps.
  posts: [makeTopicPost(1, 0), makeTopicPost(2, 20), makeTopicPost(3, 5)],
} as TopicWithPosts

async function renderTopicContent (slug = 'poetry') {
  renderWithIntl(await TopicContent({ slug }))
}

describe('TopicContent (/topic/[slug])', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getTopicWithPosts).mockResolvedValue(TOPIC)
  })

  it('renderiza el header del topic: kicker, h1, descripción y stats reales', async () => {
    await renderTopicContent()
    expect(screen.getByText('TEMA')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Poetry' })).toBeInTheDocument()
    expect(screen.getByText('Versos, ritmo y la palabra exacta.')).toBeInTheDocument()
    // 3 posts del mismo autor → "3 stories · 1 writer", de los datos reales.
    expect(screen.getByText(/3 historias/)).toHaveTextContent('1 autor')
    expect(screen.getByRole('button', { name: 'Seguir tema' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Compartir' })).toBeDisabled()
  })

  it('RELATED enlaza los topics co-ocurrentes (Craft comparte los 3 posts)', async () => {
    await renderTopicContent()
    expect(screen.getByText('RELACIONADOS')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Craft' })).toHaveAttribute('href', '/topic/craft')
  })

  it('el featured es el post con más claps del topic, con su CTA al post', async () => {
    await renderTopicContent()
    const featured = screen.getByRole('region', { name: 'Historia destacada' })
    expect(within(featured).getByText('Destacada')).toHaveClass('bg-accent-primary')
    expect(
      within(featured).getByRole('heading', { level: 2, name: 'Historia 2' })
    ).toBeInTheDocument()
    expect(within(featured).getByRole('link', { name: 'Leer la historia' })).toHaveAttribute(
      'href', '/post/historia-2'
    )
  })

  it('el grid Trending ordena por claps desc y excluye el featured', async () => {
    await renderTopicContent()
    const grid = screen.getByRole('region', { name: 'Historias en Poetry' })
    const headings = within(grid).getAllByRole('heading', { level: 3 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Historia 3', 'Historia 1',
    ])
    expect(within(grid).queryByText('Historia 2')).toBeNull()
  })

  it('los tabs son presentacionales con "Trending" activo, sin botones falsos', async () => {
    await renderTopicContent()
    const grid = screen.getByRole('region', { name: 'Historias en Poetry' })
    expect(within(grid).getByText('En tendencia')).toHaveClass('font-semibold')
    for (const label of ['Recientes', 'Lo mejor del mes']) {
      expect(within(grid).getByText(label)).toBeInTheDocument()
      expect(within(grid).queryByRole('button', { name: label })).toBeNull()
    }
  })

  it('un topic sin posts no rompe: header con ceros, sin featured ni grid', async () => {
    vi.mocked(getTopicWithPosts).mockResolvedValue({ ...TOPIC, posts: [] })
    await renderTopicContent()
    expect(screen.getByText(/0 historias/)).toHaveTextContent('0 autores')
    expect(screen.queryByRole('region', { name: 'Historia destacada' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Historias en Poetry' })).toBeNull()
  })

  it('responde notFound() si el topic desaparece entre la page y el contenido', async () => {
    vi.mocked(getTopicWithPosts).mockResolvedValue(null)
    await expect(renderTopicContent('no-existe')).rejects.toThrow('NEXT_NOT_FOUND')
  })
})
