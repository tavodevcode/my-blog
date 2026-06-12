import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { searchAuthors } from './search-authors'

describe('searchAuthors', () => {
  const anon = createAnonClient()

  it('encuentra por nombre sin importar mayúsculas/minúsculas (ilike)', async () => {
    const lower = await searchAuthors(anon, 'maya')
    const upper = await searchAuthors(anon, 'MAYA')

    expect(lower.map((author) => author.username)).toContain('mayalinde')
    expect(upper.map((author) => author.username)).toEqual(
      lower.map((author) => author.username)
    )
  })

  it('encuentra también por username (ilike)', async () => {
    const results = await searchAuthors(anon, 'junokade')
    expect(results.map((author) => author.username)).toContain('junokade')
  })

  it('stories es el conteo real de posts published del autor (sin drafts)', async () => {
    // junokade tiene un draft en el seed ('borrador-poemas-del-puerto') que
    // NO debe contar. El esperado se calcula con una query independiente
    // para que el test sea robusto a posts publicados por los E2E.
    const [result] = await searchAuthors(anon, 'junokade')
    expect(result).toBeDefined()

    const { count, error } = await anon
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', result.id)
      .eq('status', 'published')
    expect(error).toBeNull()
    expect(result.stories).toBe(count ?? 0)
    expect(result.stories).toBeGreaterThanOrEqual(4)
  })

  it('ordena alfabéticamente por nombre', async () => {
    // 'a' matchea a varios autores del seed (Maya, Sara, Iris, Tomás…).
    const results = await searchAuthors(anon, 'a')
    const names = results.map((author) => author.name)
    expect(names.length).toBeGreaterThanOrEqual(2)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('devuelve [] cuando no hay coincidencias', async () => {
    expect(await searchAuthors(anon, 'xyzzy-sin-autores')).toEqual([])
  })

  it('devuelve [] para una query vacía o solo espacios', async () => {
    expect(await searchAuthors(anon, '')).toEqual([])
    expect(await searchAuthors(anon, '   ')).toEqual([])
  })

  it('tolera caracteres reservados de PostgREST sin romper el filtro', async () => {
    const results = await searchAuthors(anon, 'maya, (linde)"')
    expect(results.map((author) => author.username)).toContain('mayalinde')
  })
})
