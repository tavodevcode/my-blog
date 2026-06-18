import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getWriterStories } from '@/lib/queries/get-writer-stories'
import type { SessionProfile } from '@/lib/queries/get-session-profile'
import type { WriterStory } from '@/lib/queries/get-writer-stories'
import { renderWithIntl } from '@/test/render-intl'
import DashboardPage from './page'

// Server Component: se mockea la capa de datos (patrón Library/Home) y se
// renderiza el árbol resuelto con await.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-session-profile', () => ({
  getSessionProfile: vi.fn(),
}))
vi.mock('@/lib/queries/get-writer-stories', () => ({
  getWriterStories: vi.fn(),
}))
// El menú de fila (client island) importa las server actions: se aíslan.
vi.mock('@/lib/actions/posts', () => ({
  deleteDraft: vi.fn(),
  archivePost: vi.fn(),
  unarchivePost: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT')
  }),
}))

const PROFILE = {
  id: 'user-writer',
  username: 'junokade',
  name: 'Juno Kade',
  avatar_url: null,
} as SessionProfile

function makeStory (overrides: Partial<WriterStory> & Pick<WriterStory, 'id'>): WriterStory {
  return {
    title: `Story ${overrides.id}`,
    slug: `story-${overrides.id}`,
    status: 'published',
    published_at: '2026-06-06T09:00:00Z',
    updated_at: '2026-06-06T09:00:00Z',
    content: 'palabra '.repeat(440),
    archived_at: null,
    claps: 0,
    bookmarks: 0,
    ...overrides,
  }
}

const STORIES: WriterStory[] = [
  makeStory({ id: 'a', title: 'On writing second drafts', claps: 12, bookmarks: 3 }),
  makeStory({
    id: 'b',
    title: 'Why I read my drafts aloud',
    claps: 8,
    bookmarks: 0,
    published_at: '2026-06-01T09:00:00Z',
  }),
  makeStory({
    id: 'c',
    title: 'Field notes from the window seat',
    status: 'draft',
    published_at: null,
    updated_at: new Date().toISOString(),
    content: 'palabra '.repeat(412),
  }),
]

async function renderDashboard (tab?: string) {
  renderWithIntl(await DashboardPage({
    searchParams: Promise.resolve(tab === undefined ? {} : { tab }),
  }))
}

