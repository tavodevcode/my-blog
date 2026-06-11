import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { searchPosts } from './search-posts'

describe('searchPosts', () => {
  const anon = createAnonClient()

  it('encuentra por título sin importar mayúsculas/minúsculas (ilike)', async () => {
    const lower = await searchPosts(anon, 'mapas')
    const upper = await searchPosts(anon, 'MAPAS')

    expect(lower.map((post) => post.slug)).toContain('mapas-que-mienten-un-poco')
    expect(upper.map((post) => post.slug)).toEqual(
      lower.map((post) => post.slug)
    )
  })

  it('encuentra términos que solo aparecen en el excerpt', async () => {
    // 'cauce' está en el excerpt de el-rio-recuerda, no en su título
    const results = await searchPosts(anon, 'cauce')
    expect(results.map((post) => post.slug)).toContain('el-rio-recuerda')
  })

  it('ordena los resultados por published_at desc', async () => {
    // 'libro' aparece en varios excerpts/títulos del seed
    const results = await searchPosts(anon, 'a')
    const dates = results.map((post) => post.published_at ?? '')
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('devuelve [] cuando no hay coincidencias', async () => {
    const results = await searchPosts(anon, 'xyzzy-sin-resultados')
    expect(results).toEqual([])
  })

  it('devuelve [] para una query vacía o solo espacios', async () => {
    expect(await searchPosts(anon, '')).toEqual([])
    expect(await searchPosts(anon, '   ')).toEqual([])
  })

  it('no expone drafts: buscar "borrador" como anon no devuelve nada', async () => {
    const results = await searchPosts(anon, 'borrador')
    expect(results).toEqual([])
  })

  it('tolera caracteres reservados de PostgREST sin romper el filtro', async () => {
    const results = await searchPosts(anon, 'mapas, (que) "mienten"')
    expect(results.map((post) => post.slug)).toContain(
      'mapas-que-mienten-un-poco'
    )
  })
})
