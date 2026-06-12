import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Topic por slug, sin posts: comprobación de existencia + metadata. La Topic
// Page la usa ANTES del primer flush para responder un HTTP 404 honesto con
// notFound() (f20); los posts pesados llegan después vía getTopicWithPosts
// dentro del boundary de Suspense.
export async function getTopicBySlug (
  supabase: TypedSupabaseClient,
  slug: string
) {
  const { data, error } = await supabase
    .from('topics')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .maybeSingle()

  if (error) throw new Error(`getTopicBySlug: ${error.message}`)
  return data
}

export type Topic = NonNullable<Awaited<ReturnType<typeof getTopicBySlug>>>
