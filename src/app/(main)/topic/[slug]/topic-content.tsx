import { notFound } from 'next/navigation'
import { FeaturedStoryCard } from '@/components/ui/featured-story-card'
import { FeedGrid } from '@/components/ui/feed-grid'
import { TopicHeader } from '@/components/ui/topic-header'
import { TopicTabs } from '@/components/ui/topic-tabs'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getTopicWithPosts } from '@/lib/queries/get-topic-with-posts'
import { createClient } from '@/lib/supabase/server'
import { topicCrestImage } from '@/lib/topic-crest'
import { countTopicStats, selectRelatedTopics, splitTopicSpotlight } from '@/lib/topic-insights'

// Contenido pesado de /topic/[slug] (f13): Topic Header (maRqd) + Featured
// (k1LSc, el post con más claps) + Tabs (x7HkUC, Trending activo) + Grid
// (t7VTow, claps desc sin el featured). Se streamea dentro del <Suspense>
// de la page (fallback: TopicSkeleton, f20): la existencia del topic ya se
// comprobó antes del primer flush con la query ligera getTopicBySlug.
// Stats/related/orden se derivan en memoria de topic.posts (lib/topic-insights):
// composición justificada, cero queries extra.

export async function TopicContent ({ slug }: { slug: string }) {
  const supabase = await createClient()
  const topic = await getTopicWithPosts(supabase, slug)
  // La page ya validó la existencia; este guard solo cubre la carrera de un
  // topic borrado entre ambas queries (y narrowing para TypeScript).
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
