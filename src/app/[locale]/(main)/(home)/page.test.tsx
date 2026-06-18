import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getFeaturedPosts } from '@/lib/queries/get-featured-posts'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import { getFollowingFeedPosts } from '@/lib/queries/get-following-feed-posts'
import { getPopularPosts } from '@/lib/queries/get-popular-posts'
import { createClient } from '@/lib/supabase/server'
import { renderWithIntl } from '@/test/render-intl'
import type { FeaturedPost } from '@/lib/queries/get-featured-posts'
import type { FeedPost } from '@/lib/queries/get-feed-posts'
import HomePage from './page'

// La page es un Server Component: se mockea la capa de datos (lib/queries +
// cliente supabase) y se renderiza el árbol ya resuelto con `await`.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))
vi.mock('@/lib/queries/get-feed-posts', () => ({
  getFeedPosts: vi.fn(),
}))
vi.mock('@/lib/queries/get-popular-posts', () => ({
  getPopularPosts: vi.fn(),
}))
vi.mock('@/lib/queries/get-following-feed-posts', () => ({
  getFollowingFeedPosts: vi.fn(),
}))
vi.mock('@/lib/queries/get-featured-posts', () => ({
  getFeaturedPosts: vi.fn(),
}))
// f11: la Home pide el batch de bookmarks y las cards montan BookmarkButton
// (que importa las Server Actions de engagement): ambos mockeados.
vi.mock('@/lib/queries/get-bookmarked-post-ids', () => ({
  getBookmarkedPostIds: vi.fn(async () => []),
}))
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))

function makeFeedPost (n: number): FeedPost {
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
    topics: [{ name: 'Essays', slug: 'essays' }],
  } as FeedPost
}

const FEATURED: FeaturedPost = {
  ...makeFeedPost(9),
  title: 'What the lighthouse keeper taught me about attention',
  slug: 'lighthouse-keeper',
  clapTotal: 20,
} as FeaturedPost

// Cliente supabase mockeado: por defecto anónimo (auth.getUser → null). Los
// tests de Following lo sobreescriben con un user para simular sesión.
function mockSupabase (userId: string | null = null) {
  vi.mocked(createClient).mockResolvedValue({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: userId === null ? null : { id: userId } },
      })),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- doble del cliente supabase en test
  } as any)
}

interface RenderHomeOptions {
  feedCount?: number
  feed?: string
  userId?: string | null
}

async function renderHome ({ feedCount = 7, feed, userId = null }: RenderHomeOptions = {}) {
  mockSupabase(userId)
  vi.mocked(getFeedPosts).mockResolvedValue(
    Array.from({ length: feedCount }, (_, i) => makeFeedPost(i + 1))
  )
  vi.mocked(getFeaturedPosts).mockResolvedValue([FEATURED])
  renderWithIntl(await HomePage({ searchParams: Promise.resolve(feed === undefined ? {} : { feed }) }))
}

