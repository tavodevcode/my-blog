import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getFollowingAuthorIds } from '@/lib/queries/get-following'
import { getTopTopics } from '@/lib/queries/get-top-topics'
import { searchAuthors } from '@/lib/queries/search-authors'
import { searchPosts } from '@/lib/queries/search-posts'
import { searchTopics } from '@/lib/queries/search-topics'
import type { SearchAuthor } from '@/lib/queries/search-authors'
import type { SearchPost } from '@/lib/queries/search-posts'
import { renderWithIntl } from '@/test/render-intl'
import SearchPage, { generateMetadata } from './page'

// La page es un Server Component: se mockea la capa de datos (patrón del
// test de la Topic Page) y se renderiza el árbol ya resuelto con `await`.
// El cliente expone auth.getUser (la page resuelve el viewer para el estado
// del botón Follow de las cards de autor, f52); por defecto viewer anónimo.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: vi.fn(async () => ({ data: { user: null } })) },
  })),
}))
vi.mock('@/lib/queries/search-posts', () => ({ searchPosts: vi.fn(async () => []) }))
vi.mock('@/lib/queries/search-authors', () => ({ searchAuthors: vi.fn(async () => []) }))
vi.mock('@/lib/queries/search-topics', () => ({ searchTopics: vi.fn(async () => []) }))
vi.mock('@/lib/queries/get-top-topics', () => ({ getTopTopics: vi.fn(async () => []) }))
vi.mock('@/lib/queries/get-bookmarked-post-ids', () => ({
  getBookmarkedPostIds: vi.fn(async () => []),
}))
// Estado de follow en lote para las cards de autor (f52): por defecto el viewer
// no sigue a nadie → "Follow {autor}" (no seguido).
vi.mock('@/lib/queries/get-following', () => ({
  getFollowingAuthorIds: vi.fn(async () => []),
}))
// Las cards montan BookmarkButton (f11) y FollowButton (f52), client islands
// que importan Server Actions: se mockean (su comportamiento tiene tests propios).
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))
vi.mock('@/lib/actions/follow', () => ({
  followAuthorAction: vi.fn(),
  unfollowAuthorAction: vi.fn(),
}))

function makePost (n: number): SearchPost {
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
  } as SearchPost
}

const AUTHOR: SearchAuthor = {
  id: 'author-1',
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
  stories: 4,
}

const TOPIC = { id: 'topic-1', name: 'Essays', slug: 'essays' }

const SUGGESTIONS = [
  { id: 't1', name: 'Essays', slug: 'essays', stories: 7 },
  { id: 't2', name: 'Memoir', slug: 'memoir', stories: 6 },
  { id: 't3', name: 'Poetry', slug: 'poetry', stories: 4 },
]

async function renderSearchPage (q?: string) {
  renderWithIntl(await SearchPage({ searchParams: Promise.resolve({ q }) }))
}

