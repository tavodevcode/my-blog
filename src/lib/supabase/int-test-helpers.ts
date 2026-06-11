import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'
import type { Database } from './database.types'

// Helper SOLO para tests de integración (*.int.test.ts): crea clientes reales
// contra el stack local de Supabase, sin mocks. El código de la app usa los
// clientes @supabase/ssr de la feature data_access_layer, nunca este archivo.
//
// Los fallbacks (aquí y en ./config) son los valores deterministas del stack
// local documentados en .env.example; el entorno puede sobreescribirlos.

export { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL }

export const SUPABASE_SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY ?? 'REDACTED_LOCAL_SUPABASE_SECRET'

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
