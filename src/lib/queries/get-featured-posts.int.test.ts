import { describe, expect, it } from 'vitest'

import { createAnonClient, type TestClient } from '@/lib/supabase/int-test-helpers'

import { getFeaturedPosts } from './get-featured-posts'

// Claps del seed: esquinas=20, el-rio-recuerda=12+5=17,
// la-libreria-de-los-martes=8, preguntas-de-bolsillo=4,
// doce-horas-en-un-tren-nocturno=3. Desde la f11 los claps son una feature
// real y crecen con cada run de e2e (engagement.spec aplaude el-rio-recuerda
// con usuarios e2e que persisten), así que el ranking esperado se recalcula
// de la DB — directo de las tablas, no vía la query bajo test — en vez de
// fijar los conteos del seed (mismo criterio anti-flaky que seed.int.test).

interface RankedPost {
  slug: string
  clapTotal: number
}

async function readClapRanking (anon: TestClient): Promise<RankedPost[]> {
  const { data: posts, error: postsError } = await anon
    .from('posts')
    .select('id, slug, published_at')
    .eq('status', 'published')
    // Mismo filtro que getFeaturedPosts (f40): los unlisted no entran al ranking.
    .eq('visibility', 'public')
  if (postsError !== null) throw new Error(postsError.message)

  const { data: claps, error: clapsError } = await anon
    .from('claps')
    .select('post_id, count')
  if (clapsError !== null) throw new Error(clapsError.message)

  const totals = new Map<string, number>()
  for (const clap of claps ?? []) {
    totals.set(clap.post_id, (totals.get(clap.post_id) ?? 0) + clap.count)
  }

  return (posts ?? [])
    .map((post) => ({
      slug: post.slug,
      published_at: post.published_at,
      clapTotal: totals.get(post.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.clapTotal - a.clapTotal ||
        (b.published_at ?? '').localeCompare(a.published_at ?? '')
    )
    .map(({ slug, clapTotal }) => ({ slug, clapTotal }))
}

describe('getFeaturedPosts', () => {
  const anon = createAnonClient()

  it('devuelve los posts con más claps acumulados, de mayor a menor', async () => {
    const ranking = await readClapRanking(anon)
    const featured = await getFeaturedPosts(anon)

    expect(featured).toHaveLength(3)
    expect(
      featured.map((post) => ({ slug: post.slug, clapTotal: post.clapTotal }))
    ).toEqual(ranking.slice(0, 3))
    // Ancla del seed: el top siempre tiene al menos los 20 claps de esquinas
    // (los claps solo crecen; los usuarios int se borran con sus filas).
    expect(featured[0].clapTotal).toBeGreaterThanOrEqual(20)
  })

  it('respeta el límite pedido', async () => {
    const ranking = await readClapRanking(anon)
    const featured = await getFeaturedPosts(anon, 1)
    expect(featured).toHaveLength(1)
    expect(featured[0].slug).toBe(ranking[0].slug)
  })

  it('mantiene el shape de listado (autor y topics embebidos)', async () => {
    const featured = await getFeaturedPosts(anon)
    for (const post of featured) {
      expect(post.author.username).toBeTruthy()
      expect(post.topics.length).toBeGreaterThanOrEqual(1)
      expect(post.published_at).not.toBeNull()
    }
  })
})
