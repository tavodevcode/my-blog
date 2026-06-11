import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getTopics } from './get-topics'

describe('getTopics', () => {
  const anon = createAnonClient()

  it('devuelve los 9 topics del seed ordenados alfabéticamente', async () => {
    const topics = await getTopics(anon)
    expect(topics.length).toBeGreaterThanOrEqual(9)

    const names = topics.map((topic) => topic.name)
    expect(names).toEqual([...names].sort())
    expect(topics.map((topic) => topic.slug)).toContain('poetry')
  })

  it('cada topic trae nombre, slug y descripción', async () => {
    const topics = await getTopics(anon)
    for (const topic of topics) {
      expect(topic.name).toBeTruthy()
      expect(topic.slug).toMatch(/^[a-z0-9-]+$/)
      expect(topic.description).toBeTruthy()
    }
  })
})
