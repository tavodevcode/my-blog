import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'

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

  it('stories es el conteo real de posts published y public del autor (sin drafts ni unlisted)', async () => {
    // junokade tiene un draft en el seed ('borrador-poemas-del-puerto') que
    // NO debe contar. El esperado se calcula con una query independiente que
    // filtra published + visibility public (f40), igual que searchAuthors, para
    // que el test sea robusto a posts publicados por los E2E.
    const [result] = await searchAuthors(anon, 'junokade')
    expect(result).toBeDefined()

    const { count, error } = await anon
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', result.id)
      .eq('status', 'published')
      .eq('visibility', 'public')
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

  describe('con un profile sin posts published (cuenta fantasma estilo E2E)', () => {
    let ghost: IntTestUser
    let ghostUsername: string

    beforeAll(async () => {
      // El trigger handle_new_user le crea el profile sin publicar ningún post.
      ghost = await createIntTestUser('search-ghost')
      const { data } = await ghost.client
        .from('profiles')
        .select('username')
        .eq('id', ghost.id)
        .single()
      ghostUsername = data!.username
    })

    afterAll(async () => {
      await deleteIntTestUser(ghost.id)
    })

    it('NO aparece en la búsqueda aunque su username matchee (f33: filtro >=1 post)', async () => {
      // Buscamos por su username exacto: el ilike lo encontraría, pero el
      // filtro de posts published lo excluye.
      const results = await searchAuthors(anon, ghostUsername)
      expect(results.map((author) => author.id)).not.toContain(ghost.id)
    })

    it('los autores del seed con posts siguen apareciendo', async () => {
      const results = await searchAuthors(anon, 'junokade')
      expect(results.map((author) => author.username)).toContain('junokade')
    })
  })
})
