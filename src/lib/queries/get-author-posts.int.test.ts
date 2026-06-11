import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getAuthorByUsername } from './get-author-by-username'
import { getAuthorPosts } from './get-author-posts'

// junokade tiene 4 posts published y 1 draft ('borrador-poemas-del-puerto')
// en el seed: el draft nunca debe aparecer en su listado público.

describe('getAuthorPosts', () => {
  const anon = createAnonClient()

  it('devuelve solo los posts published del autor, del más reciente al más antiguo', async () => {
    const juno = await getAuthorByUsername(anon, 'junokade')
    if (!juno) throw new Error('junokade no está en el seed')

    const posts = await getAuthorPosts(anon, juno.id)
    expect(posts.map((post) => post.slug)).toEqual([
      'sobre-el-ritmo',
      'la-ciudad-a-las-seis',
      'poemas-para-leer-de-pie',
      'esquinas',
    ])
    for (const post of posts) {
      expect(post.author.username).toBe('junokade')
    }
  })

  it('devuelve [] para un autor sin posts (id válido pero ajeno al seed)', async () => {
    const posts = await getAuthorPosts(
      anon,
      '00000000-0000-4000-a000-000000000000'
    )
    expect(posts).toEqual([])
  })
})
