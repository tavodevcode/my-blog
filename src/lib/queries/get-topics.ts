import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Todos los topics, ordenados alfabéticamente.
export async function getTopics (supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('topics')
    .select('id, name, slug, description')
    .order('name', { ascending: true })

  if (error) throw new Error(`getTopics: ${error.message}`)
  return data
}

export type Topic = Awaited<ReturnType<typeof getTopics>>[number]
