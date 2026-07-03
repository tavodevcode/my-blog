import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'
import type { Database } from './database.types'

// Helper SOLO para tests de integración (*.int.test.ts): crea clientes reales
// contra el stack local de Supabase, sin mocks. El código de la app usa los
// clientes @supabase/ssr de la feature data_access_layer, nunca este archivo.
//
// El secret NUNCA vive en el código: se lee solo del entorno (.env, que está
// gitignoreado). El runner de integración lo carga desde .env; en runtime la
// app usa @supabase/ssr y no toca este archivo.

export { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL }

function requireEnv (name: string): string {
  const value = process.env[name]
  if (value === undefined || value === '') {
    throw new Error(
      `Falta la variable de entorno ${name}. Defínela en .env — ` +
      'corre `pnpm exec supabase start` para obtener las claves del stack local.'
    )
  }
  return value
}

export const SUPABASE_SECRET_KEY = requireEnv('SUPABASE_SECRET_KEY')

// Password compartida de los usuarios del seed (ver supabase/seed.sql).
export const SEED_USER_PASSWORD =
  process.env.SEED_USER_PASSWORD ?? 'gusblog-dev-2026'

export const SEED_USER_EMAILS = [
  'maya.linde@gusblog.dev',
  'elias.vera@gusblog.dev',
  'juno.kade@gusblog.dev',
  'iris.okafor@gusblog.dev',
  'tomas.rey@gusblog.dev',
  'sara.lowe@gusblog.dev',
] as const

export type TestClient = SupabaseClient<Database>

export function createAnonClient (): TestClient {
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// Cliente service_role: salta RLS. Solo para setup/cleanup de tests.
export function createAdminClient (): TestClient {
  return createClient<Database>(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function signInAs (
  email: string,
  password: string = SEED_USER_PASSWORD
): Promise<TestClient> {
  const client = createAnonClient()
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) {
    throw new Error(`No se pudo iniciar sesión como ${email}: ${error.message}`)
  }
  return client
}

export interface IntTestUser {
  id: string
  email: string
  client: TestClient
}

// Usuario desechable para tests que MUTAN datos (claps, bookmarks…): email
// único por run para no chocar con topes/unique de runs anteriores ni con
// los conteos del seed. El trigger handle_new_user le crea el profile.
// Borrar SIEMPRE con deleteIntTestUser en afterAll (cascade limpia sus filas).
export async function createIntTestUser (prefix: string): Promise<IntTestUser> {
  const admin = createAdminClient()
  const runTag = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`
  const email = `${prefix}-${runTag}@test.local`
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: SEED_USER_PASSWORD,
    email_confirm: true,
    // username corto y explícito: el derivado del email puede superar el
    // CHECK de 39 chars del profile y abortar el signup en el trigger.
    user_metadata: { name: 'Int Tester', username: `int-${runTag}` },
  })
  if (error !== null || data.user === null) {
    throw new Error(`No se pudo crear el usuario de test ${email}: ${error?.message ?? 'sin user'}`)
  }
  const client = await signInAs(email)
  return { id: data.user.id, email, client }
}

export async function deleteIntTestUser (userId: string): Promise<void> {
  const admin = createAdminClient()
  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error !== null) {
    throw new Error(`No se pudo borrar el usuario de test ${userId}: ${error.message}`)
  }
}
