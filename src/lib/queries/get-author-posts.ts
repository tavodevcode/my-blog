import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

// Posts published y public de un autor, del más reciente al más antiguo. Los
// drafts quedan fuera por el filtro (y por RLS para cualquiera que no sea el
// autor); los unlisted (f40) tampoco aparecen en su perfil público. El filtro
// published_at <= now() (f41) deja fuera los programados: ni el propio autor
// los ve en su perfil público hasta su fecha (sí en el dashboard).
export async function getAuthorPosts (
  supabase: TypedSupabaseClient,
  authorId: string
) {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('author_id', authorId)
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })

  if (error) throw new Error(`getAuthorPosts: ${error.message}`)
  return data
}
