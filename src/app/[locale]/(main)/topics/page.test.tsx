import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTopicsDirectory } from '@/lib/queries/get-topics-directory'
import type { DirectoryTopic } from '@/lib/queries/get-topics-directory'
import TopicsPage, { generateMetadata } from './page'

// La page es un Server Component: se mockea la capa de datos (patrón del test
// de /authors) y se renderiza el árbol ya resuelto con `await`.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-topics-directory', () => ({
  getTopicsDirectory: vi.fn(),
}))

// Orden ya resuelto por la query: stories desc, desempate alfabético.
const TOPICS: DirectoryTopic[] = [
  {
    id: '11111111-1111-4111-a111-111111111111',
    name: 'Essays',
    slug: 'essays',
    description: 'Slow arguments and longer thoughts.',
    stories: 7,
  },
  {
    id: '22222222-2222-4222-a222-222222222222',
    name: 'Memoir',
    slug: 'memoir',
    description: 'Lives remembered, carefully.',
    stories: 6,
  },
  {
    id: '33333333-3333-4333-a333-333333333333',
    name: 'Craft',
    slug: 'craft',
    description: null,
    stories: 2,
  },
]

async function renderTopicsPage () {
  render(await TopicsPage())
}

describe('Topics index (/topics)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getTopicsDirectory).mockResolvedValue(TOPICS)
  })

  it('renderiza el header: kicker, h1, descripción y stats reales', async () => {
    await renderTopicsPage()
    expect(screen.getByText('THE THREADS')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Topics' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'The threads we keep pulling — the subjects our writers return to, gathered in one place.'
      )
    ).toBeInTheDocument()
    // 3 topics con 7+6+2 stories → "3 topics · 15 stories" reales.
    expect(screen.getByText(/3 topics/)).toHaveTextContent('15 stories')
  })

  it('el grid lista una card por topic en el orden de la query', async () => {
    await renderTopicsPage()
    const grid = screen.getByRole('region', { name: 'All topics' })
    const headings = within(grid).getAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Essays', 'Memoir', 'Craft',
    ])
  })

  it('cada card enlaza a /topic/[slug] con su conteo de stories', async () => {
    await renderTopicsPage()
    const grid = screen.getByRole('region', { name: 'All topics' })
    expect(within(grid).getByRole('link', { name: 'Essays' })).toHaveAttribute(
      'href', '/topic/essays'
    )
    expect(within(grid).getByRole('link', { name: 'Craft' })).toHaveAttribute(
      'href', '/topic/craft'
    )
    expect(within(grid).getByText('7 stories')).toBeInTheDocument()
    expect(within(grid).getByText('2 stories')).toBeInTheDocument()
  })

  it('sin topics no rompe: header con ceros y grid vacío', async () => {
    vi.mocked(getTopicsDirectory).mockResolvedValue([])
    await renderTopicsPage()
    expect(screen.getByText(/0 topics/)).toHaveTextContent('0 stories')
    const grid = screen.getByRole('region', { name: 'All topics' })
    expect(within(grid).queryAllByRole('heading', { level: 2 })).toHaveLength(0)
  })

  it('generateMetadata usa el título y la descripción de la página', () => {
    expect(generateMetadata()).toEqual({
      title: 'Topics — gusblog',
      description:
        'The threads we keep pulling — the subjects our writers return to, gathered in one place.',
    })
  })
})
