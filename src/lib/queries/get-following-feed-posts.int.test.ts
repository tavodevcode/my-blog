import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { followAuthor } from '@/lib/actions/follow-core'

import { getFollowingFeedPosts } from './get-following-feed-posts'

// Integración del feed "Following" (tab del home, f49) contra el stack local,
// sin mocks. Tres usuarios desechables por run: un follower, un autor SEGUIDO
// y un autor NO seguido. El follower solo debe ver los posts públicos del autor
// seguido; nunca los del no seguido ni los que rompen los 3 filtros públicos.
// Todo se borra en afterAll con cascade (re-ejecutable sin db:reset).

describe('getFollowingFeedPosts (integración, stack local)', () => {
  const anon = createAnonClient()
  let follower: IntTestUser
  let followed: IntTestUser
  let stranger: IntTestUser
  let token: string
  let followedPublicSlug: string
  let followedUnlistedSlug: string
  let followedFutureSlug: string
  let followedArchivedSlug: string
  let strangerPublicSlug: string

  beforeAll(async () => {
    follower = await createIntTestUser('int-following-follower')
    followed = await createIntTestUser('int-following-followed')
    stranger = await createIntTestUser('int-following-stranger')
    token = follower.id.slice(0, 8)
    followedPublicSlug = `fol-followed-public-${token}`
    followedUnlistedSlug = `fol-followed-unlisted-${token}`
    followedFutureSlug = `fol-followed-future-${token}`
    followedArchivedSlug = `fol-followed-archived-${token}`
    strangerPublicSlug = `fol-stranger-public-${token}`

    const past = '2026-06-01T09:00:00Z'
    const future = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()

    // Posts del autor seguido: 1 público válido + 3 que rompen un filtro.
    const { error: followedError } = await followed.client.from('posts').insert([
      {
        author_id: followed.id,
        title: `Followed public ${token}`,
        slug: followedPublicSlug,
        excerpt: 'sigue público',
        content: 'palabra '.repeat(40),
        status: 'published',
        visibility: 'public',
        published_at: past,
      },
      {
        author_id: followed.id,
        title: `Followed unlisted ${token}`,
        slug: followedUnlistedSlug,
        excerpt: 'sigue unlisted',
        content: 'palabra '.repeat(40),
        status: 'published',
        visibility: 'unlisted',
        published_at: past,
      },
      {
        author_id: followed.id,
        title: `Followed future ${token}`,
        slug: followedFutureSlug,
        excerpt: 'sigue future',
        content: 'palabra '.repeat(40),
        status: 'published',
        visibility: 'public',
        published_at: future,
      },
      {
        author_id: followed.id,
        title: `Followed archived ${token}`,
        slug: followedArchivedSlug,
        excerpt: 'sigue archived',
        content: 'palabra '.repeat(40),
        status: 'published',
        visibility: 'public',
        published_at: past,
        archived_at: past,
      },
    ])
    expect(followedError).toBeNull()

    // Post público del autor NO seguido: nunca debe aparecer en el feed.
    const { error: strangerError } = await stranger.client.from('posts').insert({
      author_id: stranger.id,
      title: `Stranger public ${token}`,
      slug: strangerPublicSlug,
      excerpt: 'extraño público',
      content: 'palabra '.repeat(40),
      status: 'published',
      visibility: 'public',
      published_at: past,
    })
    expect(strangerError).toBeNull()

    // El follower sigue SOLO al autor seguido.
    expect(await followAuthor(follower.client, follower.id, followed.id)).toBe(true)
  })

  afterAll(async () => {
    await deleteIntTestUser(follower.id)
    await deleteIntTestUser(followed.id)
    await deleteIntTestUser(stranger.id)
  })

  it('devuelve solo los posts públicos del autor seguido (no los del no seguido)', async () => {
    const slugs = (await getFollowingFeedPosts(follower.client, follower.id, 200))
      .map((post) => post.slug)
    expect(slugs).toContain(followedPublicSlug)
    expect(slugs).not.toContain(strangerPublicSlug)
  })

  it('respeta los 3 filtros públicos: excluye unlisted, futuro y archivado del seguido', async () => {
    const slugs = (await getFollowingFeedPosts(follower.client, follower.id, 200))
      .map((post) => post.slug)
    expect(slugs).not.toContain(followedUnlistedSlug)
    expect(slugs).not.toContain(followedFutureSlug)
    expect(slugs).not.toContain(followedArchivedSlug)
  })

  it('mantiene el shape de listado (autor y topics embebidos) y orden por fecha desc', async () => {
    const posts = await getFollowingFeedPosts(follower.client, follower.id, 200)
    const ours = posts.find((post) => post.slug === followedPublicSlug)
    expect(ours).toBeDefined()
    expect(ours!.author.username).toBeTruthy()
    // Orden global desc por published_at (mismo criterio que getFeedPosts).
    const dates = posts.map((post) => post.published_at ?? '')
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)))
  })

  it('anon (viewerId null) devuelve [] sin tocar la DB', async () => {
    expect(await getFollowingFeedPosts(anon, null)).toEqual([])
  })

  it('un usuario sin follows devuelve [] (empty state lo decide la page)', async () => {
    // stranger no sigue a nadie.
    expect(await getFollowingFeedPosts(stranger.client, stranger.id)).toEqual([])
  })
})
