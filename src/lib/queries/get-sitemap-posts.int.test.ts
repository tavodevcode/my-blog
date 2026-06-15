import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getFeedPosts } from './get-feed-posts'
import { getSitemapPosts } from './get-sitemap-posts'

describe('getSitemapPosts', () => {
  const anon = createAnonClient()

  it('devuelve todos los posts published (sin el límite de paginación del feed)', async () => {
    const [sitemap, feedPage] = await Promise.all([
      getSitemapPosts(anon),
      getFeedPosts(anon, { limit: 20 }),
    ])

    expect(sitemap.length).toBeGreaterThanOrEqual(20)
    // El sitemap no recorta a una página: trae al menos tantos como el feed.
    expect(sitemap.length).toBeGreaterThanOrEqual(feedPage.length)
  })

  it('cada entrada trae slug válido y fecha de publicación', async () => {
    const sitemap = await getSitemapPosts(anon)
    for (const post of sitemap) {
      expect(post.slug).toMatch(/^[a-z0-9-]+$/)
      expect(post.published_at).toBeTruthy()
    }
  })
})
