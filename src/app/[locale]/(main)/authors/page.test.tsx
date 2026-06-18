import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAuthorsDirectory } from '@/lib/queries/get-authors-directory'
import { getFollowingAuthorIds } from '@/lib/queries/get-following'
import type { DirectoryAuthor } from '@/lib/queries/get-authors-directory'
import { renderWithIntl } from '@/test/render-intl'
import AuthorsPage, { generateMetadata } from './page'

// La page es un Server Component: se mockea la capa de datos (patrón del
// test de la Topic Page) y se renderiza el árbol ya resuelto con `await`.
// El cliente expone auth.getUser (la page resuelve el viewer para el estado
// del botón Follow, f52); por defecto viewer anónimo.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: vi.fn(async () => ({ data: { user: null } })) },
  })),
}))
vi.mock('@/lib/queries/get-authors-directory', () => ({
  getAuthorsDirectory: vi.fn(),
}))
// Estado de follow en lote (f52): por defecto el viewer no sigue a nadie, así
// que las cards muestran "Follow {autor}" (no seguido). Los tests del propio
// FollowButton/card cubren los estados Following y propio-viewer.
vi.mock('@/lib/queries/get-following', () => ({
  getFollowingAuthorIds: vi.fn(async () => []),
}))
// El FollowButton de las cards es un client island que importa las Server
// Actions de follow: se mockean (su comportamiento tiene tests propios).
vi.mock('@/lib/actions/follow', () => ({
  followAuthorAction: vi.fn(),
  unfollowAuthorAction: vi.fn(),
}))

// Orden ya resuelto por la query: stories desc, desempate alfabético.
const AUTHORS: DirectoryAuthor[] = [
  {
    id: '11111111-1111-4111-a111-111111111111',
    username: 'mayalinde',
    name: 'Maya Linde',
    avatar_url: '/images/generated-1781140626268.png',
    bio: 'Ensayista. Escribo sobre ríos, mapas y la memoria de los lugares.',
    stories: 4,
    claps: 31,
  },
  {
    id: '33333333-3333-4333-a333-333333333333',
    username: 'junokade',
    name: 'Juno Kade',
    avatar_url: '/images/generated-1781140662736.png',
    bio: 'Poeta y caminante urbana. Colecciono esquinas y despedidas.',
    stories: 4,
    claps: 12,
  },
  {
    id: '66666666-6666-4666-a666-666666666666',
    username: 'saralowe',
    name: 'Sara Lowe',
    avatar_url: null,
    bio: null,
    stories: 3,
    claps: 5,
  },
]

async function renderAuthorsPage () {
  renderWithIntl(await AuthorsPage())
}

