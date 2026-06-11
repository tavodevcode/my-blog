import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Profile del usuario de la sesión actual (para el chrome: TopNav).
// Sin sesión devuelve null; el layout pasa entonces user=null al nav.
export async function getSessionProfile (supabase: TypedSupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, name, avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  if (error) throw new Error(`getSessionProfile: ${error.message}`)
  return data
}

export type SessionProfile = NonNullable<Awaited<ReturnType<typeof getSessionProfile>>>
