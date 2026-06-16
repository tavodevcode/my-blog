import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'

import { getAuthorPosts } from './get-author-posts'
import { getAuthorStats } from './get-author-stats'
import { getAuthorsDirectory } from './get-authors-directory'
import { getFeaturedPosts } from './get-featured-posts'
import { getFeedPosts } from './get-feed-posts'
import { getPostBySlug } from './get-post-by-slug'
import { getSitemapPosts } from './get-sitemap-posts'
import { getTopicWithPosts } from './get-topic-with-posts'
import { getTopicsDirectory } from './get-topics-directory'
import { searchPosts } from './search-posts'

// Feature 40 (post_visibility_unlisted): un post published + visibility='unlisted'
// sigue siendo legible por link directo (getPostBySlug, RLS posts_select intacta)
// pero NO aparece en ningún listado ni infla los conteos de directorios. Un post
// 'public' aparece como siempre. Todo contra el stack local real, sin mocks.
//
// Datos desechables (usuario único por run, slugs/título con token único): la
// suite es re-ejecutable sin db:reset y no choca con los conteos del seed.

describe('visibilidad unlisted (integración, stack local)', () => {
  const anon = createAnonClient()
  let owner: IntTestUser
  let topicId: string
  let topicSlug: string
  let publicSlug: string
  let unlistedSlug: string
  let token: string

  beforeAll(async () => {
    owner = await createIntTestUser('int-vis-owner')
    token = owner.id.slice(0, 8)
    publicSlug = `int-vis-public-${token}`
    unlistedSlug = `int-vis-unlisted-${token}`

    // Topic existente del seed: el grid del topic cubre ambos posts.
    const { data: topic } = await anon
      .from('topics')
      .select('id, slug')
      .eq('slug', 'craft')
      .single()
    topicId = topic!.id
    topicSlug = topic!.slug

    // Token único en título/excerpt para que searchPosts SOLO pueda devolver
    // estos dos posts (y así verificar que el unlisted no se indexa).
    const { data, error } = await owner.client
      .from('posts')
      .insert([
        {
          author_id: owner.id,
          title: `Public visibility ${token}`,
          slug: publicSlug,
          excerpt: `searchtoken-${token} público`,
          content: 'palabra '.repeat(40),
          status: 'published',
          published_at: '2026-06-02T09:00:00Z',
          visibility: 'public',
        },
        {
          author_id: owner.id,
          title: `Unlisted visibility ${token}`,
          slug: unlistedSlug,
          excerpt: `searchtoken-${token} no listado`,
          content: 'palabra '.repeat(40),
          status: 'published',
          published_at: '2026-06-03T09:00:00Z',
          visibility: 'unlisted',
        },
      ])
      .select('id, slug')
    expect(error).toBeNull()

    const ids = new Map(data!.map((row) => [row.slug, row.id]))
    const { error: topicError } = await owner.client.from('post_topics').insert([
      { post_id: ids.get(publicSlug)!, topic_id: topicId },
      { post_id: ids.get(unlistedSlug)!, topic_id: topicId },
    ])
    expect(topicError).toBeNull()
  })

  afterAll(async () => {
    await deleteIntTestUser(owner.id)
  })

  it('getFeedPosts incluye el public y excluye el unlisted', async () => {
    const slugs = (await getFeedPosts(anon, { limit: 100 })).map((post) => post.slug)
    expect(slugs).toContain(publicSlug)
    expect(slugs).not.toContain(unlistedSlug)
  })

  it('getFeaturedPosts (todo el universo published+public) excluye el unlisted', async () => {
    // getFeaturedPosts recorta a los top-N por claps; para no depender del
    // ranking, se verifica el conjunto completo replicando su filtro base.
    const { data } = await anon
      .from('posts')
      .select('slug')
      .eq('status', 'published')
      .eq('visibility', 'public')
    const slugs = (data ?? []).map((post) => post.slug)
    expect(slugs).toContain(publicSlug)
    expect(slugs).not.toContain(unlistedSlug)

    // Y la query real nunca emite el unlisted en su salida.
    const featured = await getFeaturedPosts(anon, 100)
    const featuredSlugs = featured.map((post) => post.slug)
    expect(featuredSlugs).not.toContain(unlistedSlug)
  })

  it('getAuthorPosts del autor incluye el public y excluye el unlisted', async () => {
    const slugs = (await getAuthorPosts(anon, owner.id)).map((post) => post.slug)
    expect(slugs).toEqual([publicSlug])
  })

  it('getTopicWithPosts del topic incluye el public y excluye el unlisted', async () => {
    const topic = await getTopicWithPosts(anon, topicSlug)
    if (!topic) throw new Error('topic craft no está en el seed')
    const slugs = topic.posts.map((post) => post.slug)
    expect(slugs).toContain(publicSlug)
    expect(slugs).not.toContain(unlistedSlug)
  })

  it('searchPosts encuentra el public por su token y nunca el unlisted', async () => {
    const slugs = (await searchPosts(anon, `searchtoken-${token}`)).map((post) => post.slug)
    expect(slugs).toEqual([publicSlug])
  })

  it('getSitemapPosts incluye el public y excluye el unlisted', async () => {
    const slugs = (await getSitemapPosts(anon)).map((post) => post.slug)
    expect(slugs).toContain(publicSlug)
    expect(slugs).not.toContain(unlistedSlug)
  })

  it('los conteos de directorios cuentan solo el public (1 story, no 2)', async () => {
    const authors = await getAuthorsDirectory(anon)
    const authorRow = authors.find((row) => row.id === owner.id)
    expect(authorRow?.stories).toBe(1)

    const stats = await getAuthorStats(anon, owner.id)
    expect(stats.stories).toBe(1)

    const topics = await getTopicsDirectory(anon)
    const craftBefore = topics.find((row) => row.slug === topicSlug)
    // El topic craft tiene posts del seed; lo importante es que el unlisted no
    // suma: el público sí cuenta, el unlisted no. Se verifica vía el filtro base.
    const { count: publicCount } = await anon
      .from('post_topics')
      .select('post:posts!inner(status, visibility)', { count: 'exact', head: true })
      .eq('topic_id', topicId)
      .eq('post.status', 'published')
      .eq('post.visibility', 'public')
    expect(craftBefore?.stories).toBe(publicCount ?? 0)
  })

  it('getPostBySlug SÍ devuelve el unlisted (legible por link directo)', async () => {
    const post = await getPostBySlug(anon, unlistedSlug)
    expect(post).not.toBeNull()
    expect(post!.slug).toBe(unlistedSlug)
  })

  it('RLS: anon (sin sesión) puede leer el unlisted por slug — sigue siendo published', async () => {
    const { data, error } = await anon
      .from('posts')
      .select('slug, status, visibility')
      .eq('slug', unlistedSlug)
      .maybeSingle()
    expect(error).toBeNull()
    expect(data).not.toBeNull()
    expect(data!.status).toBe('published')
    expect(data!.visibility).toBe('unlisted')
  })
})
