import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getFeaturedPosts } from '@/lib/queries/get-featured-posts'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import type { FeaturedPost } from '@/lib/queries/get-featured-posts'
import type { FeedPost } from '@/lib/queries/get-feed-posts'
import HomePage from './page'

// La page es un Server Component: se mockea la capa de datos (lib/queries +
// cliente supabase) y se renderiza el árbol ya resuelto con `await`.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-feed-posts', () => ({
  getFeedPosts: vi.fn(),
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

async function renderHome (feedCount = 7) {
  vi.mocked(getFeedPosts).mockResolvedValue(
    Array.from({ length: feedCount }, (_, i) => makeFeedPost(i + 1))
  )
  vi.mocked(getFeaturedPosts).mockResolvedValue([FEATURED])
  render(await HomePage())
}

describe('Home (/)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renderiza el hero del diseño: kicker, título, sub y CTAs', async () => {
    await renderHome()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Stories worth slowing down for' })
    ).toBeInTheDocument()
    expect(screen.getByText('New stories every morning')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start reading' })).toHaveAttribute('href', '#latest')
    expect(screen.getByRole('link', { name: 'Become a writer' })).toHaveAttribute('href', '/signup')
    expect(screen.getByText('2,400 writers · 18k weekly readers')).toBeInTheDocument()
  })

  it('renderiza el featured con TagPill destacada y link al post', async () => {
    await renderHome()
    const featured = screen.getByRole('region', { name: 'Featured story' })
    expect(within(featured).getByText('Featured')).toHaveClass('bg-accent-primary')
    expect(
      within(featured).getByRole('heading', {
        name: 'What the lighthouse keeper taught me about attention',
      })
    ).toBeInTheDocument()
    expect(within(featured).getByRole('link', { name: 'Read the story' })).toHaveAttribute(
      'href',
      '/post/lighthouse-keeper'
    )
    // f13: el pill del topic enlaza a su topic; el pill "Featured" no es link.
    expect(within(featured).getByRole('link', { name: 'Essays' })).toHaveAttribute(
      'href',
      '/topic/essays'
    )
    expect(within(featured).queryByRole('link', { name: 'Featured' })).toBeNull()
  })

  it('el feed muestra los posts de getFeedPosts (6 iniciales + Show more honesto)', async () => {
    await renderHome(7)
    const feed = screen.getByRole('region', { name: 'Latest stories' })
    expect(within(feed).getAllByRole('article')).toHaveLength(6)
    expect(within(feed).getByRole('heading', { name: 'Historia 1' })).toBeInTheDocument()
    expect(within(feed).getByRole('button', { name: 'Show more stories' })).toBeInTheDocument()
    expect(vi.mocked(getFeedPosts)).toHaveBeenCalledTimes(1)
  })

  it('los tabs son presentacionales: "Latest" activo y el resto sin botones falsos', async () => {
    await renderHome()
    const feed = screen.getByRole('region', { name: 'Latest stories' })
    expect(within(feed).getByText('Latest')).toHaveClass('font-semibold')
    for (const label of ['Popular', 'Following', 'Audio']) {
      expect(within(feed).getByText(label)).toBeInTheDocument()
      expect(within(feed).queryByRole('button', { name: label })).toBeNull()
      expect(within(feed).queryByRole('link', { name: label })).toBeNull()
    }
  })

  it('renderiza la newsletter visual con input labeled y submit deshabilitado', async () => {
    await renderHome()
    const newsletter = screen.getByRole('region', { name: 'Newsletter' })
    expect(within(newsletter).getByText('One good story, every Sunday')).toBeInTheDocument()
    expect(within(newsletter).getByLabelText('Email address')).toHaveAttribute('type', 'email')
    expect(within(newsletter).getByRole('button', { name: 'Subscribe' })).toBeDisabled()
  })

  it('excluye del feed el post destacado para no duplicar la story ni el view-transition-name (f25)', async () => {
    // El destacado (más clapeado) puede ser también de los más recientes: el
    // feed de abajo no debe repetirlo (post-cover/title-<slug> debe ser único).
    const featuredAlsoInFeed = { ...makeFeedPost(3), slug: 'lighthouse-keeper', title: 'Repetido' }
    vi.mocked(getFeedPosts).mockResolvedValue([
      makeFeedPost(1),
      featuredAlsoInFeed as FeedPost,
      makeFeedPost(2),
    ])
    vi.mocked(getFeaturedPosts).mockResolvedValue([FEATURED])
    render(await HomePage())
    const feed = screen.getByRole('region', { name: 'Latest stories' })
    // El featured sigue en su sección; en el feed no aparece la card repetida.
    expect(within(feed).queryByRole('heading', { name: 'Repetido' })).toBeNull()
    expect(within(feed).getByRole('heading', { name: 'Historia 1' })).toBeInTheDocument()
  })

  it('sin post destacado no renderiza la sección Featured (sin estados rotos)', async () => {
    vi.mocked(getFeedPosts).mockResolvedValue([makeFeedPost(1)])
    vi.mocked(getFeaturedPosts).mockResolvedValue([])
    render(await HomePage())
    expect(screen.queryByRole('region', { name: 'Featured story' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Latest stories' })).toBeInTheDocument()
  })
})
