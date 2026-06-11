import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getTopicWithPosts } from './get-topic-with-posts'

// Posts del topic 'poetry' en el seed, por published_at desc:
// sobre-el-ritmo (05-18), la-ciudad-a-las-seis (04-02),
// poemas-para-leer-de-pie (02-23), esquinas (01-19).

describe('getTopicWithPosts', () => {
  const anon = createAnonClient()

  it('devuelve el topic y sus posts published ordenados por published_at desc', async () => {
    const topic = await getTopicWithPosts(anon, 'poetry')
    expect(topic).not.toBeNull()
    if (!topic) throw new Error('topic inesperadamente null')

    expect(topic.name).toBe('Poetry')
    expect(topic.description).toBeTruthy()
    expect(topic.posts.map((post) => post.slug)).toEqual([
      'sobre-el-ritmo',
      'la-ciudad-a-las-seis',
      'poemas-para-leer-de-pie',
      'esquinas',
    ])
  })

  it('los posts del topic mantienen el shape de listado (autor y topics)', async () => {
    const topic = await getTopicWithPosts(anon, 'fiction')
    if (!topic) throw new Error('fiction no está en el seed')

    expect(topic.posts.length).toBeGreaterThanOrEqual(3)
    for (const post of topic.posts) {
      expect(post.author.username).toBeTruthy()
      expect(post.topics.map((t) => t.slug)).toContain('fiction')
    }
  })

  it('devuelve null para un slug de topic inexistente', async () => {
    const topic = await getTopicWithPosts(anon, 'no-existe-este-topic')
    expect(topic).toBeNull()
  })
})
