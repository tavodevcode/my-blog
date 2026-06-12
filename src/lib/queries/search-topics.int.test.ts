import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { searchTopics } from './search-topics'

describe('searchTopics', () => {
  const anon = createAnonClient()

  it('encuentra por nombre sin importar mayúsculas/minúsculas (ilike)', async () => {
    const lower = await searchTopics(anon, 'poe')
    const upper = await searchTopics(anon, 'POE')

    expect(lower.map((topic) => topic.slug)).toContain('poetry')
    expect(upper.map((topic) => topic.slug)).toEqual(
      lower.map((topic) => topic.slug)
    )
  })

  it('matchea por substring y ordena alfabéticamente', async () => {
    // 'i' está en Fiction, Writing, Philosophy… (varios topics del seed).
    const results = await searchTopics(anon, 'i')
    const names = results.map((topic) => topic.name)
    expect(names.length).toBeGreaterThanOrEqual(2)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('devuelve [] cuando no hay coincidencias', async () => {
    expect(await searchTopics(anon, 'xyzzy-sin-topics')).toEqual([])
  })

  it('devuelve [] para una query vacía o solo espacios', async () => {
    expect(await searchTopics(anon, '')).toEqual([])
    expect(await searchTopics(anon, '   ')).toEqual([])
  })

  it('tolera caracteres reservados de PostgREST sin romper el filtro', async () => {
    const results = await searchTopics(anon, 'poetry, ("')
    expect(results.map((topic) => topic.slug)).toContain('poetry')
  })
})
