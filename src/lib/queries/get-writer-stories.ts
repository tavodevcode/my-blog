import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Stories del usuario de la sesión para el Writer Dashboard (f18): TODOS sus
// posts (published + drafts, visibles por RLS posts_select_published_or_own)
// con los datos reales que piden las stat cards y las metas de fila del
// frame Vspox. Dos requests batch, sin N+1:
//   1. posts del autor con sus claps embebidos (claps_select_all);
//   2. RPC get_my_bookmark_counts — la RLS de bookmarks es "solo lo propio"
//      (privacidad del lector), así que los bookmarks RECIBIDOS solo se
//      pueden contar con la función security definer de la migración
//      20260612090000 (counts agregados del propio autor, nunca user_id).
// Las stats agregadas se derivan de esta lista con computeWriterStats
// (src/lib/writer-stats.ts), sin queries extra.

export interface WriterStory {
  id: string
  title: string
  slug: string
  status: 'draft' | 'published'
  published_at: string | null
  updated_at: string
  content: string
  /** Archivado (f46): NULL = activo; timestamp = archivado (reversible). */
  archived_at: string | null
  /** Claps recibidos (suma real de claps.count sobre el post). */
  claps: number
  /** Bookmarks recibidos (count real vía RPC). */
  bookmarks: number
}

export async function getWriterStories (
  supabase: TypedSupabaseClient
): Promise<WriterStory[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) return []

  const [postsResult, bookmarksResult] = await Promise.all([
    supabase
      .from('posts')
      .select('id, title, slug, status, published_at, updated_at, content, archived_at, claps (count)')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false }),
    supabase.rpc('get_my_bookmark_counts'),
  ])

  if (postsResult.error) throw new Error(`getWriterStories: ${postsResult.error.message}`)
  if (bookmarksResult.error) throw new Error(`getWriterStories: ${bookmarksResult.error.message}`)

  const bookmarkCounts = new Map(
    bookmarksResult.data.map((row) => [row.post_id, row.bookmark_count])
  )

  return postsResult.data.map(({ claps, ...post }) => ({
    ...post,
    claps: claps.reduce((sum, row) => sum + row.count, 0),
    bookmarks: bookmarkCounts.get(post.id) ?? 0,
  }))
}
