import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { setPostArchived } from './posts-core'

// Núcleo de archivar/desarchivar (f46): archiva/desarchiva SOLO posts propios
// (RLS posts_update_own). Reversible (a diferencia de deleteDraftRow): set/clear
// de archived_at. Un post ajeno no se puede tocar: el update afecta 0 filas y
// devuelve false (error honesto arriba). Todo contra el stack local real.

describe('setPostArchived (integración, stack local)', () => {
  let owner: IntTestUser
  let intruder: IntTestUser
  let postId: string

  beforeAll(async () => {
    owner = await createIntTestUser('int-arch-act-owner')
    intruder = await createIntTestUser('int-arch-act-intruder')

    const { data, error } = await owner.client
      .from('posts')
      .insert({
        author_id: owner.id,
        title: 'Story to archive',
        slug: `int-arch-act-${owner.id.slice(0, 8)}`,
        content: 'palabra '.repeat(50),
        status: 'published',
        published_at: '2026-06-01T09:00:00Z',
      })
      .select('id')
      .single()
    expect(error).toBeNull()
    postId = data!.id
  })

  afterAll(async () => {
    await deleteIntTestUser(intruder.id)
    await deleteIntTestUser(owner.id)
  })

  it('archiva un post propio: devuelve true y archived_at queda seteado', async () => {
    expect(await setPostArchived(owner.client, postId, true)).toBe(true)

    const { data } = await owner.client
      .from('posts')
      .select('archived_at')
      .eq('id', postId)
      .single()
    expect(data!.archived_at).not.toBeNull()
  })

  it('desarchiva un post propio: devuelve true y archived_at vuelve a null (reversible)', async () => {
    expect(await setPostArchived(owner.client, postId, false)).toBe(true)

    const { data } = await owner.client
      .from('posts')
      .select('archived_at')
      .eq('id', postId)
      .single()
    expect(data!.archived_at).toBeNull()
  })

  it('JAMÁS archiva un post ajeno (RLS): false y archived_at del dueño intacto', async () => {
    expect(await setPostArchived(intruder.client, postId, true)).toBe(false)

    const { data } = await owner.client
      .from('posts')
      .select('archived_at')
      .eq('id', postId)
      .single()
    expect(data!.archived_at).toBeNull()
  })
})
