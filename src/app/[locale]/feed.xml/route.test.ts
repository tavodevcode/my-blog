import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import type { FeedPost } from '@/lib/queries/get-feed-posts'
import { GET } from './route'

// El handler del feed POR LOCALE (feature 57) es server-side: se mockea la capa
// de datos (createClient + getFeedPosts) y se inspecciona el XML. El
// vitest.setup global ya stubbea next-intl/server (getTranslations con los
// mensajes reales) y @/i18n/navigation (getPathname prefija el locale), así que
// el handler resuelve title/description traducidos y enlaces /es|/en de verdad.
// Para ejercitar EN además de ES, este test override puntual de next-intl/server
// carga los mensajes del locale pedido.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-feed-posts', () => ({
  getFeedPosts: vi.fn(),
}))

vi.mock('next-intl/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-intl/server')>()
  const { createTranslator } = await import('next-intl')
  const esMessages = (await import('../../../../messages/es.json')).default
  const enMessages = (await import('../../../../messages/en.json')).default
  return {
    ...actual,
    getTranslations: async (arg?: string | { locale?: string, namespace?: string }) => {
      const namespace = typeof arg === 'string' ? arg : arg?.namespace
      const locale = (typeof arg === 'object' ? arg?.locale : undefined) ?? 'es'
      const messages = locale === 'en' ? enMessages : esMessages
      return createTranslator({ locale, messages, namespace: namespace as never })
    },
  }
})

const mockedGetFeedPosts = vi.mocked(getFeedPosts)

function makePost (overrides: Partial<FeedPost>): FeedPost {
  return {
    id: 'id-1',
    title: 'A quiet corner',
    slug: 'a-quiet-corner',
    excerpt: 'A short and tidy excerpt.',
    content: 'body',
    cover_image: null,
    published_at: '2026-06-10T09:00:00.000Z',
    author: { username: 'mayalinde', name: 'Maya Linde', avatar_url: null },
    topics: [],
    ...overrides,
  } as FeedPost
}

function request () {
  return new Request('http://localhost:3000/es/feed.xml')
}

function params (locale: string) {
  return { params: Promise.resolve({ locale }) }
}

describe('GET /[locale]/feed.xml', () => {
  beforeEach(() => {
    mockedGetFeedPosts.mockReset()
  })

  it('devuelve Content-Type application/rss+xml; charset=utf-8 y Cache-Control público', async () => {
    mockedGetFeedPosts.mockResolvedValue([])
    const response = await GET(request(), params('es'))
    expect(response.headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8')
    expect(response.headers.get('Cache-Control')).toContain('public')
  })

  it('feed /es: language es, title/description en español y self-link prefijado', async () => {
    mockedGetFeedPosts.mockResolvedValue([])
    const xml = await (await GET(request(), params('es'))).text()
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(xml).toContain('<rss version="2.0"')
    expect(xml).toContain('<language>es</language>')
    expect(xml).toContain('<title>gusblog</title>')
    expect(xml).toContain(
      '<description>Historias para leer despacio de quienes escriben en gusblog.</description>'
    )
    // El home del canal va prefijado por locale (getPathname({locale,'/'})).
    expect(xml).toContain('<link>http://localhost:3000/es/</link>')
    expect(xml).toContain(
      '<atom:link href="http://localhost:3000/es/feed.xml" rel="self" type="application/rss+xml" />'
    )
  })

  it('feed /en: language en, description en inglés y enlaces /en', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({ slug: 'rivers-and-maps', title: 'Rivers and maps' }),
    ])
    const xml = await (await GET(request(), params('en'))).text()
    expect(xml).toContain('<language>en</language>')
    expect(xml).toContain(
      '<description>Stories to read slowly from the writers on gusblog.</description>'
    )
    expect(xml).toContain('<link>http://localhost:3000/en/post/rivers-and-maps</link>')
    expect(xml).toContain(
      '<guid isPermaLink="true">http://localhost:3000/en/post/rivers-and-maps</guid>'
    )
  })

  it('renderiza un <item> por post con title, link absoluto prefijado, pubDate y creator', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({
        title: 'Rivers and maps',
        slug: 'rivers-and-maps',
        excerpt: 'On the memory of places.',
        published_at: '2026-06-10T09:00:00.000Z',
        author: { username: 'mayalinde', name: 'Maya Linde', avatar_url: null },
      }),
    ])
    const xml = await (await GET(request(), params('es'))).text()

    expect(xml).toContain('<item>')
    expect(xml).toContain('<title>Rivers and maps</title>')
    expect(xml).toContain('<link>http://localhost:3000/es/post/rivers-and-maps</link>')
    expect(xml).toContain('<description>On the memory of places.</description>')
    expect(xml).toContain('<pubDate>Wed, 10 Jun 2026 09:00:00 GMT</pubDate>')
    expect(xml).toContain('<dc:creator>Maya Linde</dc:creator>')
  })

  it('escapa & y < en el título para no romper el XML', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({ title: 'Tom & Jerry <best friends>', excerpt: 'A & B < C', slug: 'tom-and-jerry' }),
    ])
    const xml = await (await GET(request(), params('es'))).text()

    expect(xml).not.toContain('Tom & Jerry <best friends>')
    expect(xml).toContain('<title>Tom &amp; Jerry &lt;best friends&gt;</title>')
    expect(xml).toContain('<description>A &amp; B &lt; C</description>')
  })

  it('omite items sin published_at (no produce <item> inválido)', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({ slug: 'sin-fecha', published_at: null }),
    ])
    const xml = await (await GET(request(), params('es'))).text()
    expect(xml).not.toContain('<item>')
  })
})
