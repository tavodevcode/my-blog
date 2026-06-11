import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Núcleo de las mutaciones de engagement (feature 11). Sin 'use server':
// las Server Actions de engagement.ts lo envuelven (auth + revalidate) y
// los tests de integración lo ejercitan directo con clientes reales del
// stack local (no se puede invocar una action de Next fuera de su runtime).
// La RLS de la f4 es la única autorización: estas funciones solo reciben el
// userId de la sesión para apuntar a las filas propias.

// Tope de claps por (post, usuario), el del CHECK de la tabla
// (count between 1 and 50). Se clampa aquí para no provocar el error 23514.
export const MAX_CLAPS_PER_USER = 50

export interface ClapTotals {
  totalClaps: number
  userClaps: number
}

// Totales reales desde la DB tras una mutación: suma pública de counts del
// post + el count propio (los claps tienen lectura pública por RLS).
export async function readClapTotals (
  supabase: TypedSupabaseClient,
  postId: string,
  userId: string
): Promise<ClapTotals> {
  const { data, error } = await supabase
    .from('claps')
    .select('user_id, count')
    .eq('post_id', postId)

  if (error) throw new Error(`readClapTotals: ${error.message}`)
  const rows = data ?? []
  return {
    totalClaps: rows.reduce((sum, row) => sum + row.count, 0),
    userClaps: rows.find((row) => row.user_id === userId)?.count ?? 0,
  }
}

// +1 clap estilo Medium sobre la fila única (post, usuario): inserta con
// count=1 la primera vez, después incrementa hasta MAX_CLAPS_PER_USER.
// En el tope es un no-op silencioso (devuelve los totales actuales).
export async function applyClap (
  supabase: TypedSupabaseClient,
  postId: string,
  userId: string
): Promise<ClapTotals> {
  const { data: own, error: ownError } = await supabase
    .from('claps')
    .select('id, count')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle()

  if (ownError) throw new Error(`applyClap: ${ownError.message}`)

  if (own === null) {
    const { error } = await supabase
      .from('claps')
      .insert({ post_id: postId, user_id: userId, count: 1 })
    if (error) throw new Error(`applyClap: ${error.message}`)
  } else if (own.count < MAX_CLAPS_PER_USER) {
    const { error } = await supabase
      .from('claps')
      .update({ count: Math.min(own.count + 1, MAX_CLAPS_PER_USER) })
      .eq('id', own.id)
    if (error) throw new Error(`applyClap: ${error.message}`)
  }

  return await readClapTotals(supabase, postId, userId)
}

// Toggle del bookmark propio (PK compuesta post_id+user_id). Devuelve el
// estado resultante: true = guardado, false = quitado.
export async function toggleBookmarkRow (
  supabase: TypedSupabaseClient,
  postId: string,
  userId: string
): Promise<boolean> {
  const { data: existing, error: readError } = await supabase
    .from('bookmarks')
    .select('post_id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle()

  if (readError) throw new Error(`toggleBookmarkRow: ${readError.message}`)

  if (existing !== null) {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId)
    if (error) throw new Error(`toggleBookmarkRow: ${error.message}`)
    return false
  }

  const { error } = await supabase
    .from('bookmarks')
    .insert({ post_id: postId, user_id: userId })
  if (error) throw new Error(`toggleBookmarkRow: ${error.message}`)
  return true
}
