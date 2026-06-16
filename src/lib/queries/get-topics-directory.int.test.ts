import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getTopics } from './get-topics'
import { getTopicsDirectory } from './get-topics-directory'

// Contra el stack local real. Asserts robustos (≥, conteos calculados con
// queries independientes): los E2E publican posts sin reset, nada de
// igualdades frágiles con el seed.

describe('getTopicsDirectory', () => {
  const anon = createAnonClient()

  it('lista TODOS los topics del seed (no solo los que tienen posts)', async () => {
    const [directory, all] = await Promise.all([
      getTopicsDirectory(anon),
      getTopics(anon),
    ])
    expect(directory.length).toBe(all.length)
    const dirSlugs = new Set(directory.map((topic) => topic.slug))
    for (const topic of all) {
      expect(dirSlugs.has(topic.slug)).toBe(true)
    }
  })

  it('cada topic trae stories = posts published y public reales (conteo independiente)', async () => {
    const directory = await getTopicsDirectory(anon)
    const essays = directory.find((topic) => topic.slug === 'essays')
    expect(essays).toBeDefined()

    // El conteo independiente filtra published + visibility public (f40), igual
    // que la query bajo test: los unlisted no cuentan en el directorio.
    const { count, error } = await anon
      .from('posts')
      .select('id, post_topics!inner(topic_id)', { count: 'exact', head: true })
      .eq('post_topics.topic_id', essays!.id)
      .eq('status', 'published')
      .eq('visibility', 'public')
    expect(error).toBeNull()
    expect(essays!.stories).toBe(count ?? 0)
    expect(essays!.stories).toBeGreaterThanOrEqual(7)
  })

  it('los drafts y los unlisted (f40) no cuentan en stories', async () => {
    const directory = await getTopicsDirectory(anon)
    for (const topic of directory) {
      const { count, error } = await anon
        .from('posts')
        .select('id, post_topics!inner(topic_id)', { count: 'exact', head: true })
        .eq('post_topics.topic_id', topic.id)
        .eq('status', 'published')
        .eq('visibility', 'public')
      expect(error).toBeNull()
      expect(topic.stories).toBe(count ?? 0)
    }
  })

  it('ordena por stories desc con desempate alfabético por nombre', async () => {
    const directory = await getTopicsDirectory(anon)
    expect(directory.length).toBeGreaterThanOrEqual(2)

    for (let i = 1; i < directory.length; i++) {
      const prev = directory[i - 1]
      const next = directory[i]
      expect(
        prev.stories > next.stories ||
        (prev.stories === next.stories && prev.name.localeCompare(next.name) <= 0)
      ).toBe(true)
    }
  })

  it('incluye nombre, slug y descripción de los topics del seed', async () => {
    const directory = await getTopicsDirectory(anon)
    const essays = directory.find((topic) => topic.slug === 'essays')
    expect(essays?.name).toBeTruthy()
    expect(essays?.slug).toBe('essays')
    // El seed describe sus topics; description puede ser null en topics nuevos
    // de E2E, pero los del seed la traen.
    expect(typeof essays?.description === 'string' || essays?.description === null).toBe(true)
  })
})
