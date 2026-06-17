import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Núcleo de las mutaciones de follow (feature 48). Sin 'use server': la Server
// Action de follow.ts lo envuelve (auth + auto-follow + revalidate) y los tests
// de integración lo ejercitan directo con clientes reales del stack local (no
// se puede invocar una action de Next fuera de su runtime). La RLS de la f48 es
// la autorización (insert/delete solo del propio follower_id); el CHECK
// follows_no_self es la barrera dura contra el auto-follow.

// Sigue a un autor: inserta la fila (follower→following). Idempotente — si ya
// lo sigue, el insert chocaría con la PK, así que se ignora el duplicado y se
// devuelve el estado final (following). Devuelve siempre true (ya lo sigue).
export async function followAuthor (
  supabase: TypedSupabaseClient,
  followerId: string,
  followingId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: followerId, following_id: followingId })

  // 23505 = unique_violation: ya lo seguía (doble click / dos pestañas). El
  // resultado es el mismo (following), no es un error de cara al usuario.
  if (error !== null && error.code !== '23505') {
    throw new Error(`followAuthor: ${error.message}`)
  }
  return true
}

// Deja de seguir a un autor: borra la fila. Idempotente — si no lo seguía, el
// delete no afecta filas y se devuelve el estado final (no following).
export async function unfollowAuthor (
  supabase: TypedSupabaseClient,
  followerId: string,
  followingId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId)

  if (error !== null) throw new Error(`unfollowAuthor: ${error.message}`)
  return false
}
