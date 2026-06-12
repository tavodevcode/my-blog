import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getTopicBySlug } from './get-topic-by-slug'

describe('getTopicBySlug', () => {
  const anon = createAnonClient()

  it('devuelve el topic del seed con su metadata (sin posts)', async () => {
    const topic = await getTopicBySlug(anon, 'poetry')
    expect(topic).not.toBeNull()
    if (!topic) throw new Error('poetry no está en el seed')

    expect(topic.name).toBe('Poetry')
    expect(topic.slug).toBe('poetry')
    expect(topic.description).toBeTruthy()
    expect(topic).not.toHaveProperty('posts')
  })

  it('devuelve null para un slug inexistente (la página responde notFound)', async () => {
    const topic = await getTopicBySlug(anon, 'no-existe-este-topic')
    expect(topic).toBeNull()
  })
})
