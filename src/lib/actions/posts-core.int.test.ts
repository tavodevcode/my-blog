import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { deleteDraftRow } from './posts-core'

// Guard de deleteDraft (f18): borra SOLO drafts propios. Ni published
// propios (filtro status) ni drafts ajenos (RLS posts_delete_own).

describe('deleteDraftRow (integración, stack local)', () => {
  let owner: IntTestUser
  let intruder: IntTestUser
  let publishedId: string

  beforeAll(async () => {
    owner = await createIntTestUser('int-del-owner')
    intruder = await createIntTestUser('int-del-intruder')

    const { data, error } = await owner.client
      .from('posts')
      .insert({
        author_id: owner.id,
        title: 'Published intocable',
        slug: `int-del-published-${owner.id.slice(0, 8)}`,
        content: 'palabra '.repeat(50),
        status: 'published',
        published_at: '2026-06-01T09:00:00Z',
      })
      .select('id')
      .single()
    expect(error).toBeNull()
    publishedId = data!.id
  })

  afterAll(async () => {
    await deleteIntTestUser(intruder.id)
    await deleteIntTestUser(owner.id)
  })

  async function createDraft (): Promise<string> {
    const { data, error } = await owner.client
      .from('posts')
      .insert({
        author_id: owner.id,
        title: 'Borrador efímero',
        slug: `int-del-draft-${owner.id.slice(0, 8)}-${Date.now().toString(36)}`,
        content: 'palabra '.repeat(20),
        status: 'draft',
      })
      .select('id')
      .single()
    expect(error).toBeNull()
    return data!.id
  }

  it('borra un draft propio y devuelve true', async () => {
    const draftId = await createDraft()
    expect(await deleteDraftRow(owner.client, draftId)).toBe(true)

    const { data } = await owner.client.from('posts').select('id').eq('id', draftId)
    expect(data).toEqual([])
  })

  it('JAMÁS borra un post published, ni siendo el dueño (false y la fila sigue)', async () => {
    expect(await deleteDraftRow(owner.client, publishedId)).toBe(false)

    const { data } = await owner.client.from('posts').select('status').eq('id', publishedId)
    expect(data).toEqual([{ status: 'published' }])
  })

  it('JAMÁS borra un draft ajeno (RLS): false y el dueño sigue viéndolo', async () => {
    const draftId = await createDraft()
    expect(await deleteDraftRow(intruder.client, draftId)).toBe(false)

    const { data } = await owner.client.from('posts').select('id').eq('id', draftId)
    expect(data).toEqual([{ id: draftId }])
  })
})
