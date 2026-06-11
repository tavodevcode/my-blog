import { describe, expect, it } from 'vitest'

import { createAnonClient, signInAs } from '@/lib/supabase/int-test-helpers'
import { getSessionProfile } from './get-session-profile'

describe('getSessionProfile (integración, seed local)', () => {
  it('sin sesión devuelve null', async () => {
    const supabase = createAnonClient()
    expect(await getSessionProfile(supabase)).toBeNull()
  })

  it('con sesión devuelve el profile del usuario logueado', async () => {
    const supabase = await signInAs('sara.lowe@gusblog.dev')
    const profile = await getSessionProfile(supabase)

    expect(profile).not.toBeNull()
    expect(profile?.username).toBe('saralowe')
    expect(profile?.name).toBe('Sara Lowe')
    expect(profile?.avatar_url).toBe('/images/generated-1781140666323.png')
  })
})
