import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getLibraryBookmarks } from '@/lib/queries/get-library-bookmarks'
import type { LibraryBookmark } from '@/lib/queries/get-library-bookmarks'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import type { SessionProfile } from '@/lib/queries/get-session-profile'
import LibraryPage, { generateMetadata } from './page'

// La page es un Server Component: se mockea la capa de datos (patrón del
// test de la Home/Topic) y se renderiza el árbol ya resuelto con `await`.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-session-profile', () => ({
  getSessionProfile: vi.fn(),
}))
vi.mock('@/lib/queries/get-library-bookmarks', () => ({
  getLibraryBookmarks: vi.fn(),
}))
// Las cards montan BookmarkButton (client island de la f11): mock de acciones.
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))
// redirect() de Next lanza: aquí un sentinel verificable.
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT')
  }),
}))

const PROFILE = {
  id: 'user-reader',
  username: 'reader',
  name: 'Quiet Reader',
  avatar_url: null,
} as SessionProfile

// saved_at lejano (>13 días): la meta cae al fallback estable "Saved Mmm D",
// determinista sin congelar el reloj.
function makeBookmark (n: number, savedAt: string, words: number): LibraryBookmark {
  return {
    saved_at: savedAt,
    post: {
      id: `00000000-0000-4000-a000-00000000000${n}`,
      title: `Historia guardada ${n}`,
      slug: `historia-guardada-${n}`,
      excerpt: `Excerpt de la historia ${n}`,
      content: 'palabra '.repeat(words),
      cover_image: '/images/generated-1781129325239.png',
      published_at: '2026-05-01T09:00:00Z',
      author: {
        username: 'mayalinde',
        name: 'Maya Linde',
        avatar_url: '/images/generated-1781140626268.png',
      },
      topics: [{ name: 'Essays', slug: 'essays' }],
    },
  } as LibraryBookmark
}

// 440 + 880 palabras a 220 wpm → 2 + 4 = 6 minutos en el count.
const BOOKMARKS = [
  makeBookmark(1, '2026-05-28T09:00:00Z', 440),
  makeBookmark(2, '2026-05-20T09:00:00Z', 880),
]

async function renderLibraryPage () {
  render(await LibraryPage())
}

describe('Your Library (/library)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getSessionProfile).mockResolvedValue(PROFILE)
    vi.mocked(getLibraryBookmarks).mockResolvedValue(BOOKMARKS)
  })

  it('sin sesión redirige a /signin (cinturón además del middleware)', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(null)
    await expect(renderLibraryPage()).rejects.toThrow('NEXT_REDIRECT')
  })

  it('renderiza el header del diseño: "Your library" Playfair + subtítulo', async () => {
    await renderLibraryPage()
    const heading = screen.getByRole('heading', { level: 1, name: 'Your library' })
    expect(heading).toHaveClass('font-heading', 'text-[44px]', 'font-bold')
    expect(
      screen.getByText('Stories you bookmarked to read slowly, later, with tea.')
    ).toHaveClass('font-body', 'text-text-secondary')
  })

  it('los tabs son presentacionales con "Saved stories" activo, sin botones falsos', async () => {
    await renderLibraryPage()
    expect(screen.getByText('Saved stories')).toHaveClass('font-semibold')
    for (const label of ['Reading history', 'Highlights']) {
      expect(screen.getByText(label)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: label })).toBeNull()
    }
  })

  it('el count real suma los tiempos de lectura: "2 stories saved · about 6 minutes of reading"', async () => {
    await renderLibraryPage()
    // El count se renderiza dos veces (header mobile + section desktop), ambas con las mismas clases.
    const allCounts = screen.getAllByText('2 stories saved · about 6 minutes of reading')
    expect(allCounts.length).toBeGreaterThanOrEqual(1)
    expect(allCounts[0]).toHaveClass('font-caption', 'text-text-muted')
  })

  it('con un solo bookmark el count va en singular', async () => {
    vi.mocked(getLibraryBookmarks).mockResolvedValue([BOOKMARKS[0]])
    await renderLibraryPage()
    expect(
      screen.getAllByText('1 story saved · about 2 minutes of reading')[0]
    ).toBeInTheDocument()
  })

  it('el grid muestra las cards guardadas con meta "Saved …" y bookmark activo', async () => {
    await renderLibraryPage()
    const grid = screen.getByRole('region', { name: 'Saved stories' })
    const headings = within(grid).getAllByRole('heading', { level: 3 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Historia guardada 1', 'Historia guardada 2',
    ])
    expect(within(grid).getByText('Saved May 28')).toHaveClass('text-text-muted')
    expect(within(grid).getByText('Saved May 20')).toBeInTheDocument()
    // La meta de fecha de publicación NO aparece en estas cards.
    expect(within(grid).queryByText(/May 1 ·/)).toBeNull()
    expect(
      within(grid).getByRole('button', { name: 'Bookmark Historia guardada 1' })
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('incluye el hint del diseño con el icono bookmark', async () => {
    await renderLibraryPage()
    expect(
      screen.getByText('Tap the bookmark on any story to add it here.')
    ).toBeInTheDocument()
  })

  it('sin bookmarks muestra el estado vacío: "No stories saved yet" + hint, sin count ni cards', async () => {
    vi.mocked(getLibraryBookmarks).mockResolvedValue([])
    await renderLibraryPage()
    expect(screen.getByText('No stories saved yet')).toHaveClass('text-text-muted')
    expect(
      screen.getByText('Tap the bookmark on any story to add it here.')
    ).toBeInTheDocument()
    expect(screen.queryByText(/stories saved ·/)).toBeNull()
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  })

  it('generateMetadata anuncia la biblioteca', () => {
    expect(generateMetadata()).toEqual({
      title: 'Your library — gusblog',
      description: 'Stories you bookmarked to read slowly, later, with tea.',
    })
  })
})
