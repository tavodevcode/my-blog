import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ArticleEngagement, ArticlePost } from './post-article'
import { renderWithIntl } from '@/test/render-intl'
import { PostArticle } from './post-article'

// Los botones de engagement (f11) son client islands que importan las
// Server Actions: aquí se mockean (su comportamiento tiene tests propios).
vi.mock('@/lib/actions/engagement', () => ({
  clapPost: vi.fn(),
  toggleBookmark: vi.fn(),
}))

// El BackButton de la M Article Bar (f21) usa useRouter: mock en jsdom.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn() }),
}))

// El FollowButton de la bio (f52) es un client island que importa las Server
// Actions de follow: aquí se mockean (su comportamiento tiene tests propios en
// follow-button.test.tsx; la persistencia/RLS la cubre integración).
vi.mock('@/lib/actions/follow', () => ({
  followAuthorAction: vi.fn(),
  unfollowAuthorAction: vi.fn(),
}))

// 4 párrafos separados por línea en blanco, como el content plano del seed.
const PARAGRAPHS = [
  'El faro solo se apaga cuando alguien deja de mirarlo.',
  'Aprendí a contar las olas en grupos de siete, como me enseñó Aldo.',
  'No hay automatización en la isla: cada cuatro horas, alguien sube.',
  'La atención, me dijo, no es un talento. Es un turno que aceptas cubrir.',
]
const CONTENT = PARAGRAPHS.join('\n\n')

function makePost (overrides: Partial<ArticlePost> = {}): ArticlePost {
  return {
    slug: 'lighthouse-keeper-attention',
    title: 'What the lighthouse keeper taught me about attention',
    excerpt: 'Three weeks on a rock in the North Atlantic with no signal.',
    content: CONTENT,
    cover_image: '/images/generated-1781129325239.png',
    published_at: '2026-06-08T09:00:00Z',
    author: {
      id: 'author-marta',
      username: 'martaellison',
      name: 'Marta Ellison',
      bio: 'Writes about remote places and the people who keep them running.',
      avatar_url: '/images/generated-1781140626268.png',
    },
    topics: [
      { name: 'Essays', slug: 'essays' },
      { name: 'Slow living', slug: 'slow-living' },
    ],
    ...overrides,
  }
}

function makeEngagement (overrides: Partial<ArticleEngagement> = {}): ArticleEngagement {
  return {
    postId: 'post-1',
    totalClaps: 17,
    userClaps: 0,
    bookmarked: false,
    ...overrides,
  }
}

interface RenderOptions {
  /** Viewer logueado; null = anónimo (por defecto), que SÍ ve el botón Follow. */
  viewerId?: string | null
  viewerFollowing?: boolean
}

function renderArticle (
  postOverrides: Partial<ArticlePost> = {},
  engagementOverrides: Partial<ArticleEngagement> = {},
  { viewerId = null, viewerFollowing = false }: RenderOptions = {}
) {
  return renderWithIntl(
    <PostArticle
      post={makePost(postOverrides)}
      engagement={makeEngagement(engagementOverrides)}
      viewerId={viewerId}
      viewerFollowing={viewerFollowing}
    />
  )
}

