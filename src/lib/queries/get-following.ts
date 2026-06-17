import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Lecturas del sistema de follows (feature 48). La RLS de la f48 deja los
// follows con lectura pública (los followers de un autor son públicos, como
// los claps), así que estas queries valen tanto para el viewer logueado como
// para anon. Tipadas con database.types.ts (tabla follows).

// ¿El viewer sigue a este autor? Para el estado inicial del botón Follow del
// perfil (server → client island). viewerId null/vacío (anon) → false sin
// tocar la DB. Auto-relación (viewer === autor) → false (no hay botón propio).
export async function isFollowing (
  supabase: TypedSupabaseClient,
  viewerId: string | null,
  authorId: string
): Promise<boolean> {
  if (viewerId === null || viewerId === '' || viewerId === authorId) return false

  const { data, error } = await supabase
    .from('follows')
    .select('follower_id')
    .eq('follower_id', viewerId)
    .eq('following_id', authorId)
    .maybeSingle()

  if (error) throw new Error(`isFollowing: ${error.message}`)
  return data !== null
}

// Nº de followers de un autor (stat del header del perfil, frame n48PY).
// head: true → solo el count, sin traer filas.
export async function getFollowerCount (
  supabase: TypedSupabaseClient,
  authorId: string
): Promise<number> {
  const { count, error } = await supabase
    .from('follows')
    .select('follower_id', { count: 'exact', head: true })
    .eq('following_id', authorId)

  if (error) throw new Error(`getFollowerCount: ${error.message}`)
  return count ?? 0
}

// IDs de los autores que sigue el viewer. La consume el feed "Following" de la
// f49 (filtra posts por author_id IN estos ids). viewerId null/vacío (anon) →
// [] sin tocar la DB.
export async function getFollowingAuthorIds (
  supabase: TypedSupabaseClient,
  viewerId: string | null
): Promise<string[]> {
  if (viewerId === null || viewerId === '') return []

  const { data, error } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', viewerId)

  if (error) throw new Error(`getFollowingAuthorIds: ${error.message}`)
  return (data ?? []).map((row) => row.following_id)
}
