import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Núcleo del borrado de drafts (feature 18). Sin 'use server': la Server
// Action deleteDraft (posts.ts) lo envuelve (auth + revalidate) y los tests
// de integración lo ejercitan directo con clientes reales del stack local
// (mismo patrón que engagement-core, f11).
//
// Doble cinturón: el filtro status='draft' garantiza que JAMÁS se borra un
// post published (eso sería despublicar sin querer), y la RLS
// posts_delete_own garantiza que jamás se borra un post ajeno. En ambos
// casos el delete afecta 0 filas y devolvemos false (error honesto arriba).
export async function deleteDraftRow (
  supabase: TypedSupabaseClient,
  postId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)
    .eq('status', 'draft')
    .select('id')
    .maybeSingle()

  if (error) throw new Error(`deleteDraftRow: ${error.message}`)
  return data !== null
}
