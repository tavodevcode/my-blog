import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PostArticle } from '@/components/ui/post-article'
import { PostCard } from '@/components/ui/post-card'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import { getPostBySlug } from '@/lib/queries/get-post-by-slug'
import { getPostEngagement } from '@/lib/queries/get-post-engagement'
import { getTopicWithPosts } from '@/lib/queries/get-topic-with-posts'
import { selectRelatedPosts } from '@/lib/related-posts'
import { createClient } from '@/lib/supabase/server'
import type { PostCardPost } from '@/components/ui/post-card'

// Article Reader fiel al frame b7LwnQ: Article Wrap (PostArticle, ui pura)
// + More Stories full-bleed sobre surface-card. El Nav y el Footer los pone
// el layout del grupo (main) (f3). Estructura y decisiones en
// progress/explore_article_reader.md.

interface PostPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata ({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const post = await getPostBySlug(supabase, slug)
  if (!post) return { title: 'gusblog' }

  return {
    title: `${post.title} — gusblog`,
    description: post.excerpt ?? undefined,
  }
}

// Candidatos del feed para rellenar relacionados: 7 cubre el peor caso
// (los 3 del topic + el post actual ya están entre los más recientes).
const FEED_CANDIDATES = 7

function MoreStories ({ posts, bookmarkedPostIds, topic }: {
  posts: PostCardPost[]
  bookmarkedPostIds: string[]
  /** Primer topic del post: destino real de "Browse all" desde la f13. */
  topic: { name: string, slug: string } | null
}) {
  // Copy del diseño ("Browse all essays" = "Browse all " + topic en
  // minúscula); sin topic, fallback honesto al feed de la Home.
  const browse = topic === null
    ? { href: '/#latest', label: 'Browse all stories' }
    : { href: `/topic/${topic.slug}`, label: `Browse all ${topic.name.toLowerCase()}` }

  return (
    <section
      aria-label='More stories like this'
      className='flex flex-col gap-8 bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-[120px] pb-24 pt-10 max-md:gap-6 max-md:px-4 max-md:pb-12 max-md:pt-8'
    >
      <div className='flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-2'>
        <h2 className='font-heading text-[30px] font-bold text-text-primary max-md:text-2xl'>
          More stories like this
        </h2>
        <Link
          href={browse.href}
          className='flex items-center gap-1.5 font-body text-[15px] font-medium text-accent-primary'
        >
          {browse.label}
          <ArrowRight aria-hidden='true' className='h-4 w-4' />
        </Link>
      </div>

      {/* 1 columna <768px (f21), como el M Feed de la Home */}
      <div className='grid grid-cols-3 gap-10 max-md:grid-cols-1 max-md:gap-8'>
        {posts.map((post) => (
          <PostCard
            key={post.slug}
            post={post}
            bookmarked={bookmarkedPostIds.includes(post.id)}
          />
        ))}
      </div>
    </section>
  )
}

export default async function PostPage ({ params }: PostPageProps) {
  const { slug } = await params
  const supabase = await createClient()
  const post = await getPostBySlug(supabase, slug)
  if (!post) notFound()

  const firstTopic = post.topics[0]
  const [topic, feedPosts] = await Promise.all([
    firstTopic !== undefined
      ? getTopicWithPosts(supabase, firstTopic.slug)
      : Promise.resolve(null),
    getFeedPosts(supabase, { limit: FEED_CANDIDATES }),
  ])
  const topicPosts: PostCardPost[] = topic?.posts ?? []
  const related = selectRelatedPosts<PostCardPost>(topicPosts, feedPosts, post.slug)

  // Engagement real desde la DB (f11): byline + bookmarks de las cards
  // relacionadas en un solo batch.
  const [engagement, bookmarkedPostIds] = await Promise.all([
    getPostEngagement(supabase, post.id),
    getBookmarkedPostIds(supabase, related.map((relatedPost) => relatedPost.id)),
  ])

  return (
    <main className='flex flex-col'>
      <PostArticle post={post} engagement={{ postId: post.id, ...engagement }} />
      {related.length > 0 && (
        <MoreStories
          posts={related}
          bookmarkedPostIds={bookmarkedPostIds}
          topic={firstTopic ?? null}
        />
      )}
    </main>
  )
}
