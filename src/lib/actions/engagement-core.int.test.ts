import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  signInAs,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { applyClap, MAX_CLAPS_PER_USER, toggleBookmarkRow } from './engagement-core'

// Integración de las mutaciones de engagement (feature 11) contra el stack
// local, sin mocks. Usuario desechable por run (se borra en afterAll con
// cascade): la suite es re-ejecutable sin db:reset y no toca los conteos
// del seed ni de otros archivos int (cada archivo muta un post distinto;
// vitest corre los archivos en paralelo).

const POST_SLUG = 'el-rio-recuerda'

describe('engagement-core (integración, stack local)', () => {
  const anon = createAnonClient()
  let user: IntTestUser
  let postId: string

  beforeAll(async () => {
    user = await createIntTestUser('int-engagement')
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

  it('el primer clap crea la fila con count 1 y suma 1 al total público del post', async () => {
    const { data: before } = await anon.from('claps').select('count').eq('post_id', postId)
    const baseline = (before ?? []).reduce((sum, row) => sum + row.count, 0)

    const totals = await applyClap(user.client, postId, user.id)

    expect(totals.userClaps).toBe(1)
    expect(totals.totalClaps).toBe(baseline + 1)
  })

  it('claps repetidos incrementan, y en el tope de 50 son no-op (sin violar el CHECK)', async () => {
    const second = await applyClap(user.client, postId, user.id)
    expect(second.userClaps).toBe(2)

    // Salta al borde del tope para no iterar 47 veces.
    const { error: updateError } = await user.client
      .from('claps')
      .update({ count: MAX_CLAPS_PER_USER - 1 })
      .eq('post_id', postId)
      .eq('user_id', user.id)
    expect(updateError).toBeNull()

    const atCap = await applyClap(user.client, postId, user.id)
    expect(atCap.userClaps).toBe(MAX_CLAPS_PER_USER)

    // En el tope: clampa silenciosamente en vez de explotar con el 23514.
    const beyondCap = await applyClap(user.client, postId, user.id)
    expect(beyondCap.userClaps).toBe(MAX_CLAPS_PER_USER)
  })

  it('toggleBookmarkRow guarda, persiste entre sesiones y quita al repetir', async () => {
    expect(await toggleBookmarkRow(user.client, postId, user.id)).toBe(true)

    // Sesión nueva del mismo usuario: el bookmark sigue ahí (tabla, no estado).
    const secondSession = await signInAs(user.email)
    const { data: persisted, error } = await secondSession
      .from('bookmarks')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
    expect(error).toBeNull()
    expect(persisted).toHaveLength(1)

    expect(await toggleBookmarkRow(secondSession, postId, user.id)).toBe(false)
    const { data: removed } = await secondSession
      .from('bookmarks')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
    expect(removed).toHaveLength(0)
  })

  it('RLS: anon no puede escribir claps ni bookmarks', async () => {
    const { error: clapError } = await anon
      .from('claps')
      .insert({ post_id: postId, user_id: user.id, count: 1 })
    expect(clapError).not.toBeNull()

    const { error: bookmarkError } = await anon
      .from('bookmarks')
      .insert({ post_id: postId, user_id: user.id })
    expect(bookmarkError).not.toBeNull()
  })

  it('RLS: un usuario no puede crear ni tocar filas de engagement ajenas', async () => {
    const { data: other } = await anon
      .from('profiles')
      .select('id')
      .eq('username', 'mayalinde')
      .single()
    const otherId = other!.id

    // Insert suplantando a otro usuario: lo bloquea el with check.
    const { error: clapInsertError } = await user.client
      .from('claps')
      .insert({ post_id: postId, user_id: otherId, count: 1 })
    expect(clapInsertError).not.toBeNull()

    const { error: bookmarkInsertError } = await user.client
      .from('bookmarks')
      .insert({ post_id: postId, user_id: otherId })
    expect(bookmarkInsertError).not.toBeNull()

    // Update/delete de un clap ajeno (del seed): el using filtra → 0 filas.
    const { data: seedClap } = await anon
      .from('claps')
      .select('id')
      .eq('post_id', postId)
      .neq('user_id', user.id)
      .limit(1)
      .single()

    const { data: updated, error: updateError } = await user.client
      .from('claps')
      .update({ count: 1 })
      .eq('id', seedClap!.id)
      .select()
    expect(updateError).toBeNull()
    expect(updated).toHaveLength(0)

    const { data: deleted, error: deleteError } = await user.client
      .from('claps')
      .delete()
      .eq('id', seedClap!.id)
      .select()
    expect(deleteError).toBeNull()
    expect(deleted).toHaveLength(0)
  })
})
