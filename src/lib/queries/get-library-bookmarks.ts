import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

// Your Library (f17): los bookmarks del usuario de la sesión con el resumen
// del post (mismo shape de card que los listados), del guardado más reciente
// al más antiguo. El !inner permite filtrar por el estado del post: un
// bookmark sobre un post despublicado no aparece en la biblioteca. archived_at
// is null (f46): un bookmark sobre un post archivado tampoco aparece (sale de
// la circulación pública, igual que un despublicado). La RLS de bookmarks ya es
// "solo lo propio"; el eq(user_id) lo hace explícito.
export async function getLibraryBookmarks (supabase: TypedSupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) return []

  const { data, error } = await supabase
    .from('bookmarks')
    .select(`saved_at:created_at, post:posts!inner (${POST_SUMMARY_SELECT})`)
    .eq('user_id', user.id)
    .eq('post.status', 'published')
    .is('post.archived_at', null)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`getLibraryBookmarks: ${error.message}`)
  return data
}

export type LibraryBookmark = Awaited<ReturnType<typeof getLibraryBookmarks>>[number]