describe('Home (/)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renderiza el hero del diseño: kicker, título, sub y CTAs', async () => {
    await renderHome()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Historias que merecen ir despacio' })
    ).toBeInTheDocument()
    expect(screen.getByText('Historias nuevas cada mañana')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Empezar a leer' })).toHaveAttribute('href', '#latest')
    expect(screen.getByRole('link', { name: 'Hazte autor' })).toHaveAttribute('href', '/signup')
    expect(screen.getByText('2.400 autores · 18 mil lectores semanales')).toBeInTheDocument()
  })

  it('renderiza el featured con TagPill destacada y link al post', async () => {
    await renderHome()
    const featured = screen.getByRole('region', { name: 'Historia destacada' })
    expect(within(featured).getByText('Destacada')).toHaveClass('bg-accent-primary')
    expect(
      within(featured).getByRole('heading', {
        name: 'What the lighthouse keeper taught me about attention',
      })
    ).toBeInTheDocument()
    expect(within(featured).getByRole('link', { name: 'Leer la historia' })).toHaveAttribute(
      'href',
      '/post/lighthouse-keeper'
    )
    // f13: el pill del topic enlaza a su topic; el pill "Featured" no es link.
    expect(within(featured).getByRole('link', { name: 'Essays' })).toHaveAttribute(
      'href',
      '/topic/essays'
    )
    expect(within(featured).queryByRole('link', { name: 'Destacada' })).toBeNull()
  })

  it('el feed muestra los posts de getFeedPosts (6 iniciales + Show more honesto)', async () => {
    await renderHome({ feedCount: 7 })
    const feed = screen.getByRole('region', { name: 'Historias' })
    expect(within(feed).getAllByRole('article')).toHaveLength(6)
    expect(within(feed).getByRole('heading', { name: 'Historia 1' })).toBeInTheDocument()
    expect(within(feed).getByRole('button', { name: 'Ver más historias' })).toBeInTheDocument()
    expect(vi.mocked(getFeedPosts)).toHaveBeenCalledTimes(1)
  })

  it('renderiza la newsletter visual con input labeled y submit deshabilitado', async () => {
    await renderHome()
    const newsletter = screen.getByRole('region', { name: 'Boletín' })
    expect(within(newsletter).getByText('Una buena historia, cada domingo')).toBeInTheDocument()
    expect(within(newsletter).getByLabelText('Correo electrónico')).toHaveAttribute('type', 'email')
    expect(within(newsletter).getByRole('button', { name: 'Suscribirme' })).toBeDisabled()
  })

  it('excluye del feed el post destacado para no duplicar la story ni el view-transition-name (f25)', async () => {
    // El destacado (más clapeado) puede ser también de los más recientes: el
    // feed de abajo no debe repetirlo (post-cover/title-<slug> debe ser único).
    mockSupabase()
    const featuredAlsoInFeed = { ...makeFeedPost(3), slug: 'lighthouse-keeper', title: 'Repetido' }
    vi.mocked(getFeedPosts).mockResolvedValue([
      makeFeedPost(1),
      featuredAlsoInFeed as FeedPost,
      makeFeedPost(2),
    ])
    vi.mocked(getFeaturedPosts).mockResolvedValue([FEATURED])
    renderWithIntl(await HomePage({ searchParams: Promise.resolve({}) }))
    const feed = screen.getByRole('region', { name: 'Historias' })
    // El featured sigue en su sección; en el feed no aparece la card repetida.
    expect(within(feed).queryByRole('heading', { name: 'Repetido' })).toBeNull()
    expect(within(feed).getByRole('heading', { name: 'Historia 1' })).toBeInTheDocument()
  })

  it('sin post destacado no renderiza la sección Featured (sin estados rotos)', async () => {
    mockSupabase()
    vi.mocked(getFeedPosts).mockResolvedValue([makeFeedPost(1)])
    vi.mocked(getFeaturedPosts).mockResolvedValue([])
    renderWithIntl(await HomePage({ searchParams: Promise.resolve({}) }))
    expect(screen.queryByRole('region', { name: 'Historia destacada' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Historias' })).toBeInTheDocument()
  })

  describe('tabs del feed (?feed=, f49)', () => {
    it('las tabs son enlaces con el ?feed= correcto y Latest activo por defecto', async () => {
      await renderHome()
      const tabs = screen.getByRole('navigation', { name: 'Pestañas del feed' })
      const latest = within(tabs).getByRole('link', { name: 'Recientes' })
      expect(latest).toHaveAttribute('href', '/')
      expect(latest).toHaveAttribute('aria-current', 'page')
      expect(within(tabs).getByRole('link', { name: 'Populares' })).toHaveAttribute('href', '/?feed=popular')
      expect(within(tabs).getByRole('link', { name: 'Siguiendo' })).toHaveAttribute('href', '/?feed=following')
      // El tab activo lleva el subrayado accent (font-semibold como el "Latest" de la f6).
      expect(within(tabs).getByText('Recientes')).toHaveClass('font-semibold')
    })

    it('la pestaña Audio ya NO se renderiza (no hay modelo de audio)', async () => {
      await renderHome()
      expect(screen.queryByRole('link', { name: 'Audio' })).toBeNull()
      expect(screen.queryByText('Audio')).toBeNull()
    })

    it('?feed=popular usa getPopularPosts y marca Popular como activo', async () => {
      mockSupabase()
      vi.mocked(getPopularPosts).mockResolvedValue([makeFeedPost(1), makeFeedPost(2)])
      vi.mocked(getFeaturedPosts).mockResolvedValue([])
      renderWithIntl(await HomePage({ searchParams: Promise.resolve({ feed: 'popular' }) }))
      expect(vi.mocked(getPopularPosts)).toHaveBeenCalledTimes(1)
      expect(vi.mocked(getFeedPosts)).not.toHaveBeenCalled()
      const tabs = screen.getByRole('navigation', { name: 'Pestañas del feed' })
      expect(within(tabs).getByRole('link', { name: 'Populares' })).toHaveAttribute('aria-current', 'page')
      expect(within(tabs).getByText('Populares')).toHaveClass('font-semibold')
      expect(screen.getByRole('heading', { name: 'Historia 1' })).toBeInTheDocument()
    })

    it('?feed=following logueado con seguidos usa getFollowingFeedPosts y los muestra', async () => {
      mockSupabase('viewer-id')
      vi.mocked(getFollowingFeedPosts).mockResolvedValue([makeFeedPost(1)])
      vi.mocked(getFeaturedPosts).mockResolvedValue([])
      renderWithIntl(await HomePage({ searchParams: Promise.resolve({ feed: 'following' }) }))
      expect(vi.mocked(getFollowingFeedPosts)).toHaveBeenCalledWith(expect.anything(), 'viewer-id')
      const tabs = screen.getByRole('navigation', { name: 'Pestañas del feed' })
      expect(within(tabs).getByRole('link', { name: 'Siguiendo' })).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('heading', { name: 'Historia 1' })).toBeInTheDocument()
    })

    it('?feed=following anónimo muestra el prompt de sign-in (sin tocar la query)', async () => {
      mockSupabase(null)
      vi.mocked(getFeaturedPosts).mockResolvedValue([])
      renderWithIntl(await HomePage({ searchParams: Promise.resolve({ feed: 'following' }) }))
      expect(vi.mocked(getFollowingFeedPosts)).not.toHaveBeenCalled()
      expect(
        screen.getByRole('heading', { name: 'Historias de autores que sigues' })
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/signin')
    })

    it('?feed=following logueado sin seguidos muestra el empty state "Find writers"', async () => {
      mockSupabase('viewer-id')
      vi.mocked(getFollowingFeedPosts).mockResolvedValue([])
      vi.mocked(getFeaturedPosts).mockResolvedValue([])
      renderWithIntl(await HomePage({ searchParams: Promise.resolve({ feed: 'following' }) }))
      expect(screen.getByRole('heading', { name: 'Aquí todavía no hay nadie' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Buscar autores' })).toHaveAttribute('href', '/authors')
    })
  })
})
