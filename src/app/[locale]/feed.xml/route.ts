import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { getPathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import type { FeedPost } from '@/lib/queries/get-feed-posts'
import { absoluteUrl } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { escapeXml } from '@/lib/xml'

// Feed RSS 2.0 POR LOCALE (feature 57) — sobre el feed único de la f55. Mismos
// posts published+public vía getFeedPosts; lo que cambia por locale: el
// <language>, el title/description del canal (traducidos vía getTranslations
// namespace 'feed') y los enlaces (prefijados con /es o /en vía getPathname). El
// /feed.xml raíz redirige a /es/feed.xml (back-compat del <link> previo). Es un
// Route Handler (Next no tiene convención feed.xml nativa). Lee de Supabase con
// createClient(), así que la ruta ya es dinámica; el Cache-Control deja cachear
// el XML una hora con revalidación en background, sin atar el render.
const FEED_ITEM_LIMIT = 50

const FEED_CACHE_CONTROL = 'public, max-age=3600, stale-while-revalidate=86400'

// RSS pide pubDate en formato RFC-822. toUTCString() lo produce
// ("Tue, 17 Jun 2026 21:00:00 GMT"), que es válido para RSS.
function toRfc822 (isoDate: string): string {
  return new Date(isoDate).toUTCString()
}

function renderItem (post: FeedPost, locale: string): string {
  // published_at no debería ser null (la query filtra status='published' con
  // published_at <= now), pero el tipo lo admite: sin fecha no hay <item> válido.
  if (post.published_at === null) return ''

  // Enlace localizado: el lector del feed /en espera URLs /en/post/… (y /es las suyas).
  const link = absoluteUrl(getPathname({ locale, href: `/post/${post.slug}` }))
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

function renderFeed (
  posts: FeedPost[],
  locale: string,
  channel: { title: string, description: string }
): string {
  const items = posts.map((post) => renderItem(post, locale)).filter((item) => item !== '').join('\n')
  // El home del canal y el self-link también van prefijados por locale.
  const channelLink = absoluteUrl(getPathname({ locale, href: '/' }))
  const selfLink = absoluteUrl(getPathname({ locale, href: '/feed.xml' }))

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <link>${escapeXml(channelLink)}</link>
    <description>${escapeXml(channel.description)}</description>
    <language>${escapeXml(locale)}</language>
    <atom:link href="${escapeXml(selfLink)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`
}

export async function GET (
  _request: Request,
  { params }: { params: Promise<{ locale: string }> }
): Promise<Response> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  const t = await getTranslations({ locale, namespace: 'feed' })
  const supabase = await createClient()
  const posts = await getFeedPosts(supabase, { limit: FEED_ITEM_LIMIT })

  const xml = renderFeed(posts, locale, {
    title: t('title'),
    description: t('description'),
  })

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': FEED_CACHE_CONTROL,
    },
  })
}
