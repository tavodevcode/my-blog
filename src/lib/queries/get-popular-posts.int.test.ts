import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
  type TestClient,
} from '@/lib/supabase/int-test-helpers'

import { getPopularPosts } from './get-popular-posts'

// Integración de getPopularPosts (tab "Popular" del home, f49) contra el stack
// local, sin mocks. El ranking esperado se recalcula de las tablas (no vía la
// query bajo test), como get-featured-posts.int: los claps crecen con cada run
// de e2e, así que fijar conteos del seed sería flaky.
//
// Para los 3 filtros (visibility/fecha/archived), un owner desechable inserta
// posts de control que NO deben aparecer (vía su propia sesión, respetando RLS)
// y se borra en afterAll con cascade.

interface RankedPost {
  slug: string
  clapTotal: number
}

async function readClapRanking (anon: TestClient): Promise<RankedPost[]> {
  const { data: posts, error: postsError } = await anon
    .from('posts')
    .select('id, slug, published_at')
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .is('archived_at', null)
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

describe('getPopularPosts (integración, stack local)', () => {
  const anon = createAnonClient()

  it('ordena por claps acumulados desc (empate → más reciente primero)', async () => {
    const ranking = await readClapRanking(anon)
    const popular = await getPopularPosts(anon, 100)

    // Mismo orden por slug que el ranking calculado directo de las tablas.
    expect(popular.map((post) => post.slug)).toEqual(ranking.map((post) => post.slug))
    expect(popular.length).toBeGreaterThanOrEqual(3)
  })

  it('mantiene el shape de listado (autor y topics embebidos)', async () => {
    const popular = await getPopularPosts(anon)
    for (const post of popular) {
      expect(post.author.username).toBeTruthy()
      expect(post.topics.length).toBeGreaterThanOrEqual(1)
      expect(post.published_at).not.toBeNull()
    }
  })

  describe('respeta los 3 filtros de listado público (f40/f41/f46)', () => {
    let owner: IntTestUser
    let token: string
    let unlistedSlug: string
    let futureSlug: string
    let archivedSlug: string

    beforeAll(async () => {
      owner = await createIntTestUser('int-popular-owner')
      token = owner.id.slice(0, 8)
      unlistedSlug = `pop-unlisted-${token}`
      futureSlug = `pop-future-${token}`
      archivedSlug = `pop-archived-${token}`

      const past = '2026-06-01T09:00:00Z'
      const future = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()

      const { error } = await owner.client.from('posts').insert([
        // unlisted (f40): no aparece en listados.
        {
          author_id: owner.id,
          title: `Popular unlisted ${token}`,
          slug: unlistedSlug,
          excerpt: 'control unlisted',
          content: 'palabra '.repeat(40),
          status: 'published',
          visibility: 'unlisted',
          published_at: past,
        },
        // programado a futuro (f41): no aparece hasta su fecha.
        {
          author_id: owner.id,
          title: `Popular future ${token}`,
          slug: futureSlug,
          excerpt: 'control future',
          content: 'palabra '.repeat(40),
          status: 'published',
          visibility: 'public',
          published_at: future,
        },
        // archivado (f46): no aparece en listados.
        {
          author_id: owner.id,
          title: `Popular archived ${token}`,
          slug: archivedSlug,
          excerpt: 'control archived',
          content: 'palabra '.repeat(40),
          status: 'published',
          visibility: 'public',
          published_at: past,
          archived_at: past,
        },
      ])
      expect(error).toBeNull()
    })

    afterAll(async () => {
      await deleteIntTestUser(owner.id)
    })

    it('excluye unlisted, programado a futuro y archivado', async () => {
      const slugs = (await getPopularPosts(anon, 200)).map((post) => post.slug)
      expect(slugs).not.toContain(unlistedSlug)
      expect(slugs).not.toContain(futureSlug)
      expect(slugs).not.toContain(archivedSlug)
    })
  })
})
