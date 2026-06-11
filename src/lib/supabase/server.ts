import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'
import type { Database } from './database.types'

// Tipo del cliente que reciben las queries de src/lib/queries/ (lo cumplen
// tanto el cliente de servidor como el de navegador y los de test).
export type TypedSupabaseClient = SupabaseClient<Database>

// Cliente Supabase para Server Components, Server Actions y Route Handlers
// (patrón oficial @supabase/ssr). Crear SIEMPRE uno nuevo por request;
// nunca compartir una instancia entre requests.
export async function createClient (): Promise<TypedSupabaseClient> {
  const cookieStore = await cookies()

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll () {
        return cookieStore.getAll()
      },
      setAll (cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // setAll llamado desde un Server Component (no puede escribir
          // cookies). Ignorable: src/middleware.ts refresca la sesión.
        }
      },
    },
  })
}
