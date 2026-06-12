import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { applyClap, toggleBookmarkRow } from '@/lib/actions/engagement-core'
import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { getPostEngagement } from './get-post-engagement'

// Usa 'la-libreria-de-los-martes' (8 claps de mayalinde en el seed) y un
// usuario desechable propio: los e2e no mutan este post, así que los asserts
// relativos no flaquean y la suite corre sin db:reset después de pnpm e2e.
// OJO: otros archivos int SÍ leen los claps de todos los posts (p. ej.
// get-featured-posts lee el ranking completo); por eso la suite int corre
// con fileParallelism: false (vitest.int.config.ts) — los +2 claps de aquí
// no pueden colarse en mitad de una doble lectura de otro archivo.

const POST_SLUG = 'la-libreria-de-los-martes'

describe('getPostEngagement (integración, stack local)', () => {
  const anon = createAnonClient()
  let user: IntTestUser
  let postId: string

  beforeAll(async () => {
    user = await createIntTestUser('int-post-engagement')
    const { data, error } = await anon
      .from('posts')
      .select('id')
      .eq('slug', POST_SLUG)
      .single()
    expect(error).toBeNull()
    postId = data!.id
  })

  afterAll(async () => {
    await deleteIntTestUser(user.id)
  })

  it('anónimo ve el total público de claps con userClaps 0 y bookmarked false', async () => {
    const engagement = await getPostEngagement(anon, postId)

    // El seed aporta 8 claps a este post; otros usuarios solo pueden sumar.
    expect(engagement.totalClaps).toBeGreaterThanOrEqual(8)
    expect(engagement.userClaps).toBe(0)
    expect(engagement.bookmarked).toBe(false)
  })

  it('el usuario logueado ve sus claps dentro del total y su bookmark', async () => {
    const baseline = await getPostEngagement(anon, postId)

    await applyClap(user.client, postId, user.id)
    await applyClap(user.client, postId, user.id)
    await toggleBookmarkRow(user.client, postId, user.id)

    const engagement = await getPostEngagement(user.client, postId)
    expect(engagement.userClaps).toBe(2)
    expect(engagement.totalClaps).toBe(baseline.totalClaps + 2)
    expect(engagement.bookmarked).toBe(true)

    // El bookmark es privado: anon sigue viendo bookmarked false.
    const anonView = await getPostEngagement(anon, postId)
    expect(anonView.bookmarked).toBe(false)
    expect(anonView.userClaps).toBe(0)
  })
})
