import { AuthorAboutCard } from '@/components/ui/author-about-card'
import { AuthorProfileHeader } from '@/components/ui/author-profile-header'
import { AuthorProfileTabs } from '@/components/ui/author-profile-tabs'
import { AuthorStoriesGrid } from '@/components/ui/author-stories-grid'
import { getAuthorPosts } from '@/lib/queries/get-author-posts'
import { getAuthorStats } from '@/lib/queries/get-author-stats'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getFollowerCount, isFollowing } from '@/lib/queries/get-following'
import { createClient } from '@/lib/supabase/server'
import type { Author } from '@/lib/queries/get-author-by-username'

// Contenido pesado de /author/[username] (f12): se streamea dentro del
// <Suspense> de la page (fallback: AuthorProfileSkeleton, f20). El autor
// llega ya resuelto desde la page — su existencia se comprobó antes del
// primer flush para que el 404 sea un HTTP 404 real.

export async function AuthorProfileContent ({ author }: { author: Author }) {
  const supabase = await createClient()
  // El viewer (para el estado inicial del botón Follow y "perfil propio").
  const { data: { user } } = await supabase.auth.getUser()
  const viewerId = user?.id ?? null

  const [posts, stats, followers, viewerFollowing] = await Promise.all([
    getAuthorPosts(supabase, author.id),
    getAuthorStats(supabase, author.id),
    getFollowerCount(supabase, author.id),
    isFollowing(supabase, viewerId, author.id),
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
    <main id='main' tabIndex={-1}>
      <AuthorProfileHeader
        author={author}
        stats={{ stories: stats.stories, followers }}
        viewerId={viewerId}
        viewerFollowing={viewerFollowing}
      />
      <div className='px-[120px] max-md:px-4'>
        <AuthorProfileTabs />
      </div>
      {/* <768px (M Profile Feed de tC60Z, f22): 1 col con padding [24,16,28,16];
          la About Card es solo-desktop (el frame mobile cierra en el feed). */}
      <div className='flex items-start gap-12 px-[120px] pb-[72px] pt-10 max-md:px-4 max-md:pb-7 max-md:pt-6'>
        <div className='flex-1'>
          <AuthorStoriesGrid posts={posts} bookmarkedPostIds={bookmarkedPostIds} />
        </div>
        <AuthorAboutCard name={author.name} joinedAt={author.created_at} topics={topics} />
      </div>
    </main>
  )
}
