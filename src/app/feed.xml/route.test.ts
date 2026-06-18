import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import type { FeedPost } from '@/lib/queries/get-feed-posts'
import { GET } from './route'

// El handler es server-side: se mockea la capa de datos (createClient +
// getFeedPosts, patrón del test de la Authors Page) y se inspecciona el XML
// que devuelve. No se levanta Supabase.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-feed-posts', () => ({
  getFeedPosts: vi.fn(),
}))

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

describe('GET /feed.xml', () => {
  beforeEach(() => {
    mockedGetFeedPosts.mockReset()
  })

  it('devuelve Content-Type application/rss+xml; charset=utf-8', async () => {
    mockedGetFeedPosts.mockResolvedValue([])
    const response = await GET()
    expect(response.headers.get('Content-Type')).toBe(
      'application/rss+xml; charset=utf-8'
    )
  })

  it('declara un Cache-Control público', async () => {
    mockedGetFeedPosts.mockResolvedValue([])
    const response = await GET()
    expect(response.headers.get('Cache-Control')).toContain('public')
  })

  it('emite un canal RSS 2.0 con title, link y description del sitio', async () => {
    mockedGetFeedPosts.mockResolvedValue([])
    const xml = await (await GET()).text()
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(xml).toContain('<rss version="2.0"')
    expect(xml).toContain('<channel>')
    expect(xml).toContain('<title>gusblog</title>')
    expect(xml).toContain('<link>http://localhost:3000</link>')
    expect(xml).toContain(
      '<description>A quiet corner of the internet where writers share essays, field notes and small wonders.</description>'
    )
    expect(xml).toContain(
      '<atom:link href="http://localhost:3000/feed.xml" rel="self" type="application/rss+xml" />'
    )
  })

  it('renderiza un <item> por post con title, link absoluto, guid, description, pubDate y creator', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({
        title: 'Rivers and maps',
        slug: 'rivers-and-maps',
        excerpt: 'On the memory of places.',
        published_at: '2026-06-10T09:00:00.000Z',
        author: { username: 'mayalinde', name: 'Maya Linde', avatar_url: null },
      }),
    ])
    const xml = await (await GET()).text()

    expect(xml).toContain('<item>')
    expect(xml).toContain('<title>Rivers and maps</title>')
    expect(xml).toContain('<link>http://localhost:3000/post/rivers-and-maps</link>')
    expect(xml).toContain(
      '<guid isPermaLink="true">http://localhost:3000/post/rivers-and-maps</guid>'
    )
    expect(xml).toContain('<description>On the memory of places.</description>')
    expect(xml).toContain('<pubDate>Wed, 10 Jun 2026 09:00:00 GMT</pubDate>')
    expect(xml).toContain('<dc:creator>Maya Linde</dc:creator>')
  })

  it('escapa & y < en el título para no romper el XML', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({
        title: 'Tom & Jerry <best friends>',
        excerpt: 'A & B < C',
        slug: 'tom-and-jerry',
      }),
    ])
    const xml = await (await GET()).text()

    // El texto crudo con & y < NO debe aparecer sin escapar.
    expect(xml).not.toContain('Tom & Jerry <best friends>')
    expect(xml).toContain(
      '<title>Tom &amp; Jerry &lt;best friends&gt;</title>'
    )
    expect(xml).toContain('<description>A &amp; B &lt; C</description>')
  })

  it('omite items sin published_at (no produce <item> inválido)', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({ slug: 'sin-fecha', published_at: null }),
    ])
    const xml = await (await GET()).text()
    expect(xml).not.toContain('<item>')
  })

  it('omite la etiqueta de autor cuando excerpt es null sin romper la description', async () => {
    mockedGetFeedPosts.mockResolvedValue([
      makePost({ excerpt: null, slug: 'sin-excerpt' }),
    ])
    const xml = await (await GET()).text()
    expect(xml).toContain('<description></description>')
    expect(xml).toContain('<link>http://localhost:3000/post/sin-excerpt</link>')
  })
})
