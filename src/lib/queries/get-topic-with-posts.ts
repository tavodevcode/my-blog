import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

// Topic por slug + sus posts published (vía post_topics), del más reciente
// al más antiguo. Slug inexistente devuelve null (la página responde
// notFound()). Dos queries en vez de un embed anidado: el filtro
// post_topics!inner mantiene el shape de post igual al del resto de listados.
export async function getTopicWithPosts (
  supabase: TypedSupabaseClient,
  slug: string
) {
  const { data: topic, error: topicError } = await supabase
    .from('topics')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .maybeSingle()

  if (topicError) throw new Error(`getTopicWithPosts: ${topicError.message}`)
  if (!topic) return null

  const { data: posts, error: postsError } = await supabase
    .from('posts')
    .select(`${POST_SUMMARY_SELECT}, post_topics!inner ()`)
    .eq('post_topics.topic_id', topic.id)
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  if (postsError) throw new Error(`getTopicWithPosts: ${postsError.message}`)

  return { ...topic, posts }
}

export type TopicWithPosts = NonNullable<Awaited<ReturnType<typeof getTopicWithPosts>>>
