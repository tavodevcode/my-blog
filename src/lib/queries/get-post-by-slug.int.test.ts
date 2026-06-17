import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getPostBySlug } from './get-post-by-slug'

describe('getPostBySlug', () => {
  const anon = createAnonClient()

  it('devuelve el post published completo con autor (incl. bio) y topics', async () => {
    const post = await getPostBySlug(anon, 'el-rio-recuerda')
    expect(post).not.toBeNull()
    if (!post) throw new Error('post inesperadamente null')

    expect(post.title).toBe('El río recuerda')
    expect(post.content).toContain('mapa de 1932')
    expect(post.author.username).toBe('mayalinde')
    expect(post.author.bio).toBeTruthy()
    // f52: el select del autor expone su id (estado del botón Follow de la bio).
    expect(typeof post.author.id).toBe('string')
    expect(post.author.id.length).toBeGreaterThan(0)
    expect(post.topics.map((topic) => topic.slug).sort()).toEqual([
      'essays',
      'nature',
    ])
  })

  it('devuelve null para un slug inexistente', async () => {
    const post = await getPostBySlug(anon, 'este-slug-no-existe')
    expect(post).toBeNull()
  })

  it('devuelve null para un draft del seed (no es público)', async () => {
    const post = await getPostBySlug(anon, 'borrador-poemas-del-puerto')
    expect(post).toBeNull()
  })
})
