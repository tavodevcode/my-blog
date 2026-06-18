import type { MetadataRoute } from 'next'

import { getPathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { getAuthorsDirectory } from '@/lib/queries/get-authors-directory'
import { getSitemapPosts } from '@/lib/queries/get-sitemap-posts'
import { getTopics } from '@/lib/queries/get-topics'
import { absoluteUrl } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'

// Sitemap (feature 28): home + rutas estáticas públicas + posts published +
// autores + topics, todo desde las queries existentes. Las rutas privadas
// (/write, /library, /dashboard, /settings) NO van aquí — quedan en disallow
// del robots. La home se marca con prioridad máxima; el resto hereda defaults.
//
// i18n (feature 57): cada ruta lógica emite UNA entrada cuya URL principal es la
// del locale por defecto (/es/…) más `alternates.languages` con hreflang es/en,
// usando getPathname de next-intl para prefijar el locale (sin hardcodear
// '/es'/'/en'). Es el patrón idiomático de next-intl para sitemaps multi-locale.

// Construye el par {url principal, alternates es/en} de una ruta LÓGICA (sin
// prefijo, p. ej. '/post/foo'). getPathname añade el prefijo de cada locale.
function localizedEntry (href: string): {
  url: string
  alternates: { languages: Record<string, string> }
} {
  return {
    url: absoluteUrl(getPathname({ locale: routing.defaultLocale, href })),
    alternates: {
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, absoluteUrl(getPathname({ locale: l, href }))])
      ),
    },
  }
}

export default async function sitemap (): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()
  const [posts, authors, topics] = await Promise.all([
    getSitemapPosts(supabase),
    getAuthorsDirectory(supabase),
    getTopics(supabase),
  ])

  const staticRoutes: MetadataRoute.Sitemap = [
    { ...localizedEntry('/'), priority: 1, changeFrequency: 'daily' },
    { ...localizedEntry('/about'), priority: 0.5, changeFrequency: 'yearly' },
    { ...localizedEntry('/authors'), priority: 0.6, changeFrequency: 'weekly' },
    { ...localizedEntry('/topics'), priority: 0.6, changeFrequency: 'weekly' },
    // Páginas de footer (feature 55): contenido estático que cambia poco.
    { ...localizedEntry('/help'), priority: 0.4, changeFrequency: 'yearly' },
    { ...localizedEntry('/privacy'), priority: 0.3, changeFrequency: 'yearly' },
    { ...localizedEntry('/terms'), priority: 0.3, changeFrequency: 'yearly' },
  ]

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    ...localizedEntry(`/post/${post.slug}`),
    lastModified: post.published_at ?? undefined,
    priority: 0.8,
    changeFrequency: 'monthly',
  }))

  const authorRoutes: MetadataRoute.Sitemap = authors.map((author) => ({
    ...localizedEntry(`/author/${author.username}`),
    priority: 0.5,
    changeFrequency: 'weekly',
  }))

  const topicRoutes: MetadataRoute.Sitemap = topics.map((topic) => ({
    ...localizedEntry(`/topic/${topic.slug}`),
    priority: 0.5,
    changeFrequency: 'weekly',
  }))

  return [...staticRoutes, ...postRoutes, ...authorRoutes, ...topicRoutes]
}
