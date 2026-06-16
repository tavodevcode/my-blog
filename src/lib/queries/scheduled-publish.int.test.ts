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
import { searchPosts } from './search-posts'

// Feature 41 (scheduled_publish): un post published con published_at FUTURA es
// un post "programado". No debe ser visible para anon (ni por slug — la RLS
// posts_select_published_or_own ahora exige published_at <= now()) ni aparecer
// en ningún listado/conteo hasta su fecha. El dueño SÍ lo ve por slug (sesión
// autenticada). Un post con published_at PASADA (publicado al instante) aparece
// como siempre. Todo contra el stack local real, sin mocks.
//
// Datos desechables (usuario único por run, slugs/título con token único): la
// suite es re-ejecutable sin db:reset y no choca con los conteos del seed.

describe('publicación programada (integración, stack local)', () => {
  const anon = createAnonClient()
  let owner: IntTestUser
  let topicId: string
  let topicSlug: string
  let livePublicSlug: string
  let scheduledSlug: string
  let token: string
  // 30 días en el futuro: claramente fuera de cualquier margen de tolerancia.
  const futureIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  // En el pasado: post publicado normalmente (control).
  const pastIso = '2026-06-02T09:00:00Z'

  beforeAll(async () => {
    owner = await createIntTestUser('int-sched-owner')
    token = owner.id.slice(0, 8)
    livePublicSlug = `int-sched-live-${token}`
    scheduledSlug = `int-sched-future-${token}`

    const { data: topic } = await anon
      .from('topics')
      .select('id, slug')
      .eq('slug', 'craft')
      .single()
    topicId = topic!.id
    topicSlug = topic!.slug

    // Token único en título/excerpt para que searchPosts SOLO pueda devolver
    // estos dos posts (y así verificar que el programado no se indexa).
    const { data, error } = await owner.client
      .from('posts')
      .insert([
        {
          author_id: owner.id,
          title: `Live scheduled ${token}`,
          slug: livePublicSlug,
          excerpt: `schedtoken-${token} en vivo`,
          content: 'palabra '.repeat(40),
          status: 'published',
          published_at: pastIso,
          visibility: 'public',
        },
        {
          author_id: owner.id,
          title: `Future scheduled ${token}`,
          slug: scheduledSlug,
          excerpt: `schedtoken-${token} programado`,
          content: 'palabra '.repeat(40),
          status: 'published',
          published_at: futureIso,
          visibility: 'public',
        },
      ])
      .select('id, slug')
    expect(error).toBeNull()

    const ids = new Map(data!.map((row) => [row.slug, row.id]))
    const { error: topicError } = await owner.client.from('post_topics').insert([
      { post_id: ids.get(livePublicSlug)!, topic_id: topicId },
      { post_id: ids.get(scheduledSlug)!, topic_id: topicId },
    ])
    expect(topicError).toBeNull()
  })

  afterAll(async () => {
    await deleteIntTestUser(owner.id)
  })

  it('getFeedPosts incluye el live y excluye el programado', async () => {
    const slugs = (await getFeedPosts(anon, { limit: 100 })).map((post) => post.slug)
    expect(slugs).toContain(livePublicSlug)
    expect(slugs).not.toContain(scheduledSlug)
  })

  it('getFeaturedPosts nunca destaca el programado', async () => {
    const featured = await getFeaturedPosts(anon, 100)
    const slugs = featured.map((post) => post.slug)
    expect(slugs).not.toContain(scheduledSlug)
  })

  it('getAuthorPosts (perfil público) incluye el live y excluye el programado', async () => {
    const slugs = (await getAuthorPosts(anon, owner.id)).map((post) => post.slug)
    expect(slugs).toEqual([livePublicSlug])
  })

  it('getTopicWithPosts del topic incluye el live y excluye el programado', async () => {
    const topic = await getTopicWithPosts(anon, topicSlug)
    if (!topic) throw new Error('topic craft no está en el seed')
    const slugs = topic.posts.map((post) => post.slug)
    expect(slugs).toContain(livePublicSlug)
    expect(slugs).not.toContain(scheduledSlug)
  })

  it('searchPosts encuentra el live por su token y nunca el programado', async () => {
    const slugs = (await searchPosts(anon, `schedtoken-${token}`)).map((post) => post.slug)
    expect(slugs).toEqual([livePublicSlug])
  })

  it('getSitemapPosts incluye el live y excluye el programado', async () => {
    const slugs = (await getSitemapPosts(anon)).map((post) => post.slug)
    expect(slugs).toContain(livePublicSlug)
    expect(slugs).not.toContain(scheduledSlug)
  })

  it('los conteos de autor cuentan solo el live (1 story, no 2)', async () => {
    const authors = await getAuthorsDirectory(anon)
    const authorRow = authors.find((row) => row.id === owner.id)
    expect(authorRow?.stories).toBe(1)

    const stats = await getAuthorStats(anon, owner.id)
    expect(stats.stories).toBe(1)
  })

  it('RLS: anon NO puede leer el programado por slug (404)', async () => {
    const post = await getPostBySlug(anon, scheduledSlug)
    expect(post).toBeNull()

    // Y la lectura cruda directa tampoco lo ve (la policy lo oculta).
    const { data, error } = await anon
      .from('posts')
      .select('slug')
      .eq('slug', scheduledSlug)
      .maybeSingle()
    expect(error).toBeNull()
    expect(data).toBeNull()
  })

  it('RLS: anon SÍ puede leer el live por slug (published_at pasada)', async () => {
    const post = await getPostBySlug(anon, livePublicSlug)
    expect(post).not.toBeNull()
    expect(post!.slug).toBe(livePublicSlug)
  })

  it('el DUEÑO (sesión autenticada) SÍ ve su post programado por slug', async () => {
    const post = await getPostBySlug(owner.client, scheduledSlug)
    expect(post).not.toBeNull()
    expect(post!.slug).toBe(scheduledSlug)
  })

  it('el DUEÑO ve su programado en una lectura cruda de sus posts (dashboard)', async () => {
    const { data, error } = await owner.client
      .from('posts')
      .select('slug, published_at, status')
      .eq('author_id', owner.id)
    expect(error).toBeNull()
    const slugs = (data ?? []).map((row) => row.slug)
    expect(slugs).toContain(livePublicSlug)
    expect(slugs).toContain(scheduledSlug)
  })
})
