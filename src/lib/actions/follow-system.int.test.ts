import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { getFollowerCount, getFollowingAuthorIds, isFollowing } from '@/lib/queries/get-following'
import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  signInAs,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { followAuthor, unfollowAuthor } from './follow-core'

// Integración del sistema de follows (feature 48) contra el stack local, sin
// mocks. Dos usuarios desechables por run (follower + author) que se borran en
// afterAll con cascade: la suite es re-ejecutable sin db:reset y no toca los
// conteos del seed. La RLS de la f48 y el CHECK follows_no_self son la única
// autorización; las funciones follow-core solo reciben los ids de la sesión.

describe('follow-system (integración, stack local)', () => {
  const anon = createAnonClient()
  let follower: IntTestUser
  let author: IntTestUser

  beforeAll(async () => {
    follower = await createIntTestUser('int-follow-follower')
    author = await createIntTestUser('int-follow-author')
  })

  afterAll(async () => {
    await deleteIntTestUser(follower.id)
    await deleteIntTestUser(author.id)
  })

  it('followAuthor crea la fila y persiste entre sesiones; isFollowing lo refleja', async () => {
    expect(await isFollowing(follower.client, follower.id, author.id)).toBe(false)

    expect(await followAuthor(follower.client, follower.id, author.id)).toBe(true)
    expect(await isFollowing(follower.client, follower.id, author.id)).toBe(true)

    // Sesión nueva del mismo follower: el follow sigue ahí (tabla, no estado).
    const secondSession = await signInAs(follower.email)
    const { data: persisted, error } = await secondSession
      .from('follows')
      .select('follower_id')
      .eq('follower_id', follower.id)
      .eq('following_id', author.id)
    expect(error).toBeNull()
    expect(persisted).toHaveLength(1)
  })

  it('followAuthor es idempotente: seguir dos veces no rompe (PK / unique violation tragada)', async () => {
    // La primera ya lo dejó siguiendo (test anterior); repetir es no-op honesto.
    expect(await followAuthor(follower.client, follower.id, author.id)).toBe(true)
    expect(await getFollowerCount(anon, author.id)).toBe(1)
  })

  it('getFollowerCount cuenta los followers del autor; getFollowingAuthorIds lista a quién sigo', async () => {
    expect(await getFollowerCount(anon, author.id)).toBe(1)

    const followingIds = await getFollowingAuthorIds(follower.client, follower.id)
    expect(followingIds).toContain(author.id)

    // El autor (a quien siguen) no sigue a nadie todavía.
    expect(await getFollowingAuthorIds(author.client, author.id)).toHaveLength(0)
  })

  it('unfollowAuthor borra la fila y baja el conteo; es idempotente al repetir', async () => {
    expect(await unfollowAuthor(follower.client, follower.id, author.id)).toBe(false)
    expect(await isFollowing(follower.client, follower.id, author.id)).toBe(false)
    expect(await getFollowerCount(anon, author.id)).toBe(0)

    // Dejar de seguir cuando ya no sigues: no afecta filas, devuelve false.
    expect(await unfollowAuthor(follower.client, follower.id, author.id)).toBe(false)
  })

  it('CHECK follows_no_self: nadie puede seguirse a sí mismo (ni siquiera por insert directo)', async () => {
    const { error } = await follower.client
      .from('follows')
      .insert({ follower_id: follower.id, following_id: follower.id })
    expect(error).not.toBeNull()
    // 23514 = check_violation (follows_no_self).
    expect(error?.code).toBe('23514')
  })

  it('RLS: anon (sin sesión) no puede crear follows', async () => {
    const { error } = await anon
      .from('follows')
      .insert({ follower_id: follower.id, following_id: author.id })
    expect(error).not.toBeNull()
  })

  it('RLS: un usuario no puede crear un follow suplantando a otro follower_id', async () => {
    // follower intenta insertar una fila con follower_id = author.id (otro): el
    // with check (auth.uid() = follower_id) lo bloquea.
    const { error } = await follower.client
      .from('follows')
      .insert({ follower_id: author.id, following_id: follower.id })
    expect(error).not.toBeNull()
  })

  it('RLS: un usuario no puede borrar follows ajenos (using filtra → 0 filas)', async () => {
    // author sigue a follower (fila propia de author).
    expect(await followAuthor(author.client, author.id, follower.id)).toBe(true)

    // follower intenta borrar esa fila ajena: el using (auth.uid()=follower_id)
    // no encaja → delete afecta 0 filas (sin error, pero no borra).
    const { data: deleted, error } = await follower.client
      .from('follows')
      .delete()
      .eq('follower_id', author.id)
      .eq('following_id', follower.id)
      .select()
    expect(error).toBeNull()
    expect(deleted).toHaveLength(0)

    // La fila ajena sigue viva (lectura pública).
    expect(await getFollowerCount(anon, follower.id)).toBe(1)
  })
})