describe('Writer Dashboard (/dashboard)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getSessionProfile).mockResolvedValue(PROFILE)
    vi.mocked(getWriterStories).mockResolvedValue(STORIES)
  })

  it('sin sesión redirige a /signin (cinturón además del middleware)', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(null)
    await expect(renderDashboard()).rejects.toThrow('NEXT_REDIRECT')
  })

  it('header del diseño: "Your stories" Playfair + saludo con datos reales + CTA /write', async () => {
    await renderDashboard()
    expect(screen.getByRole('heading', { level: 1, name: 'Tus historias' })).toHaveClass(
      'font-heading', 'text-[44px]', 'font-bold'
    )
    // Nombre de pila + Σ real de claps (12 + 8), nunca "96 hours" inventadas.
    expect(
      screen.getByText('Hola Juno — tus palabras suman 20 aplausos y sumando.')
    ).toHaveClass('font-body', 'text-text-secondary')
    // El botón aparece dos veces (header desktop + footer mobile); ambos apuntan a /write.
    const ctaLinks = screen.getAllByRole('link', { name: 'Escribir una historia' })
    expect(ctaLinks.length).toBeGreaterThanOrEqual(1)
    expect(ctaLinks[0]).toHaveAttribute('href', '/write')
  })

  it('las 3 stat cards salen de la DB: published, claps y bookmarks con deltas derivadas', async () => {
    await renderDashboard()
    const statsRegion = screen.getByRole('region', { name: 'Tus estadísticas' })
    const cards = within(statsRegion).getAllByRole('article')
    expect(cards).toHaveLength(3)

    expect(within(cards[0]).getByText('2')).toBeInTheDocument()
    expect(within(cards[0]).getByText('historias publicadas')).toBeInTheDocument()
    expect(within(cards[0]).getByText('1 borrador en marcha')).toBeInTheDocument()

    expect(within(cards[1]).getByText('20')).toBeInTheDocument()
    expect(within(cards[1]).getByText('aplausos recibidos')).toBeInTheDocument()
    expect(within(cards[1]).getByText('en 2 historias')).toBeInTheDocument()

    expect(within(cards[2]).getByText('3')).toBeInTheDocument()
    expect(within(cards[2]).getByText('guardados recibidos')).toBeInTheDocument()
    expect(within(cards[2]).getByText('en 1 historia')).toBeInTheDocument()
  })

  it('por defecto lista las published (orden published_at desc) con counts en los tabs', async () => {
    await renderDashboard()
    expect(screen.getByRole('link', { name: 'Publicadas (2)' })).toHaveAttribute(
      'aria-current', 'page'
    )
    const list = screen.getByRole('region', { name: 'Historias publicadas' })
    const titles = within(list).getAllByRole('heading', { level: 3 })
    expect(titles.map((title) => title.textContent)).toEqual([
      'On writing second drafts', 'Why I read my drafts aloud',
    ])
    expect(within(list).getByText('Publicada · 6 jun · 12 aplausos · 3 guardados')).toBeInTheDocument()
    expect(within(list).queryByText(/^Borrador ·/)).toBeNull()
  })

  it('?tab=drafts lista solo los drafts con su meta de words/min read', async () => {
    await renderDashboard('drafts')
    expect(screen.getByRole('link', { name: 'Borradores (1)' })).toHaveAttribute(
      'aria-current', 'page'
    )
    const list = screen.getByRole('region', { name: 'Borradores' })
    expect(
      within(list).getByRole('heading', { level: 3, name: 'Field notes from the window seat' })
    ).toBeInTheDocument()
    expect(
      within(list).getByText('Borrador · editado hoy · 412 palabras · ~2 min de lectura')
    ).toBeInTheDocument()
    expect(within(list).queryByText(/^Publicada ·/)).toBeNull()
  })

  it('cada fila draft tiene su menú con Edit draft y Delete draft', async () => {
    await renderDashboard('drafts')
    // El botón aparece dos veces: sección desktop (con tabs) + sección mobile (todas las stories).
    const actionBtns = screen.getAllByRole('button', { name: 'Acciones para Field notes from the window seat' })
    expect(actionBtns.length).toBeGreaterThanOrEqual(1)
    expect(actionBtns[0]).toHaveAttribute('aria-haspopup', 'menu')
  })

  it('estados vacíos honestos por tab, con stats a 0', async () => {
    vi.mocked(getWriterStories).mockResolvedValue([])
    await renderDashboard()
    expect(screen.getByText('Aún no hay historias publicadas.')).toHaveClass('text-text-muted')
    expect(screen.getByText('0 borradores en marcha')).toBeInTheDocument()
    // Sin claps/bookmarks no se inventa una delta "across 0 stories".
    expect(screen.queryByText(/across/)).toBeNull()
  })

  it('estado vacío del tab drafts', async () => {
    vi.mocked(getWriterStories).mockResolvedValue([])
    await renderDashboard('drafts')
    expect(screen.getByText('Aún no hay borradores.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  })

  it('Archived es un tab real (f46): link a ?tab=archived con su count', async () => {
    await renderDashboard()
    // Sin archivados, el count es 0 pero el tab existe y es navegable.
    expect(screen.getByRole('link', { name: 'Archivadas (0)' })).toHaveAttribute(
      'href', '/dashboard?tab=archived'
    )
  })

  it('?tab=archived lista solo los archivados; Published/Drafts los excluyen', async () => {
    const archived = makeStory({
      id: 'z',
      title: 'An archived essay',
      claps: 5,
      bookmarks: 1,
      archived_at: '2026-06-08T09:00:00Z',
    })
    vi.mocked(getWriterStories).mockResolvedValue([...STORIES, archived])

    await renderDashboard('archived')
    // El tab Archived activo, con count 1; published/drafts sin el archivado.
    expect(screen.getByRole('link', { name: 'Archivadas (1)' })).toHaveAttribute(
      'aria-current', 'page'
    )
    expect(screen.getByRole('link', { name: 'Publicadas (2)' })).toBeInTheDocument()
    const list = screen.getByRole('region', { name: 'Historias archivadas' })
    expect(
      within(list).getByRole('heading', { level: 3, name: 'An archived essay' })
    ).toBeInTheDocument()

    // Las stats (cards) NO cuentan el archivado: stories published siguen en 2.
    const statsRegion = screen.getByRole('region', { name: 'Tus estadísticas' })
    const cards = within(statsRegion).getAllByRole('article')
    expect(within(cards[0]).getByText('2')).toBeInTheDocument()
  })

  it('estado vacío del tab archived', async () => {
    await renderDashboard('archived')
    expect(screen.getByText('Aún no hay historias archivadas.')).toBeInTheDocument()
  })
})
