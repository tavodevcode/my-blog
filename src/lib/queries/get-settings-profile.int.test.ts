import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { getSettingsProfile } from './get-settings-profile'

// Integración de la query de /settings contra el stack local. Usuario
// desechable por run (patrón f11/f18): re-ejecutable sin db:reset.

describe('getSettingsProfile (integración, stack local)', () => {
  let user: IntTestUser

  beforeAll(async () => {
    user = await createIntTestUser('int-settings-profile')
  })

  afterAll(async () => {
    await deleteIntTestUser(user.id)
  })

  it('sin sesión devuelve null', async () => {
    expect(await getSettingsProfile(createAnonClient())).toBeNull()
  })

  it('con sesión devuelve el perfil editable completo + el email de auth', async () => {
    const profile = await getSettingsProfile(user.client)

    expect(profile).not.toBeNull()
    expect(profile?.id).toBe(user.id)
    expect(profile?.name).toBe('Int Tester')
    expect(profile?.email).toBe(user.email)
    // bio y avatar_url existen aunque el trigger los deje null.
    expect(profile?.bio).toBeNull()
    expect(profile?.avatar_url).toBeNull()
  })
})