describe('Search (/search)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(searchPosts).mockResolvedValue([])
    vi.mocked(searchAuthors).mockResolvedValue([])
    vi.mocked(searchTopics).mockResolvedValue([])
    vi.mocked(getTopTopics).mockResolvedValue([])
    vi.mocked(getFollowingAuthorIds).mockResolvedValue([])
  })

  it('sin query: invita a buscar, sin secciones, sin empty state y sin queries', async () => {
    await renderSearchPage()
    expect(
      screen.getByText('Busca historias, autores y temas en gusblog.')
    ).toBeInTheDocument()
    expect(screen.queryByText('HISTORIAS')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Buscamos por todas partes' })).toBeNull()
    expect(searchPosts).not.toHaveBeenCalled()
    expect(searchAuthors).not.toHaveBeenCalled()
    expect(searchTopics).not.toHaveBeenCalled()
  })

  it('el head precarga la query en el campo de búsqueda', async () => {
    vi.mocked(searchPosts).mockResolvedValue([makePost(1)])
    await renderSearchPage('historia')
    expect(
      screen.getByRole('textbox', { name: 'Buscar historias, autores y temas' })
    ).toHaveValue('historia')
  })

  it('con resultados en todo: count line compuesta y las tres secciones', async () => {
    vi.mocked(searchPosts).mockResolvedValue([makePost(1), makePost(2)])
    vi.mocked(searchAuthors).mockResolvedValue([AUTHOR])
    vi.mocked(searchTopics).mockResolvedValue([TOPIC])
    await renderSearchPage('essays')

    expect(
      screen.getByText('2 historias · 1 autor · 1 tema coinciden con «essays»')
    ).toBeInTheDocument()

    const stories = screen.getByRole('region', { name: 'Historias que coinciden con tu búsqueda' })
    expect(within(stories).getByText('HISTORIAS')).toBeInTheDocument()
    expect(
      within(stories).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    ).toEqual(['Historia 1', 'Historia 2'])

    const authors = screen.getByRole('region', { name: 'Autores que coinciden con tu búsqueda' })
    expect(within(authors).getByRole('link', { name: 'Maya Linde' })).toHaveAttribute(
      'href', '/author/mayalinde'
    )
    expect(within(authors).getByText('Escribió 4 historias')).toBeInTheDocument()
    // f52: el Follow de la card está cableado al FollowButton real (label
    // "Follow {autor}", habilitado), ya no es un <button disabled>.
    expect(within(authors).getByRole('button', { name: 'Seguir a Maya Linde' })).toBeEnabled()

    const topics = screen.getByRole('region', { name: 'Temas que coinciden con tu búsqueda' })
    expect(within(topics).getByRole('link', { name: 'Essays' })).toHaveAttribute(
      'href', '/topic/essays'
    )
  })

  it('resuelve el estado de follow en lote: la card del autor seguido muestra Following (f52)', async () => {
    vi.mocked(searchAuthors).mockResolvedValue([AUTHOR])
    vi.mocked(getFollowingAuthorIds).mockResolvedValue([AUTHOR.id])
    await renderSearchPage('maya')
    const authors = screen.getByRole('region', { name: 'Autores que coinciden con tu búsqueda' })
    expect(within(authors).getByRole('button', { name: 'Siguiendo a Maya Linde' }))
      .toHaveAttribute('aria-pressed', 'true')
  })

  it('omite las secciones sin resultados (sin labels huérfanos)', async () => {
    vi.mocked(searchPosts).mockResolvedValue([makePost(1)])
    await renderSearchPage('historia')

    expect(screen.getByText('1 historia coincide con «historia»')).toBeInTheDocument()
    expect(screen.getByText('HISTORIAS')).toBeInTheDocument()
    expect(screen.queryByText('AUTORES')).toBeNull()
    expect(screen.queryByText('TEMAS')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Buscamos por todas partes' })).toBeNull()
  })

  it('sin resultados en nada: count "Nothing matches" y empty state completo', async () => {
    vi.mocked(getTopTopics).mockResolvedValue(SUGGESTIONS)
    await renderSearchPage('porcupines in love')

    expect(
      screen.getByText('Nada coincide con «porcupines in love» — todavía')
    ).toBeInTheDocument()

    const empty = screen.getByRole('region', { name: 'Sin resultados' })
    expect(
      within(empty).getByRole('heading', { name: 'Buscamos por todas partes' })
    ).toBeInTheDocument()
    expect(within(empty).getByRole('link', { name: 'Essays' })).toHaveAttribute(
      'href', '/topic/essays'
    )
    expect(within(empty).getByRole('link', { name: 'Escríbela tú' })).toHaveAttribute(
      'href', '/write'
    )
    expect(within(empty).getByRole('link', { name: 'Explorar temas' })).toHaveAttribute(
      'href', '/topics'
    )
    expect(getTopTopics).toHaveBeenCalledWith(expect.anything(), 3)
    expect(screen.queryByText('HISTORIAS')).toBeNull()
  })

  it('generateMetadata refleja la query (o el title base sin ella) + hreflang/canonical', async () => {
    const withQuery = await generateMetadata({
      params: Promise.resolve({ locale: 'es' }),
      searchParams: Promise.resolve({ q: 'mapas' }),
    })
    expect(withQuery.title).toBe('Buscar: mapas')
    expect(withQuery.alternates?.languages).toEqual({ es: '/es/search', en: '/en/search' })

    const base = await generateMetadata({
      params: Promise.resolve({ locale: 'es' }),
      searchParams: Promise.resolve({}),
    })
    expect(base.title).toBe('Buscar')
  })
})
