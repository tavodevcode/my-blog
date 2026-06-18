import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTopicsDirectory } from '@/lib/queries/get-topics-directory'
import type { DirectoryTopic } from '@/lib/queries/get-topics-directory'
import { renderWithIntl } from '@/test/render-intl'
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
  renderWithIntl(await TopicsPage())
}

describe('Topics index (/topics)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getTopicsDirectory).mockResolvedValue(TOPICS)
  })

  it('renderiza el header: kicker, h1, descripción y stats reales', async () => {
    await renderTopicsPage()
    expect(screen.getByText('LOS HILOS')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Temas' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Los hilos que seguimos tirando: los asuntos a los que vuelven quienes escriben, reunidos en un lugar.'
      )
    ).toBeInTheDocument()
    // 3 topics con 7+6+2 stories → "3 temas · 15 historias" reales.
    expect(screen.getByText(/3 temas/)).toHaveTextContent('15 historias')
  })

  it('el grid lista una card por topic en el orden de la query', async () => {
    await renderTopicsPage()
    const grid = screen.getByRole('region', { name: 'Todos los temas' })
    const headings = within(grid).getAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Essays', 'Memoir', 'Craft',
    ])
  })

  it('cada card enlaza a /topic/[slug] con su conteo de stories', async () => {
    await renderTopicsPage()
    const grid = screen.getByRole('region', { name: 'Todos los temas' })
    expect(within(grid).getByRole('link', { name: 'Essays' })).toHaveAttribute(
      'href', '/topic/essays'
    )
    expect(within(grid).getByRole('link', { name: 'Craft' })).toHaveAttribute(
      'href', '/topic/craft'
    )
    expect(within(grid).getByText('7 historias')).toBeInTheDocument()
    expect(within(grid).getByText('2 historias')).toBeInTheDocument()
  })

  it('sin topics no rompe: header con ceros y grid vacío', async () => {
    vi.mocked(getTopicsDirectory).mockResolvedValue([])
    await renderTopicsPage()
    expect(screen.getByText(/0 temas/)).toHaveTextContent('0 historias')
    const grid = screen.getByRole('region', { name: 'Todos los temas' })
    expect(within(grid).queryAllByRole('heading', { level: 2 })).toHaveLength(0)
  })

  it('generateMetadata usa el título y la descripción de la página + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Temas')
    expect(meta.description).toBe(
      'Explora gusblog por tema: de la naturaleza al oficio de escribir, encuentra historias que te llamen.'
    )
    expect(meta.alternates?.languages).toEqual({ es: '/es/topics', en: '/en/topics' })
  })
})
