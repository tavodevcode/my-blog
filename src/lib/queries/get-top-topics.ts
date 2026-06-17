import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Los `limit` topics con más posts published y public (desempate alfabético,
// orden determinista). El conteo usa el embed m2m topics→posts (vía post_topics)
// con aggregate count; el filtro status published + visibility public (f40) es
// explícito por el mismo motivo que searchAuthors. Alimenta las sugerencias TRY
// del empty state de /search (FKUgJ): topics REALES, nunca inventados.
export async function getTopTopics (supabase: TypedSupabaseClient, limit = 3) {
  const { data, error } = await supabase
    .from('topics')
    .select('id, name, slug, posts(count)')
    .eq('posts.status', 'published')
    .eq('posts.visibility', 'public')
    // published_at <= now() (f41): los programados no cuentan hasta su fecha.
    .lte('posts.published_at', new Date().toISOString())
    // archived_at is null (f46): los archivados no cuentan.
    .is('posts.archived_at', null)

  if (error) throw new Error(`getTopTopics: ${error.message}`)
  return data
    .map(({ posts, ...topic }) => ({ ...topic, stories: posts[0]?.count ?? 0 }))
    .sort((a, b) => b.stories - a.stories || a.name.localeCompare(b.name))
    .slice(0, limit)
}

export type TopTopic = Awaited<ReturnType<typeof getTopTopics>>[number]
