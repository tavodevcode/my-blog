'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { PostCardPost } from '@/components/ui/post-card'
import { PostCard } from '@/components/ui/post-card'

// Stories Column del Profile Content (c1hDLc, frame n48PY): grid de 2
// columnas de PostCards (la meta muestra al propio autor, como en el
// diseño) + "Show all N stories" centrado con el total REAL. Decisión
// registrada en progress/explore_author_profile.md: patrón expand de la
// f6 — 4 visibles, el botón expande client-side los posts ya cargados y
// no se renderiza si no hay más que mostrar.

const INITIAL_VISIBLE = 4

export interface AuthorStoriesGridProps {
  posts: PostCardPost[]
  /** Ids con bookmark del usuario (batch de getBookmarkedPostIds, f11). */
  bookmarkedPostIds?: string[]
}

export function AuthorStoriesGrid ({ posts, bookmarkedPostIds = [] }: AuthorStoriesGridProps) {
  const t = useTranslations('author')
  const [expanded, setExpanded] = useState(false)
  const visiblePosts = expanded ? posts : posts.slice(0, INITIAL_VISIBLE)
  const bookmarked = new Set(bookmarkedPostIds)

  if (posts.length === 0) {
    // El diseño no contempla el perfil vacío (los autores del seed tienen
    // posts), pero los usuarios nuevos también tienen perfil público:
    // estado vacío honesto mínimo en vez de una columna en blanco.
    return <p className='font-body text-sm text-text-muted'>{t('noStories')}</p>
  }

  return (
    <div className='flex flex-col gap-9'>
      <div className='grid grid-cols-2 gap-x-10 gap-y-12 max-md:grid-cols-1 max-md:gap-y-8'>
        {visiblePosts.map((post) => (
          <PostCard key={post.slug} post={post} bookmarked={bookmarked.has(post.id)} />
        ))}
      </div>
      {!expanded && posts.length > INITIAL_VISIBLE && (
        <div className='flex justify-center pt-2'>
          <Button variant='secondary' onClick={() => setExpanded(true)}>
            {t('showAllStories', { count: posts.length })}
          </Button>
        </div>
      )}
    </div>
  )
}
