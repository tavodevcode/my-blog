import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

const DEFAULT_FEED_LIMIT = 20

export interface FeedPageOptions {
  limit?: number
  offset?: number
}

// Feed principal: posts published y public (los unlisted, f40, no aparecen en
// listados — solo se leen por link directo) ordenados de más reciente a antiguo.
export async function getFeedPosts (
  supabase: TypedSupabaseClient,
  { limit = DEFAULT_FEED_LIMIT, offset = 0 }: FeedPageOptions = {}
) {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('status', 'published')
    .eq('visibility', 'public')
    .order('published_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) throw new Error(`getFeedPosts: ${error.message}`)
  return data
}

export type FeedPost = Awaited<ReturnType<typeof getFeedPosts>>[number]
