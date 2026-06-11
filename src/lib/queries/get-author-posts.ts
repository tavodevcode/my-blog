import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

// Posts published de un autor, del más reciente al más antiguo. Los drafts
// quedan fuera por el filtro (y por RLS para cualquiera que no sea el autor).
export async function getAuthorPosts (
  supabase: TypedSupabaseClient,
  authorId: string
) {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('author_id', authorId)
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  if (error) throw new Error(`getAuthorPosts: ${error.message}`)
  return data
}
