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

// Feature 46 (dashboard_archive): un post published archivado (archived_at no-NULL)
// SALE de la circulación pública — NO aparece en ningún listado ni infla conteos
// de directorios, y NO es legible por slug para anon (la RLS posts_select ahora
// exige archived_at is null en la rama pública, igual que con los programados de
// la f41). El DUEÑO sí ve su archivado por slug y en una lectura cruda de sus
// posts (dashboard). Un post activo (archived_at NULL) aparece como siempre. El
// archivado es REVERSIBLE: tras desarchivar, el post vuelve a los listados.
// Todo contra el stack local real, sin mocks.
//
// Datos desechables (usuario único por run, slugs/título con token único): la
// suite es re-ejecutable sin db:reset y no choca con los conteos del seed.

describe('archivado de posts (integración, stack local)', () => {
  const anon = createAnonClient()
  let owner: IntTestUser
  let topicId: string
  let topicSlug: string
  let liveSlug: string
  let archivedSlug: string
  let token: string

  beforeAll(async () => {
    owner = await createIntTestUser('int-arch-owner')
    token = owner.id.slice(0, 8)
    liveSlug = `int-arch-live-${token}`
    archivedSlug = `int-arch-archived-${token}`

    const { data: topic } = await anon
      .from('topics')
      .select('id, slug')
      .eq('slug', 'craft')
      .single()
    topicId = topic!.id
    topicSlug = topic!.slug

    // Token único en título/excerpt para que searchPosts SOLO pueda devolver
    // estos dos posts (y así verificar que el archivado no se indexa).
    const { data, error } = await owner.client
      .from('posts')
      .insert([
        {
          author_id: owner.id,
          title: `Live archive ${token}`,
          slug: liveSlug,
          excerpt: `archtoken-${token} en circulación`,
          content: 'palabra '.repeat(40),
          status: 'published',
          published_at: '2026-06-02T09:00:00Z',
          visibility: 'public',
          archived_at: null,
        },
        {
          author_id: owner.id,
          title: `Archived archive ${token}`,
          slug: archivedSlug,
          excerpt: `archtoken-${token} archivado`,
          content: 'palabra '.repeat(40),
          status: 'published',
          published_at: '2026-06-03T09:00:00Z',
          visibility: 'public',
          archived_at: '2026-06-10T09:00:00Z',
        },
      ])
      .select('id, slug')
    expect(error).toBeNull()

    const ids = new Map(data!.map((row) => [row.slug, row.id]))
    const { error: topicError } = await owner.client.from('post_topics').insert([
      { post_id: ids.get(liveSlug)!, topic_id: topicId },
      { post_id: ids.get(archivedSlug)!, topic_id: topicId },
    ])
    expect(topicError).toBeNull()
  })

  afterAll(async () => {
    await deleteIntTestUser(owner.id)
  })

  it('getFeedPosts incluye el activo y excluye el archivado', async () => {
    const slugs = (await getFeedPosts(anon, { limit: 100 })).map((post) => post.slug)
    expect(slugs).toContain(liveSlug)
    expect(slugs).not.toContain(archivedSlug)
  })

  it('getFeaturedPosts nunca destaca el archivado', async () => {
    const featured = await getFeaturedPosts(anon, 100)
    const slugs = featured.map((post) => post.slug)
    expect(slugs).not.toContain(archivedSlug)
  })

  it('getAuthorPosts (perfil público) incluye el activo y excluye el archivado', async () => {
    const slugs = (await getAuthorPosts(anon, owner.id)).map((post) => post.slug)
    expect(slugs).toEqual([liveSlug])
  })

  it('getTopicWithPosts del topic incluye el activo y excluye el archivado', async () => {
    const topic = await getTopicWithPosts(anon, topicSlug)
    if (!topic) throw new Error('topic craft no está en el seed')
    const slugs = topic.posts.map((post) => post.slug)
    expect(slugs).toContain(liveSlug)
    expect(slugs).not.toContain(archivedSlug)
  })

  it('searchPosts encuentra el activo por su token y nunca el archivado', async () => {
    const slugs = (await searchPosts(anon, `archtoken-${token}`)).map((post) => post.slug)
    expect(slugs).toEqual([liveSlug])
  })

  it('getSitemapPosts incluye el activo y excluye el archivado', async () => {
    const slugs = (await getSitemapPosts(anon)).map((post) => post.slug)
    expect(slugs).toContain(liveSlug)
    expect(slugs).not.toContain(archivedSlug)
  })

  it('los conteos de directorios cuentan solo el activo (1 story, no 2)', async () => {
    const authors = await getAuthorsDirectory(anon)
    const authorRow = authors.find((row) => row.id === owner.id)
    expect(authorRow?.stories).toBe(1)

    const stats = await getAuthorStats(anon, owner.id)
    expect(stats.stories).toBe(1)

    const topics = await getTopicsDirectory(anon)
    const craft = topics.find((row) => row.slug === topicSlug)
    // El topic craft tiene posts del seed; lo importante es que el archivado no
    // suma: el activo sí cuenta, el archivado no. Se verifica vía el filtro base.
    const { count: activeCount } = await anon
      .from('post_topics')
      .select('post:posts!inner(status, visibility, archived_at)', { count: 'exact', head: true })
      .eq('topic_id', topicId)
      .eq('post.status', 'published')
      .eq('post.visibility', 'public')
      .is('post.archived_at', null)
    expect(craft?.stories).toBe(activeCount ?? 0)
  })

  it('RLS: anon NO puede leer el archivado por slug (404)', async () => {
    const post = await getPostBySlug(anon, archivedSlug)
    expect(post).toBeNull()

    // Y la lectura cruda directa tampoco lo ve (la policy lo oculta).
    const { data, error } = await anon
      .from('posts')
      .select('slug')
      .eq('slug', archivedSlug)
      .maybeSingle()
    expect(error).toBeNull()
    expect(data).toBeNull()
  })

  it('RLS: anon SÍ puede leer el activo por slug', async () => {
    const post = await getPostBySlug(anon, liveSlug)
    expect(post).not.toBeNull()
    expect(post!.slug).toBe(liveSlug)
  })

  it('el DUEÑO (sesión autenticada) SÍ ve su post archivado por slug', async () => {
    const post = await getPostBySlug(owner.client, archivedSlug)
    expect(post).not.toBeNull()
    expect(post!.slug).toBe(archivedSlug)
  })

  it('el DUEÑO ve su archivado en una lectura cruda de sus posts (dashboard)', async () => {
    const { data, error } = await owner.client
      .from('posts')
      .select('slug, archived_at')
      .eq('author_id', owner.id)
    expect(error).toBeNull()
    const slugs = (data ?? []).map((row) => row.slug)
    expect(slugs).toContain(liveSlug)
    expect(slugs).toContain(archivedSlug)
  })

  it('desarchivar (archived_at = null) devuelve el post a los listados públicos', async () => {
    // Reversibilidad: se desarchiva y debe reaparecer en el feed; luego se
    // re-archiva para no contaminar el resto de asserts del describe.
    const { error: unarchiveError } = await owner.client
      .from('posts')
      .update({ archived_at: null })
      .eq('slug', archivedSlug)
    expect(unarchiveError).toBeNull()

    const slugs = (await getFeedPosts(anon, { limit: 100 })).map((post) => post.slug)
    expect(slugs).toContain(archivedSlug)

    const { error: rearchiveError } = await owner.client
      .from('posts')
      .update({ archived_at: '2026-06-10T09:00:00Z' })
      .eq('slug', archivedSlug)
    expect(rearchiveError).toBeNull()
  })
})
