'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { PostCardPost } from '@/components/ui/post-card'
import { PostCard } from '@/components/ui/post-card'

// Post Grid n3OBEE + Load More Row del frame Home (ogQAa): 3 columnas,
// gap 40/48, "Show more stories" centrado. Decisión registrada en
// progress/explore_home_feed.md: sin paginación en la f6 — el botón expande
// client-side los posts YA cargados por la page (de 6 en 6) y desaparece
// cuando no queda nada más que mostrar. Nada decorativo sin efecto.
// <768px (M Feed de rqTYe, f21): 1 columna con gap 32.

const VISIBLE_STEP = 6

export interface FeedGridProps {
  posts: PostCardPost[]
  /** Ids con bookmark del usuario (batch de getBookmarkedPostIds, f11). */
  bookmarkedPostIds?: string[]
}

export function FeedGrid ({ posts, bookmarkedPostIds = [] }: FeedGridProps) {
  const t = useTranslations('feedGrid')
  const [visibleCount, setVisibleCount] = useState(VISIBLE_STEP)
  const visiblePosts = posts.slice(0, visibleCount)
  const hasMore = posts.length > visibleCount
  const bookmarked = new Set(bookmarkedPostIds)

  return (
    <div className='flex flex-col gap-9'>
      <div className='grid grid-cols-3 gap-x-10 gap-y-12 max-md:grid-cols-1 max-md:gap-y-8'>
        {visiblePosts.map((post) => (
          <PostCard key={post.slug} post={post} bookmarked={bookmarked.has(post.id)} />
        ))}
      </div>
      {hasMore && (
        <div className='flex justify-center pt-3'>
          <Button
            variant='secondary'
            onClick={() => setVisibleCount((count) => count + VISIBLE_STEP)}
          >
            {t('showMoreStories')}
          </Button>
        </div>
      )}
    </div>
  )
}
