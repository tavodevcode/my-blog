import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Engagement del Article Reader (byline de b7LwnQ + extensión clap de la
// f11): total de claps del post (suma de counts, lectura pública por RLS),
// los claps propios y el bookmark propio. Para anon devuelve 0/false — la
// policy bookmarks_select_own ya oculta filas ajenas, y los claps propios
// se resuelven por user_id de la sesión.

export interface PostEngagement {
  totalClaps: number
  userClaps: number
  bookmarked: boolean
}

export async function getPostEngagement (
  supabase: TypedSupabaseClient,
  postId: string
): Promise<PostEngagement> {
  const { data: { user } } = await supabase.auth.getUser()

  const { data: claps, error: clapsError } = await supabase
    .from('claps')
    .select('user_id, count')
    .eq('post_id', postId)

  if (clapsError) throw new Error(`getPostEngagement: ${clapsError.message}`)

  const rows = claps ?? []
  const totalClaps = rows.reduce((sum, row) => sum + row.count, 0)
  const userClaps = user === null
    ? 0
    : rows.find((row) => row.user_id === user.id)?.count ?? 0

  let bookmarked = false
  if (user !== null) {
    const { data: bookmark, error: bookmarkError } = await supabase
      .from('bookmarks')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (bookmarkError) throw new Error(`getPostEngagement: ${bookmarkError.message}`)
    bookmarked = bookmark !== null
  }

  return { totalClaps, userClaps, bookmarked }
}
