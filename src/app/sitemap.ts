import type { MetadataRoute } from 'next'

import { getAuthorsDirectory } from '@/lib/queries/get-authors-directory'
import { getSitemapPosts } from '@/lib/queries/get-sitemap-posts'
import { getTopics } from '@/lib/queries/get-topics'
import { absoluteUrl } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'

// Sitemap (feature 28): home + rutas estáticas públicas + posts published +
// autores + topics, todo desde las queries existentes. Las rutas privadas
// (/write, /library, /dashboard, /settings) NO van aquí — quedan en disallow
// del robots. La home se marca con prioridad máxima; el resto hereda defaults.
export default async function sitemap (): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()
  const [posts, authors, topics] = await Promise.all([
    getSitemapPosts(supabase),
    getAuthorsDirectory(supabase),
    getTopics(supabase),
  ])

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), priority: 1, changeFrequency: 'daily' },
    { url: absoluteUrl('/about'), priority: 0.5, changeFrequency: 'yearly' },
    { url: absoluteUrl('/authors'), priority: 0.6, changeFrequency: 'weekly' },
    { url: absoluteUrl('/topics'), priority: 0.6, changeFrequency: 'weekly' },
    // Páginas de footer (feature 55): contenido estático que cambia poco.
    { url: absoluteUrl('/help'), priority: 0.4, changeFrequency: 'yearly' },
    { url: absoluteUrl('/privacy'), priority: 0.3, changeFrequency: 'yearly' },
    { url: absoluteUrl('/terms'), priority: 0.3, changeFrequency: 'yearly' },
  ]

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/post/${post.slug}`),
    lastModified: post.published_at ?? undefined,
    priority: 0.8,
    changeFrequency: 'monthly',
  }))

  const authorRoutes: MetadataRoute.Sitemap = authors.map((author) => ({
    url: absoluteUrl(`/author/${author.username}`),
    priority: 0.5,
    changeFrequency: 'weekly',
  }))

  const topicRoutes: MetadataRoute.Sitemap = topics.map((topic) => ({
    url: absoluteUrl(`/topic/${topic.slug}`),
    priority: 0.5,
    changeFrequency: 'weekly',
  }))

  return [...staticRoutes, ...postRoutes, ...authorRoutes, ...topicRoutes]
}
