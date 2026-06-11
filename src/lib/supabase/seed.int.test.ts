import { beforeAll, describe, expect, it } from 'vitest'

import { createAnonClient } from './int-test-helpers'

// Verifica los contenidos mínimos del seed (supabase/seed.sql) tal y como los
// ve un visitante anónimo. Requiere el stack local arriba y `pnpm db:reset`.

// Usernames deterministas de supabase/seed.sql. TODAS las aserciones se
// acotan a estos autores porque `pnpm e2e` crea usuarios reales sin avatar
// (e2e+<ts>@test.local, f8) y desde la f10 también publica posts reales
// (e2e/write.spec.ts, slug 'e2e-%', a veces con autora del seed), así que
// los asserts de posts excluyen además slug LIKE 'e2e-%': la suite debe
// seguir verde sin db:reset.
const SEED_USERNAMES = [
  'mayalinde',
  'eliasvera',
  'junokade',
  'irisokafor',
  'tomasrey',
  'saralowe',
]

describe('seed: contenidos mínimos visibles para anon', () => {
  const anon = createAnonClient()
  let seedAuthorIds: string[] = []

  beforeAll(async () => {
    const { data, error } = await anon
      .from('profiles')
      .select('id')
      .in('username', SEED_USERNAMES)
    expect(error).toBeNull()
    seedAuthorIds = (data ?? []).map((profile) => profile.id)
  })

  it('expone los 6 autores del seed con username, nombre y avatar', async () => {
    const { data, error } = await anon
      .from('profiles')
      .select('username, name, avatar_url')
      .in('username', SEED_USERNAMES)
    expect(error).toBeNull()
    const profiles = data ?? []
    expect(profiles).toHaveLength(SEED_USERNAMES.length)
    for (const profile of profiles) {
      expect(profile.username).toBeTruthy()
      expect(profile.name).toBeTruthy()
      expect(profile.avatar_url).toMatch(/^\/images\//)
    }
  })

  it('expone al menos 8 topics con nombre, slug y descripción', async () => {
    const { data, error } = await anon
      .from('topics')
      .select('name, slug, description')
    expect(error).toBeNull()
    const topics = data ?? []
    expect(topics.length).toBeGreaterThanOrEqual(8)
    for (const topic of topics) {
      expect(topic.name).toBeTruthy()
      expect(topic.slug).toMatch(/^[a-z0-9-]+$/)
      expect(topic.description).toBeTruthy()
    }
  })

  it('expone al menos 20 posts published completos con cover de public/images', async () => {
    const { data, error } = await anon
      .from('posts')
      .select('title, slug, excerpt, content, cover_image, status, published_at')
      .eq('status', 'published')
      .in('author_id', seedAuthorIds)
      .not('slug', 'like', 'e2e-%')
    expect(error).toBeNull()
    const posts = data ?? []
    expect(posts.length).toBeGreaterThanOrEqual(20)
    for (const post of posts) {
      expect(post.title).toBeTruthy()
      expect(post.slug).toMatch(/^[a-z0-9-]+$/)
      expect(post.excerpt).toBeTruthy()
      expect(post.content).toBeTruthy()
      expect(post.cover_image).toMatch(/^\/images\//)
      expect(post.published_at).not.toBeNull()
    }
  })

  it('cada post published del seed tiene al menos un topic en post_topics', async () => {
    const { data: posts, error: postsError } = await anon
      .from('posts')
      .select('id')
      .eq('status', 'published')
      .in('author_id', seedAuthorIds)
      .not('slug', 'like', 'e2e-%')
    expect(postsError).toBeNull()

    const { data: postTopics, error: topicsError } = await anon
      .from('post_topics')
      .select('post_id')
    expect(topicsError).toBeNull()

    const taggedPostIds = new Set((postTopics ?? []).map((row) => row.post_id))
    for (const post of posts ?? []) {
      expect(taggedPostIds.has(post.id)).toBe(true)
    }
  })

  it('expone claps de ejemplo (contadores públicos)', async () => {
    const { data, error } = await anon.from('claps').select('post_id, count')
    expect(error).toBeNull()
    const claps = data ?? []
    expect(claps.length).toBeGreaterThanOrEqual(1)
    for (const clap of claps) {
      expect(clap.count).toBeGreaterThanOrEqual(1)
    }
  })
})
