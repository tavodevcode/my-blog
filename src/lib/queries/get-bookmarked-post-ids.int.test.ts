import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { toggleBookmarkRow } from '@/lib/actions/engagement-core'
import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { getBookmarkedPostIds } from './get-bookmarked-post-ids'

// Posts propios de este archivo (ningún otro int/e2e los muta): el batch de
// cards debe devolver SOLO lo marcado por el usuario de la sesión.

const BOOKMARKED_SLUG = 'preguntas-de-bolsillo'
const PLAIN_SLUG = 'doce-horas-en-un-tren-nocturno'

describe('getBookmarkedPostIds (integración, stack local)', () => {
  const anon = createAnonClient()
  let user: IntTestUser
  let bookmarkedId: string
  let plainId: string

  beforeAll(async () => {
    user = await createIntTestUser('int-bookmarked-ids')
    const { data, error } = await anon
      .from('posts')
      .select('id, slug')
      .in('slug', [BOOKMARKED_SLUG, PLAIN_SLUG])
    expect(error).toBeNull()
    bookmarkedId = data!.find((post) => post.slug === BOOKMARKED_SLUG)!.id
    plainId = data!.find((post) => post.slug === PLAIN_SLUG)!.id
    await toggleBookmarkRow(user.client, bookmarkedId, user.id)
  })

  afterAll(async () => {
    await deleteIntTestUser(user.id)
  })

  it('con lista vacía devuelve [] sin consultar la DB', async () => {
    expect(await getBookmarkedPostIds(anon, [])).toEqual([])
  })

  it('anónimo devuelve [] aunque haya bookmarks de otros (son privados)', async () => {
    expect(await getBookmarkedPostIds(anon, [bookmarkedId, plainId])).toEqual([])
  })

  it('devuelve solo los ids marcados por el usuario de la sesión (batch, no N+1)', async () => {
    const ids = await getBookmarkedPostIds(user.client, [bookmarkedId, plainId])
    expect(ids).toEqual([bookmarkedId])
  })
})
