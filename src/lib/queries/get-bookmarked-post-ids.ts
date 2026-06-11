import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Estado de bookmark del usuario para una lista de posts (cards del feed y
// de More Stories): una sola query batch por los ids visibles, nunca una
// por card. Anónimo (o lista vacía) devuelve [] sin tocar la DB de más.
export async function getBookmarkedPostIds (
  supabase: TypedSupabaseClient,
  postIds: string[]
): Promise<string[]> {
  if (postIds.length === 0) return []

  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) return []

  const { data, error } = await supabase
    .from('bookmarks')
    .select('post_id')
    .eq('user_id', user.id)
    .in('post_id', postIds)

  if (error) throw new Error(`getBookmarkedPostIds: ${error.message}`)
  return (data ?? []).map((row) => row.post_id)
}
