import { ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { JsonLd } from '@/components/seo/json-ld'
import { PostArticle } from '@/components/ui/post-article'
import { PostCard } from '@/components/ui/post-card'
import { TransitionLink } from '@/components/ui/transition-link'
import { getPathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import { isFollowing } from '@/lib/queries/get-following'
import { getPostBySlug } from '@/lib/queries/get-post-by-slug'
import { getPostEngagement } from '@/lib/queries/get-post-engagement'
import { getTopicWithPosts } from '@/lib/queries/get-topic-with-posts'
import { selectRelatedPosts } from '@/lib/related-posts'
import { buildArticleJsonLd } from '@/lib/seo/article-json-ld'
import { absoluteUrl, SITE_NAME } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import type { PostCardPost } from '@/components/ui/post-card'

// Article Reader fiel al frame b7LwnQ: Article Wrap (PostArticle, ui pura)
// + More Stories full-bleed sobre surface-card. El Nav y el Footer los pone
// el layout del grupo (main) (f3). Estructura y decisiones en
// progress/explore_article_reader.md. i18n (f57): copy de More Stories +
// metadata localizada (hreflang es/en de ESTE post + canonical del locale) +
// JSON-LD inLanguage.

interface PostPageProps {
  params: Promise<{ slug: string, locale: string }>
}

export async function generateMetadata ({ params }: PostPageProps): Promise<Metadata> {
  const { slug, locale } = await params
  const supabase = await createClient()
  const post = await getPostBySlug(supabase, slug)
  if (!post) return { title: { absolute: SITE_NAME } }

  const title = `${post.title} — ${SITE_NAME}`
  const description = post.excerpt ?? undefined
  const href = `/post/${post.slug}`
  const url = absoluteUrl(getPathname({ locale, href }))
  const images = post.cover_image !== null
    ? [{ url: absoluteUrl(post.cover_image), alt: post.title }]
    : undefined

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, absoluteUrl(getPathname({ locale: l, href }))])
      ),
    },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url,
      siteName: SITE_NAME,
      images,
      publishedTime: post.published_at ?? undefined,
      authors: [post.author.name],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: images?.map((image) => image.url),
    },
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
  const t = useTranslations('reader')
  // Copy del diseño ("Ver todo en {topic}" = topic con su capitalización);
  // sin topic, fallback honesto al feed de la Home.
  const browse = topic === null
    ? { href: '/#latest', label: t('browseAllStories') }
    : { href: `/topic/${topic.slug}`, label: t('browseAll', { topic: topic.name }) }

  return (
    <section
      aria-label={t('moreStories')}
      className='flex flex-col gap-8 bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-[120px] pb-24 pt-10 max-md:gap-6 max-md:px-4 max-md:pb-12 max-md:pt-8'
    >
      <div className='flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-2'>
        <h2 className='font-heading text-[30px] font-bold text-text-primary max-md:text-2xl'>
          {t('moreStories')}
        </h2>
        <TransitionLink
          href={browse.href}
          className='flex items-center gap-1.5 font-body text-[15px] font-medium text-accent-text'
        >
          {browse.label}
          <ArrowRight aria-hidden='true' className='h-4 w-4' />
        </TransitionLink>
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

  // El viewer (para el estado inicial del botón Follow de la bio y "propio
  // artículo"), resuelto antes del batch que necesita su id (f52).
  const { data: { user } } = await supabase.auth.getUser()
  const viewerId = user?.id ?? null

  // Engagement real desde la DB (f11): byline + bookmarks de las cards
  // relacionadas + estado de follow de la bio (f52) en un solo batch.
  const [engagement, bookmarkedPostIds, viewerFollowing] = await Promise.all([
    getPostEngagement(supabase, post.id),
    getBookmarkedPostIds(supabase, related.map((relatedPost) => relatedPost.id)),
    isFollowing(supabase, viewerId, post.author.id),
  ])

  const articleJsonLd = buildArticleJsonLd({
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    coverImage: post.cover_image,
    publishedAt: post.published_at,
    author: { name: post.author.name, username: post.author.username },
    locale: await getLocale(),
  })

  return (
    <main id='main' tabIndex={-1} className='flex flex-col'>
      <JsonLd data={articleJsonLd} />
      <PostArticle
        post={post}
        engagement={{ postId: post.id, ...engagement }}
        viewerId={viewerId}
        viewerFollowing={viewerFollowing}
      />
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
