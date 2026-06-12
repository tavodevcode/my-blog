import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getTopics } from './get-topics'
import { getTopTopics } from './get-top-topics'

describe('getTopTopics', () => {
  const anon = createAnonClient()

  // Asserts relativos: los E2E publican posts (p. ej. en Craft) sin reset,
  // así que no se fijan nombres concretos, solo las invariantes del orden.
  it('devuelve los 3 topics con más posts published, en orden descendente', async () => {
    const results = await getTopTopics(anon, 3)

    expect(results).toHaveLength(3)
    const counts = results.map((topic) => topic.stories)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    for (const topic of results) {
      expect(topic.stories).toBeGreaterThan(0)
    }
  })

  it('los topics devueltos existen de verdad (slug del seed, no inventados)', async () => {
    const [results, all] = await Promise.all([
      getTopTopics(anon, 3),
      getTopics(anon),
    ])
    const knownSlugs = new Set(all.map((topic) => topic.slug))
    for (const topic of results) {
      expect(knownSlugs.has(topic.slug)).toBe(true)
    }
  })

  it('respeta el límite pedido', async () => {
    const results = await getTopTopics(anon, 1)
    expect(results).toHaveLength(1)
  })

  it('Essays es el topic con más posts del seed (7), por delante de Memoir (6)', async () => {
    // Estable sin reset: los E2E publican en Craft (2 en el seed) y harían
    // falta >4 posts e2e acumulados para alcanzar a Memoir; si esto fallara
    // en un entorno muy sucio, db:reset lo deja determinista.
    const results = await getTopTopics(anon, 2)
    const essays = results.find((topic) => topic.slug === 'essays')
    const memoir = results.find((topic) => topic.slug === 'memoir')
    expect(essays).toBeDefined()
    expect(essays!.stories).toBeGreaterThanOrEqual(7)
    if (memoir !== undefined) {
      expect(essays!.stories).toBeGreaterThanOrEqual(memoir.stories)
    }
  })
})
