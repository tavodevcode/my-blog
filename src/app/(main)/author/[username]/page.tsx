import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { AuthorAboutCard } from '@/components/ui/author-about-card'
import { AuthorProfileHeader } from '@/components/ui/author-profile-header'
import { AuthorProfileTabs } from '@/components/ui/author-profile-tabs'
import { AuthorStoriesGrid } from '@/components/ui/author-stories-grid'
import { getAuthorByUsername } from '@/lib/queries/get-author-by-username'
import { getAuthorPosts } from '@/lib/queries/get-author-posts'
import { getAuthorStats } from '@/lib/queries/get-author-stats'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { createClient } from '@/lib/supabase/server'

// Author Profile fiel al frame n48PY: Profile Header + Profile Tabs +
// Profile Content (Stories Column 2-col + About Card 332). El Nav (con
// Authors activo por la ruta /author/*) y el Footer los pone el layout del
// grupo (main) (f3). Estructura y decisiones (stats reales, about card sin
// filas fake) en progress/explore_author_profile.md.

interface AuthorPageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata ({ params }: AuthorPageProps): Promise<Metadata> {
  const { username } = await params
  const supabase = await createClient()
  const author = await getAuthorByUsername(supabase, username)
  if (!author) return { title: 'gusblog' }

  return {
    title: `${author.name} — gusblog`,
    description: author.bio ?? undefined,
  }
}

export default async function AuthorPage ({ params }: AuthorPageProps) {
  const { username } = await params
  const supabase = await createClient()
  const author = await getAuthorByUsername(supabase, username)
  if (!author) notFound()

  const [posts, stats] = await Promise.all([
    getAuthorPosts(supabase, author.id),
    getAuthorStats(supabase, author.id),
  ])
  // Batch único por los posts del autor (f11): el bookmark de cada card.
  const bookmarkedPostIds = await getBookmarkedPostIds(
    supabase,
    posts.map((post) => post.id)
  )

  // WRITES ABOUT: topics distinct de sus posts published, en orden de
  // aparición (post más reciente primero).
  const topics = [
    ...new Map(
      posts.flatMap((post) => post.topics).map((topic) => [topic.slug, topic])
    ).values(),
  ]

  return (
    <main>
      <AuthorProfileHeader author={author} stats={stats} />
      <div className='px-[120px]'>
        <AuthorProfileTabs />
      </div>
      <div className='flex items-start gap-12 px-[120px] pb-[72px] pt-10'>
        <div className='flex-1'>
          <AuthorStoriesGrid posts={posts} bookmarkedPostIds={bookmarkedPostIds} />
        </div>
        <AuthorAboutCard name={author.name} joinedAt={author.created_at} topics={topics} />
      </div>
    </main>
  )
}