describe('Authors Directory (/authors)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getAuthorsDirectory).mockResolvedValue(AUTHORS)
    vi.mocked(getFollowingAuthorIds).mockResolvedValue([])
  })

  it('renderiza el header: kicker, h1, descripción del diseño y stats reales', async () => {
    await renderAuthorsPage()
    expect(screen.getByText('LA GENTE')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Autores' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Quienes escriben tras las historias: personas que se fijan en las cosas con calma y las anotan con cuidado.'
      )
    ).toBeInTheDocument()
    // 3 autores con 4+4+3 posts published → "3 autores · 11 historias" reales
    // (el dot es un span decorativo: el párrafo concatena ambos labels).
    expect(screen.getByText(/3 autores/)).toHaveTextContent('11 historias')
  })

  it('el grid lista una card por autor en el orden de la query', async () => {
    await renderAuthorsPage()
    const grid = screen.getByRole('region', { name: 'Todos los autores' })
    const headings = within(grid).getAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Maya Linde', 'Juno Kade', 'Sara Lowe',
    ])
  })

  it('cada card enlaza a /author/[username] con sus stats reales', async () => {
    await renderAuthorsPage()
    const grid = screen.getByRole('region', { name: 'Todos los autores' })
    expect(within(grid).getByRole('link', { name: 'Maya Linde' })).toHaveAttribute(
      'href', '/author/mayalinde'
    )
    expect(within(grid).getByRole('link', { name: 'Sara Lowe' })).toHaveAttribute(
      'href', '/author/saralowe'
    )
    expect(within(grid).getByText('4 historias · 31 aplausos')).toBeInTheDocument()
    expect(within(grid).getByText('3 historias · 5 aplausos')).toBeInTheDocument()
  })

  it('cada card cablea el FollowButton real (f48/f52): "Seguir a {autor}" habilitado', async () => {
    await renderAuthorsPage()
    const grid = screen.getByRole('region', { name: 'Todos los autores' })
    // Una card por autor, cada una con su FollowButton nombrado (ya no un
    // <button disabled> genérico). Anónimo → la action redirige a /signin.
    for (const author of AUTHORS) {
      const follow = within(grid).getByRole('button', { name: `Seguir a ${author.name}` })
      expect(follow).toBeEnabled()
      expect(follow).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('resuelve el estado de follow en lote: la card del autor seguido muestra Following (f52)', async () => {
    // getFollowingAuthorIds (mockeado) devuelve el id de Maya → su card pasa a
    // Following; las demás siguen en Follow. Un solo batch, sin N+1.
    vi.mocked(getFollowingAuthorIds).mockResolvedValue([AUTHORS[0].id])
    await renderAuthorsPage()
    const grid = screen.getByRole('region', { name: 'Todos los autores' })
    expect(within(grid).getByRole('button', { name: 'Siguiendo a Maya Linde' }))
      .toHaveAttribute('aria-pressed', 'true')
    expect(within(grid).getByRole('button', { name: 'Seguir a Juno Kade' }))
      .toHaveAttribute('aria-pressed', 'false')
  })

  it('no muestra el botón Follow en la card del propio viewer (f52)', async () => {
    const { createClient } = await import('@/lib/supabase/server')
    // El viewer es Maya: su propia card no debe ofrecer Follow. Mock parcial del
    // cliente (la page solo usa auth.getUser); cast porque no replicamos todo el
    // SupabaseClient ni el shape completo de UserResponse en el test.
    const ownViewerClient = {
      auth: { getUser: async () => ({ data: { user: { id: AUTHORS[0].id } } }) },
    } as unknown as Awaited<ReturnType<typeof createClient>>
    vi.mocked(createClient).mockResolvedValueOnce(ownViewerClient)

    await renderAuthorsPage()
    const grid = screen.getByRole('region', { name: 'Todos los autores' })
    expect(within(grid).queryByRole('button', { name: /Maya Linde/ })).toBeNull()
    // Las cards de los demás autores sí muestran su Follow.
    expect(within(grid).getByRole('button', { name: 'Seguir a Juno Kade' })).toBeInTheDocument()
    // La navegación al perfil propio sigue intacta.
    expect(within(grid).getByRole('link', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('el Writers CTA invita a escribir con el copy del diseño y CTA a /signup', async () => {
    await renderAuthorsPage()
    const cta = screen.getByRole('region', { name: 'Hazte autor' })
    expect(
      within(cta).getByRole('heading', { level: 2, name: 'Escribir te queda bien' })
    ).toBeInTheDocument()
    expect(
      within(cta).getByText('Únete a 38 autores que cuentan historias sin prisa a 18.000 lectores.')
    ).toBeInTheDocument()
    expect(within(cta).getByRole('link', { name: 'Hazte autor' })).toHaveAttribute(
      'href', '/signup'
    )
  })

  it('sin autores no rompe: header con ceros y grid vacío', async () => {
    vi.mocked(getAuthorsDirectory).mockResolvedValue([])
    await renderAuthorsPage()
    expect(screen.getByText(/0 autores/)).toHaveTextContent('0 historias')
    const grid = screen.getByRole('region', { name: 'Todos los autores' })
    expect(within(grid).queryAllByRole('heading', { level: 2 })).toHaveLength(0)
  })

  it('generateMetadata usa el título y la descripción de la página + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Autores')
    expect(meta.description).toBe(
      'Conoce a quienes escriben en gusblog: ensayistas, cronistas y narradores que se toman su tiempo.'
    )
    expect(meta.alternates?.languages).toEqual({ es: '/es/authors', en: '/en/authors' })
  })
})