describe('PostArticle', () => {
  it('renderiza el artículo con el título como h1 Playfair 48 centrado', () => {
    renderArticle()
    expect(screen.getByRole('article')).toBeInTheDocument()
    const title = screen.getByRole('heading', {
      level: 1,
      name: 'What the lighthouse keeper taught me about attention',
    })
    expect(title).toHaveClass('font-heading', 'text-5xl', 'font-bold', 'text-center')
  })

  it('hero y título llevan el view-transition-name del slug (destino del shared element, f25)', () => {
    const { container } = renderArticle({ slug: 'unique-article-slug' })
    const title = screen.getByRole('heading', { level: 1 })
    expect(title.getAttribute('style')).toContain('view-transition-name: post-title-unique-article-slug')
    const hero = container.querySelector('.shadow-featured.bg-surface-secondary')
    expect(hero?.getAttribute('style')).toContain('view-transition-name: post-cover-unique-article-slug')
  })

  it('muestra el byline con fecha CON año ("8 jun 2026 · 1 min de lectura") y avatar 44', () => {
    const { container } = renderArticle()
    // El nombre aparece dos veces (byline + bio card): el del byline es el
    // link Geist; el de la bio card vive dentro del h2 Playfair.
    const bylineName = screen
      .getAllByRole('link', { name: 'Marta Ellison' })
      .find((element) => element.classList.contains('font-caption'))
    expect(bylineName).toBeDefined()
    expect(screen.getByText('8 jun 2026 · 1 min de lectura')).toHaveClass('text-text-muted')
    expect(container.querySelector('img[width="44"]')).not.toBeNull()
  })

  it('los avatares del autor (byline + bio card) llevan el nombre como alt (A-001)', () => {
    renderArticle()
    // Dos retratos del mismo autor: byline (44) y bio card (64). Ambos no
    // decorativos → alt con el nombre.
    const portraits = screen.getAllByRole('img', { name: 'Marta Ellison' })
    expect(portraits).toHaveLength(2)
  })

  it('los avatares del autor llevan stroke crayon SOLO en mobile (f36, frame ViaBi)', () => {
    // Fidelidad f36: en mobile el byline (44) y la bio card (64) llevan stroke
    // crayon 1.5; en desktop no. Vía max-md: (no `outlined`, que sería always-on).
    renderArticle()
    const portraits = screen.getAllByRole('img', { name: 'Marta Ellison' })
    expect(portraits).toHaveLength(2)
    for (const portrait of portraits) {
      expect(portrait).toHaveClass('max-md:border-[1.5px]', 'max-md:border-crayon')
      // Desktop intacto: no hay borde always-on.
      expect(portrait).not.toHaveClass('border-crayon')
    }
  })

  it('byline y bio card enlazan al perfil del autor (/author/[username], f12)', () => {
    renderArticle()
    const authorLinks = screen.getAllByRole('link', { name: 'Marta Ellison' })
    expect(authorLinks).toHaveLength(2)
    for (const link of authorLinks) {
      expect(link).toHaveAttribute('href', '/author/martaellison')
    }
  })

  it('renderiza el content plano del seed como párrafos markdown Inter 17/1.7 (f39)', () => {
    // El cuerpo se renderiza con MarkdownContent: el texto plano del seed
    // (bloques separados por línea en blanco) degrada a <p> con la misma
    // tipografía del Article Body de b7LwnQ.
    renderArticle()
    for (const paragraph of PARAGRAPHS) {
      const node = screen.getByText(paragraph)
      expect(node.tagName).toBe('P')
      expect(node).toHaveClass('font-body', 'text-[17px]', 'leading-[1.7]')
    }
  })

  it('renderiza el formato markdown del cuerpo de forma segura (f39)', () => {
    const { container } = renderArticle({
      content: 'Texto con **negrita**.\n\n> Una cita.\n\n- punto\n\n<script>window.x=1</script>',
    })
    expect(screen.getByText('negrita').tagName).toBe('STRONG')
    expect(container.querySelector('blockquote')).toHaveTextContent('Una cita.')
    expect(container.querySelector('ul li')).toHaveTextContent('punto')
    // Un <script> en el content no produce un nodo script ejecutable.
    expect(container.querySelector('script')).toBeNull()
  })

  it('las pills del header y del foot enlazan a su topic (/topic/[slug], f13)', () => {
    renderArticle()
    // Essays aparece dos veces: header (topic principal) + tag row del foot,
    // ambas como link a su topic.
    const essaysPills = screen.getAllByRole('link', { name: 'Essays' })
    expect(essaysPills).toHaveLength(2)
    for (const pill of essaysPills) {
      expect(pill).toHaveAttribute('href', '/topic/essays')
    }
    expect(screen.getByRole('link', { name: 'Slow living' })).toHaveAttribute(
      'href', '/topic/slow-living'
    )
    // El resto de links del artículo siguen siendo los del autor (f12).
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('href')).toMatch(/^\/(topic\/|author\/martaellison$)/)
    }
  })

  it('la bio card muestra nombre (h2) y bio del autor', () => {
    renderArticle()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Marta Ellison' })
    ).toHaveClass('font-heading')
    expect(
      screen.getByText('Writes about remote places and the people who keep them running.')
    ).toBeInTheDocument()
  })

  it('la bio card monta el FollowButton real (f52): "Follow {autor}" habilitado, no un disabled honesto', () => {
    renderArticle()
    // Desde la f21: Back y Bookmark de la M Article Bar (solo visibles
    // <768px) + clap y bookmark del byline + Follow real de la bio card. A-002
    // añade share/ellipsis como botones deshabilitados accesibles en ambas
    // filas (byline desktop + barra mobile): 2 share + 2 ellipsis.
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(9)

    // El Follow ya no es un disabled honesto: es el FollowButton de la f48
    // (label "Follow {autor}", habilitado; anónimo → la action redirige a /signin).
    const follow = screen.getByRole('button', { name: 'Seguir a Marta Ellison' })
    expect(follow).toBeEnabled()
    expect(follow).toHaveAttribute('aria-pressed', 'false')

    expect(
      screen.getByRole('button', { name: 'Aplaude esta historia (17 aplausos, 0 tuyos)' })
    ).toBeEnabled()
    for (const bookmark of screen.getAllByRole('button', { name: 'Guardar esta historia' })) {
      expect(bookmark).toBeEnabled()
    }
    expect(screen.getByRole('button', { name: 'Volver' })).toBeEnabled()
  })

  it('la bio refleja el estado Following cuando el viewer ya sigue al autor (f52)', () => {
    renderArticle({}, {}, { viewerId: 'viewer-1', viewerFollowing: true })
    const follow = screen.getByRole('button', { name: 'Siguiendo a Marta Ellison' })
    expect(follow).toHaveTextContent('Siguiendo')
    expect(follow).toHaveAttribute('aria-pressed', 'true')
  })

  it('en el propio artículo del viewer la bio NO muestra el botón Follow (f52)', () => {
    // viewer === autor: no te sigues a ti mismo (mismo criterio que el perfil).
    renderArticle({}, {}, { viewerId: 'author-marta' })
    expect(screen.queryByRole('button', { name: /^(Seguir a|Siguiendo a) Marta Ellison$/ })).toBeNull()
  })

  it('el byline refleja el engagement: contador de claps y estados pressed', () => {
    renderArticle({}, { totalClaps: 21, userClaps: 4, bookmarked: true })

    const clap = screen.getByRole('button', { name: 'Aplaude esta historia (21 aplausos, 4 tuyos)' })
    expect(clap).toHaveAttribute('aria-pressed', 'true')
    expect(clap).toHaveClass('text-accent-text')
    expect(screen.getByText('21')).toHaveClass('font-caption', 'text-[13px]')

    // El estado guardado se refleja en ambos bookmarks (byline + barra mobile).
    const bookmarks = screen.getAllByRole('button', { name: 'Guardar esta historia' })
    expect(bookmarks).toHaveLength(2)
    for (const bookmark of bookmarks) {
      expect(bookmark).toHaveAttribute('aria-pressed', 'true')
    }
  })

  it('la M Article Bar mobile (f21) lleva back + bookmark + share/ellipsis accesibles y es solo-mobile (md:hidden)', () => {
    renderArticle()
    const back = screen.getByRole('button', { name: 'Volver' })
    const bar = back.parentElement
    expect(bar).toHaveClass('md:hidden')
    // back + bookmark + share (ShareButton) + more (ArticleMoreMenu trigger):
    // 4 triggers reales (f53: ya no son botones disabled).
    expect(bar?.querySelectorAll('button')).toHaveLength(4)
  })

  it('la fila de iconos del byline es solo-desktop (max-md:hidden, k2AKJQ)', () => {
    renderArticle()
    const clap = screen.getByRole('button', { name: 'Aplaude esta historia (17 aplausos, 0 tuyos)' })
    expect(clap.closest('div.flex.items-center')).toHaveClass('max-md:hidden')
  })

  it('share y «...» son client islands funcionales (f53) en byline y barra mobile', () => {
    renderArticle()
    // Ahora son ShareButton y ArticleMoreMenu reales, cada uno presente dos
    // veces (byline desktop + M Article Bar mobile) y habilitados.
    const shareButtons = screen.getAllByRole('button', { name: 'Compartir esta historia' })
    expect(shareButtons).toHaveLength(2)
    for (const button of shareButtons) expect(button).toBeEnabled()
    // El trigger del menú "..." anuncia su popover (aria-haspopup/expanded).
    const moreButtons = screen.getAllByRole('button', { name: 'Más opciones' })
    expect(moreButtons).toHaveLength(2)
    for (const button of moreButtons) {
      expect(button).toBeEnabled()
      expect(button).toHaveAttribute('aria-haspopup', 'menu')
      expect(button).toHaveAttribute('aria-expanded', 'false')
    }
  })

  it('sin cover_image deja el placeholder surface-secondary con shadow-featured', () => {
    const { container } = renderArticle({ cover_image: null })
    const hero = container.querySelector('.shadow-featured')
    expect(hero).toHaveClass('h-[460px]', 'w-[860px]', 'rounded-xl', 'bg-surface-secondary')
    expect(hero?.querySelector('img')).toBeNull()
  })

  it('sin published_at el byline muestra solo el tiempo de lectura', () => {
    renderArticle({ published_at: null })
    expect(screen.getByText('1 min de lectura')).toBeInTheDocument()
  })
})
