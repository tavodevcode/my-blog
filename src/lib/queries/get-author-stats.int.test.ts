import { describe, expect, it } from 'vitest'

import { createAnonClient } from '@/lib/supabase/int-test-helpers'

import { getAuthorByUsername } from './get-author-by-username'
import { getAuthorPosts } from './get-author-posts'
import { getAuthorStats } from './get-author-stats'

// junokade NO se toca en los E2E (write publica como mayalinde y los claps
// e2e van a 'el-rio-recuerda', de mayalinde): sus counts del seed son
// exactos sin db:reset. Para mayalinde los asserts son relativos (≥).

describe('getAuthorStats', () => {
  const anon = createAnonClient()

  it('junokade: 4 stories published (el draft no cuenta) y 20 claps recibidos', async () => {
    const juno = await getAuthorByUsername(anon, 'junokade')
    if (!juno) throw new Error('junokade no está en el seed')

    const stats = await getAuthorStats(anon, juno.id)
    // 4 posts published + 1 draft en el seed; claps: 20 sobre 'esquinas'.
    expect(stats).toEqual({ stories: 4, claps: 20 })
  })

  it('mayalinde: stories coincide con getAuthorPosts y claps ≥ los 17 del seed', async () => {
    const maya = await getAuthorByUsername(anon, 'mayalinde')
    if (!maya) throw new Error('mayalinde no está en el seed')

    const [stats, posts] = await Promise.all([
      getAuthorStats(anon, maya.id),
      getAuthorPosts(anon, maya.id),
    ])
    // Los E2E publican posts suyos y añaden claps a 'el-rio-recuerda':
    // consistencia interna + cota inferior del seed (12 + 5).
    expect(stats.stories).toBe(posts.length)
    expect(stats.stories).toBeGreaterThanOrEqual(4)
    expect(stats.claps).toBeGreaterThanOrEqual(17)
  })

  it('devuelve 0/0 para un id válido sin posts ni claps', async () => {
    const stats = await getAuthorStats(
      anon,
      '00000000-0000-4000-a000-000000000000'
    )
    expect(stats).toEqual({ stories: 0, claps: 0 })
  })
})
