import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Perfil público de un autor. Username inexistente devuelve null
// (la página responde notFound()).
export async function getAuthorByUsername (
  supabase: TypedSupabaseClient,
  username: string
) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, name, bio, avatar_url, created_at')
    .eq('username', username)
    .maybeSingle()

  if (error) throw new Error(`getAuthorByUsername: ${error.message}`)
  return data
}

export type Author = NonNullable<Awaited<ReturnType<typeof getAuthorByUsername>>>
