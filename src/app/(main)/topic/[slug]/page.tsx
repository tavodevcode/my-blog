import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { FeaturedStoryCard } from '@/components/ui/featured-story-card'
import { FeedGrid } from '@/components/ui/feed-grid'
import { TopicHeader } from '@/components/ui/topic-header'
import { TopicTabs } from '@/components/ui/topic-tabs'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getTopicWithPosts } from '@/lib/queries/get-topic-with-posts'
import { createClient } from '@/lib/supabase/server'
import { topicCrestImage } from '@/lib/topic-crest'
import { countTopicStats, selectRelatedTopics, splitTopicSpotlight } from '@/lib/topic-insights'

// Topic Page fiel al frame G1iXn: Topic Header (maRqd) + Featured (k1LSc,
// el post con más claps del topic) + Tabs (x7HkUC, Trending activo) + Grid
// (t7VTow, claps desc sin el featured, expand de la f6). El Nav (Topics
// activo por la ruta /topic/*) y el Footer los pone el layout del grupo
// (main) (f3). Estructura y decisiones en progress/explore_topic_page.md.
// Stats/related/orden se derivan en memoria de topic.posts (lib/topic-insights):
// composición justificada, cero queries extra.

interface TopicPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata ({ params }: TopicPageProps): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const topic = await getTopicWithPosts(supabase, slug)
  if (!topic) return { title: 'gusblog' }

  return {
    title: `${topic.name} — gusblog`,
    description: topic.description ?? undefined,
  }
}

export default async function TopicPage ({ params }: TopicPageProps) {
  const { slug } = await params
  const supabase = await createClient()
  const topic = await getTopicWithPosts(supabase, slug)
  if (!topic) notFound()

  const stats = countTopicStats(topic.posts)
  const related = selectRelatedTopics(topic.posts, topic.slug)
  const { featured, trending } = splitTopicSpotlight(topic.posts)
  // Batch único por las cards del grid (f11): el bookmark de cada card.
  const bookmarkedPostIds = await getBookmarkedPostIds(
    supabase,
    trending.map((post) => post.id)
  )

  return (
    <main>
      <TopicHeader
        topic={topic}
        stats={stats}
        related={related}
        crestSrc={topicCrestImage(topic.slug)}
      />

      {featured !== null && (
        <section aria-label='Featured story' className='px-[120px] pb-14 pt-5'>
          <FeaturedStoryCard post={featured} />
        </section>
      )}

      {trending.length > 0 && (
        <section
          aria-label={`Stories in ${topic.name}`}
          className='flex flex-col gap-9 px-[120px] pb-[72px] pt-9'
        >
          <TopicTabs />
          <FeedGrid posts={trending} bookmarkedPostIds={bookmarkedPostIds} />
        </section>
      )}
    </main>
  )
}
