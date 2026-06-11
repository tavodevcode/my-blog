import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getFeedPosts } from './get-feed-posts'

// Contra el seed local (21 posts published): el más reciente es
// 'doce-horas-en-un-tren-nocturno' (2026-06-01). Desde la f10,
// e2e/write.spec.ts publica posts reales (slug con prefijo 'e2e-') con
// published_at = now: el orden se verifica sobre TODO el feed, pero el "más
// reciente del seed" se asserta ignorando los posts e2e para que la suite
// siga verde sin db:reset.

describe('getFeedPosts', () => {
  const anon = createAnonClient()

  it('devuelve los posts published del seed ordenados por published_at desc', async () => {
    const posts = await getFeedPosts(anon, { limit: 50 })
    expect(posts.length).toBeGreaterThanOrEqual(20)

    const seedPosts = posts.filter((post) => !post.slug.startsWith('e2e-'))
    expect(seedPosts[0].slug).toBe('doce-horas-en-un-tren-nocturno')

    const dates = posts.map((post) => post.published_at ?? '')
    const newestFirst = [...dates].sort().reverse()
    expect(dates).toEqual(newestFirst)
  })

  it('cada post trae autor y al menos un topic embebidos', async () => {
    const posts = await getFeedPosts(anon)
    expect(posts.length).toBeGreaterThan(0)
    for (const post of posts) {
      expect(post.author.username).toBeTruthy()
      expect(post.author.name).toBeTruthy()
      expect(post.topics.length).toBeGreaterThanOrEqual(1)
    }
  })

  it('pagina con limit y offset sin solapar resultados', async () => {
    const firstPage = await getFeedPosts(anon, { limit: 5 })
    const secondPage = await getFeedPosts(anon, { limit: 5, offset: 5 })
    expect(firstPage).toHaveLength(5)
    expect(secondPage).toHaveLength(5)

    const firstSlugs = new Set(firstPage.map((post) => post.slug))
    for (const post of secondPage) {
      expect(firstSlugs.has(post.slug)).toBe(false)
    }
  })
})
