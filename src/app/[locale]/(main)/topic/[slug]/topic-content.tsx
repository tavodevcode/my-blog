import { getTranslations } from 'next-intl/server'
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
  const t = await getTranslations('topic')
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
    <main id='main' tabIndex={-1}>
      <TopicHeader
        topic={topic}
        stats={stats}
        related={related}
        crestSrc={topicCrestImage(topic.slug)}
      />

      {/* <768px (M Topic Feed de i0dk9h, f22): el frame cierra el header en
          las pills y va directo al feed 1 col — featured y tabs son
          solo-desktop (CSS, no desmontaje: los asserts de DOM siguen vivos). */}
      {featured !== null && (
        <section aria-label={t('featuredStory')} className='px-[120px] pb-14 pt-5 max-md:hidden'>
          <FeaturedStoryCard post={featured} />
        </section>
      )}

      {trending.length > 0 && (
        <section
          aria-label={t('storiesIn', { name: topic.name })}
          className='flex flex-col gap-9 px-[120px] pb-[72px] pt-9 max-md:gap-8 max-md:px-4 max-md:pb-7 max-md:pt-4'
        >
          <div className='max-md:hidden'>
            <TopicTabs />
          </div>
          <FeedGrid posts={trending} bookmarkedPostIds={bookmarkedPostIds} />
        </section>
      )}
    </main>
  )
}
