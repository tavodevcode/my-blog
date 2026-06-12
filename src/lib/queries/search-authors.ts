import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { toIlikePattern } from './ilike-pattern'

// Búsqueda case-insensitive (ilike) de autores por nombre o username, en
// orden alfabético. `stories` es el conteo REAL de posts published del autor
// (embed posts!fk con aggregate count; el filtro status es explícito para que
// un autor logueado — que ve sus drafts por RLS — obtenga el mismo conteo
// público). Query vacía devuelve []. Alimenta la sección AUTHORS de /search
// (LA8cn): "Wrote N stories".
export async function searchAuthors (supabase: TypedSupabaseClient, query: string) {
  const pattern = toIlikePattern(query)
  if (!pattern) return []

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, name, avatar_url, posts!posts_author_id_fkey(count)')
    .or(`name.ilike.${pattern},username.ilike.${pattern}`)
    .eq('posts.status', 'published')
    .order('name', { ascending: true })

  if (error) throw new Error(`searchAuthors: ${error.message}`)
  return data.map(({ posts, ...author }) => ({
    ...author,
    stories: posts[0]?.count ?? 0,
  }))
}

export type SearchAuthor = Awaited<ReturnType<typeof searchAuthors>>[number]
