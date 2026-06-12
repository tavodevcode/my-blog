import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { ProfileFieldValues } from '@/lib/profile-fields'
import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { updateProfileRow } from './settings-core'

// Integración del update de perfil (feature 19) contra el stack local, sin
// mocks. Usuario desechable por run (se borra en afterAll): la suite es
// re-ejecutable sin db:reset y no toca los perfiles del seed.

const SEED_USERNAME = 'mayalinde'

function makeFields (overrides: Partial<ProfileFieldValues> = {}): ProfileFieldValues {
  return {
    name: 'Int Tester Renamed',
    username: `int-renamed-${Date.now().toString(36)}`,
    bio: 'Bio escrita desde el int test.',
    avatar: '/images/generated-1781129325239.png',
    ...overrides,
  }
}

describe('updateProfileRow (integración, stack local)', () => {
  const anon = createAnonClient()
  let user: IntTestUser

  beforeAll(async () => {
    user = await createIntTestUser('int-settings')
  })

  afterAll(async () => {
    await deleteIntTestUser(user.id)
  })

  it('persiste name, username, bio y avatar del propio perfil (visible públicamente)', async () => {
    const fields = makeFields()
    const result = await updateProfileRow(user.client, user.id, fields)
    expect(result).toEqual({ ok: true })

    // Lectura como anónimo: el cambio es público (profiles_select_all).
    const { data, error } = await anon
      .from('profiles')
      .select('name, username, bio, avatar_url')
      .eq('id', user.id)
      .single()
    expect(error).toBeNull()
    expect(data).toEqual({
      name: fields.name,
      username: fields.username,
      bio: fields.bio,
      avatar_url: fields.avatar,
    })
  })

  it('username duplicado (del seed) devuelve duplicate_username, no un error crudo', async () => {
    const result = await updateProfileRow(user.client, user.id, makeFields({ username: SEED_USERNAME }))
    expect(result).toEqual({ ok: false, reason: 'duplicate_username' })

    // El perfil del seed sigue intacto.
    const { data } = await anon
      .from('profiles')
      .select('username')
      .eq('username', SEED_USERNAME)
      .single()
    expect(data?.username).toBe(SEED_USERNAME)
  })

  it('RLS: jamás puede tocar el perfil de otro usuario (0 filas → not_found)', async () => {
    const { data: other } = await anon
      .from('profiles')
      .select('id, name')
      .eq('username', SEED_USERNAME)
      .single()

    const result = await updateProfileRow(user.client, other!.id, makeFields({ username: `int-hijack-${Date.now().toString(36)}` }))
    expect(result).toEqual({ ok: false, reason: 'not_found' })

    const { data: after } = await anon
      .from('profiles')
      .select('name, username')
      .eq('id', other!.id)
      .single()
    expect(after?.name).toBe(other!.name)
    expect(after?.username).toBe(SEED_USERNAME)
  })

  it('RLS: anónimo no puede actualizar ningún perfil', async () => {
    const result = await updateProfileRow(anon, user.id, makeFields({ username: `int-anon-${Date.now().toString(36)}` }))
    expect(result).toEqual({ ok: false, reason: 'not_found' })
  })
})
