import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAuthorPosts } from '@/lib/queries/get-author-posts'
import { getAuthorStats } from '@/lib/queries/get-author-stats'
import { getFollowerCount } from '@/lib/queries/get-following'
import type { Author } from '@/lib/queries/get-author-by-username'
import { renderWithIntl } from '@/test/render-intl'
import { AuthorProfileContent } from './profile-content'

// AuthorProfileContent es el Server Component pesado que la page streamea
// dentro de <Suspense> (f20): se mockea la capa de datos (patrón del test
// de TopicContent) y se renderiza el árbol ya resuelto con `await`.
// auth.getUser resuelve el viewer (estado del botón Follow, f48): anónimo aquí.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: vi.fn(async () => ({ data: { user: null } })) },
  })),
}))
vi.mock('@/lib/queries/get-author-posts', () => ({
  getAuthorPosts: vi.fn(),
}))
vi.mock('@/lib/queries/get-author-stats', () => ({
  getAuthorStats: vi.fn(),
}))
vi.mock('@/lib/queries/get-bookmarked-post-ids', () => ({
  getBookmarkedPostIds: vi.fn(async () => []),
}))
// Follows (f48): conteo de followers y estado del viewer.
vi.mock('@/lib/queries/get-following', () => ({
  getFollowerCount: vi.fn(async () => 0),
  isFollowing: vi.fn(async () => false),
}))
// Las cards montan BookmarkButton (f11) y el header monta FollowButton (f48):
// mock de las acciones de cliente.
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))
vi.mock('@/lib/actions/follow', () => ({
  followAuthorAction: vi.fn(),
  unfollowAuthorAction: vi.fn(),
}))

type AuthorPost = Awaited<ReturnType<typeof getAuthorPosts>>[number]

const AUTHOR = {
  id: '00000000-0000-4000-a000-000000000001',
  username: 'mayalinde',
  name: 'Maya Linde',
  bio: 'Escribe despacio.',
  avatar_url: '/images/generated-1781140626268.png',
  created_at: '2025-11-02T09:00:00Z',
} as Author

function makeAuthorPost (n: number): AuthorPost {
  return {
    id: `00000000-0000-4000-a000-00000000000${n}`,
    title: `Historia ${n}`,
    slug: `historia-${n}`,
    excerpt: `Excerpt de la historia ${n}`,
    content: 'palabra '.repeat(200),
    cover_image: null,
    published_at: `2026-05-${String(10 + n)}T09:00:00Z`,
    author: {
      username: 'mayalinde',
      name: 'Maya Linde',
      avatar_url: null,
    },
    topics: [{ name: 'Poetry', slug: 'poetry' }],
  } as AuthorPost
}

describe('AuthorProfileContent (/author/[username])', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getAuthorPosts).mockResolvedValue([makeAuthorPost(1), makeAuthorPost(2)])
    vi.mocked(getAuthorStats).mockResolvedValue({ stories: 2, claps: 20 })
    vi.mocked(getFollowerCount).mockResolvedValue(8)
  })

  it('renderiza header (nombre, bio, stats con followers reales f48), stories y about card', async () => {
    renderWithIntl(await AuthorProfileContent({ author: AUTHOR }))
    expect(screen.getByRole('heading', { level: 1, name: 'Maya Linde' })).toBeInTheDocument()
    expect(screen.getByText('Escribe despacio.')).toBeInTheDocument()
    // Stat de followers desde la DB (f48), no claps.
    expect(screen.getByText(/2 historias/)).toHaveTextContent('8 seguidores')
    // Botón Follow real cableado (anon: la action redirige a /signin al pulsar).
    expect(screen.getByRole('button', { name: 'Seguir a Maya Linde' })).toBeEnabled()
    expect(screen.getByRole('heading', { level: 3, name: 'Historia 1' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Historia 2' })).toBeInTheDocument()
    // WRITES ABOUT con los topics distinct de sus posts (el link "Poetry"
    // aparece también como pill en cada card: se validan todos).
    expect(screen.getByText('ESCRIBE SOBRE')).toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'Poetry' })) {
      expect(link).toHaveAttribute('href', '/topic/poetry')
    }
  })
})
