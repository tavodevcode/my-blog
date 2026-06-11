import { afterAll, describe, expect, it } from 'vitest'

import {
  SEED_USER_EMAILS,
  SEED_USER_PASSWORD,
  createAdminClient,
  createAnonClient,
} from './int-test-helpers'

// Verifica el auth real del stack local:
//   * los 6 usuarios del seed inician sesión con la password documentada
//   * el trigger handle_new_user crea el profile al registrarse

describe('auth: usuarios del seed', () => {
  it('los 6 autores del seed inician sesión con SEED_USER_PASSWORD', async () => {
    for (const email of SEED_USER_EMAILS) {
      const client = createAnonClient()
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password: SEED_USER_PASSWORD,
      })
      expect(error, `sign-in de ${email}`).toBeNull()
      expect(data.session).not.toBeNull()
      expect(data.user?.email).toBe(email)
    }
  })

  it('al iniciar sesión, el usuario tiene un profile creado por el trigger', async () => {
    const client = createAnonClient()
    const { data: signIn, error } = await client.auth.signInWithPassword({
      email: 'maya.linde@gusblog.dev',
      password: SEED_USER_PASSWORD,
    })
    expect(error).toBeNull()
    const userId = signIn.user?.id
    if (!userId) throw new Error('Sign-in sin user id')

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('username, name, avatar_url, bio')
      .eq('id', userId)
      .single()
    expect(profileError).toBeNull()
    expect(profile?.username).toBe('mayalinde')
    expect(profile?.name).toBe('Maya Linde')
    expect(profile?.avatar_url).toMatch(/^\/images\//)
    expect(profile?.bio).toBeTruthy()
  })
})

describe('auth: trigger handle_new_user en signups nuevos', () => {
  const admin = createAdminClient()
  let createdUserId: string | undefined

  afterAll(async () => {
    // limpieza: el profile cae en cascada con el usuario
    if (createdUserId) {
      await admin.auth.admin.deleteUser(createdUserId)
    }
  })

  it('un signup nuevo crea automáticamente su profile con los metadatos', async () => {
    const stamp = Date.now()
    const email = `test-signup-${stamp}@gusblog.dev`
    const username = `testsignup${stamp}`

    const client = createAnonClient()
    const { data, error } = await client.auth.signUp({
      email,
      password: SEED_USER_PASSWORD,
      options: { data: { username, name: 'Usuario De Prueba' } },
    })
    expect(error).toBeNull()
    createdUserId = data.user?.id
    if (!createdUserId) throw new Error('signUp no devolvió user id')
    // sin confirmación de email en local, el signup abre sesión directamente
    expect(data.session).not.toBeNull()

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('username, name')
      .eq('id', createdUserId)
      .single()
    expect(profileError).toBeNull()
    expect(profile?.username).toBe(username)
    expect(profile?.name).toBe('Usuario De Prueba')
  })
})
