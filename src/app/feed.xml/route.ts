import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import type { FeedPost } from '@/lib/queries/get-feed-posts'
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { escapeXml } from '@/lib/xml'

// Feed RSS 2.0 (feature 55) — espejo de sitemap.ts: mismos posts published+public
// vía getFeedPosts, mismas URLs absolutas vía absoluteUrl(). Es un Route Handler
// (no metadata route) porque Next no tiene convención `feed.xml` nativa. Lee de
// Supabase con createClient(), así que la ruta ya es dinámica (igual que el
// sitemap); no fijamos `revalidate`. El Cache-Control deja que el CDN/navegador
// cachee el XML una hora con revalidación en background, sin atar el render.
const FEED_ITEM_LIMIT = 50

const FEED_CACHE_CONTROL = 'public, max-age=3600, stale-while-revalidate=86400'

// RSS pide pubDate en formato RFC-822. toUTCString() lo produce
// ("Tue, 17 Jun 2026 21:00:00 GMT"), que es válido para RSS.
function toRfc822 (isoDate: string): string {
  return new Date(isoDate).toUTCString()
}

function renderItem (post: FeedPost): string {
  // published_at no debería ser null (la query filtra status='published' con
  // published_at <= now), pero el tipo lo admite: sin fecha no hay <item> válido.
  if (post.published_at === null) return ''

  const link = absoluteUrl(`/post/${post.slug}`)
  const description = post.excerpt ?? ''
  const authorName = post.author?.name ?? ''

  const authorTag =
    authorName === ''
      ? ''
      : `\n      <dc:creator>${escapeXml(authorName)}</dc:creator>`

  return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(description)}</description>
      <pubDate>${toRfc822(post.published_at)}</pubDate>${authorTag}
    </item>`
}

function renderFeed (posts: FeedPost[]): string {
  const items = posts.map(renderItem).filter((item) => item !== '').join('\n')
  const selfLink = absoluteUrl('/feed.xml')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <atom:link href="${escapeXml(selfLink)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`
}

export async function GET (): Promise<Response> {
  const supabase = await createClient()
  const posts = await getFeedPosts(supabase, { limit: FEED_ITEM_LIMIT })

  return new Response(renderFeed(posts), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': FEED_CACHE_CONTROL,
    },
  })
}
