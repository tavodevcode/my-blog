import { describe, expect, it } from 'vitest'

import { topicCrestImage } from './topic-crest'

const SEED_TOPIC_SLUGS = [
  'writing', 'poetry', 'fiction', 'essays', 'nature',
  'travel', 'philosophy', 'craft', 'memoir',
]

describe('topicCrestImage', () => {
  it('es determinista: el mismo slug devuelve siempre la misma imagen', () => {
    for (const slug of SEED_TOPIC_SLUGS) {
      expect(topicCrestImage(slug)).toBe(topicCrestImage(slug))
    }
  })

  it('devuelve siempre una ilustración de public/images', () => {
    for (const slug of [...SEED_TOPIC_SLUGS, 'un-topic-nuevo']) {
      expect(topicCrestImage(slug)).toMatch(/^\/images\/generated-\d+\.png$/)
    }
  })

  it('reparte: los topics del seed no acaban todos con el mismo crest', () => {
    const crests = new Set(SEED_TOPIC_SLUGS.map((slug) => topicCrestImage(slug)))
    expect(crests.size).toBeGreaterThan(1)
  })
})
