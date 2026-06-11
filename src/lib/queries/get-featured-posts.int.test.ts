import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getFeaturedPosts } from './get-featured-posts'

// Claps del seed: esquinas=20, el-rio-recuerda=12+5=17,
// la-libreria-de-los-martes=8, preguntas-de-bolsillo=4,
// doce-horas-en-un-tren-nocturno=3.

describe('getFeaturedPosts', () => {
  const anon = createAnonClient()

  it('devuelve los posts con más claps del seed, de mayor a menor', async () => {
    const featured = await getFeaturedPosts(anon)
    expect(featured.map((post) => post.slug)).toEqual([
      'esquinas',
      'el-rio-recuerda',
      'la-libreria-de-los-martes',
    ])
    expect(featured[0].clapTotal).toBe(20)
    expect(featured[1].clapTotal).toBe(17)
    expect(featured[2].clapTotal).toBe(8)
  })

  it('respeta el límite pedido', async () => {
    const featured = await getFeaturedPosts(anon, 1)
    expect(featured).toHaveLength(1)
    expect(featured[0].slug).toBe('esquinas')
  })

  it('mantiene el shape de listado (autor y topics embebidos)', async () => {
    const featured = await getFeaturedPosts(anon)
    for (const post of featured) {
      expect(post.author.username).toBeTruthy()
      expect(post.topics.length).toBeGreaterThanOrEqual(1)
      expect(post.published_at).not.toBeNull()
    }
  })
})
