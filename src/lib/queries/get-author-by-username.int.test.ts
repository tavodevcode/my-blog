import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getAuthorByUsername } from './get-author-by-username'

describe('getAuthorByUsername', () => {
  const anon = createAnonClient()

  it('devuelve el perfil público de un autor del seed', async () => {
    const author = await getAuthorByUsername(anon, 'mayalinde')
    expect(author).not.toBeNull()
    if (!author) throw new Error('author inesperadamente null')

    expect(author.name).toBe('Maya Linde')
    expect(author.bio).toBeTruthy()
    expect(author.avatar_url).toMatch(/^\/images\//)
  })

  it('devuelve null para un username inexistente', async () => {
    const author = await getAuthorByUsername(anon, 'no-existe-tal-autor')
    expect(author).toBeNull()
  })
})
