import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { Avatar } from '@/components/ui/avatar'
import { BookmarkButton } from '@/components/ui/bookmark-button'
import { TagPill } from '@/components/ui/tag-pill'
import { TransitionLink } from '@/components/ui/transition-link'
import { formatPostDate } from '@/lib/format-date'
import { sharedElementStyle } from '@/lib/motion/view-transition-name'
import { readingTimeMinutes } from '@/lib/reading-time'
import type { Locale } from '@/i18n/routing'

// Fiel a W4saxa del frame Home (ogQAa): cover 220 radius-xl (fallback
// surface-secondary), TagPill del topic, título Playfair 24/700, excerpt
// Inter 14, meta con Avatar 28 + autor + "Jun 4 · 6 min read".
// Estructura exacta en progress/explore_home_feed.md. Componente puro:
// recibe el post por props, cero fetching.

// Shape estructural mínimo del post (compatible con los listados de
// lib/queries sin acoplar ui/ a los tipos de Supabase). `id` viaja desde la
// f11: el bookmark de la card muta por post_id.
export interface PostCardPost {
  id: string
  slug: string
  title: string
  excerpt: string | null
  content: string
  cover_image: string | null
  published_at: string | null
  author: {
    name: string
    avatar_url: string | null
  }
  topics: Array<{ name: string, slug: string }>
}

export interface PostCardProps {
  post: PostCardPost
  /** Estado inicial del bookmark del usuario (false para anon). */
  bookmarked?: boolean
  /**
   * Meta alternativa a "Jun 4 · 6 min read": Your Library (f17) muestra
   * "Saved 2 days ago" en su lugar. Extensión por prop, no otra card.
   */
  meta?: string
}

export function PostCard ({ post, bookmarked = false, meta: metaOverride }: PostCardProps) {
  const t = useTranslations('cards')
  const locale = useLocale() as Locale
  const topic = post.topics[0]
  const reading = t('readingTime', { count: readingTimeMinutes(post.content) })
  const meta = metaOverride ?? (post.published_at === null
    ? reading
    : `${formatPostDate(post.published_at, locale)} · ${reading}`)

  return (
    // La card entera navega a /post/[slug] vía el stretched link del título
    // (after:inset-0): un solo link, nombre accesible = título, sin links
    // anidados (el autor no es link dentro de la card en este diseño).
    <article className='motion-card-rise motion-hover-lift-crayon relative flex flex-col gap-4'>
      {/* Shared element (f25): la portada morfea hacia el hero del artículo.
          El nombre se deriva del slug (único por post) → cero colisión entre
          cards del feed. */}
      <div
        className='motion-cover relative h-[220px] w-full overflow-hidden rounded-xl bg-surface-secondary'
        style={sharedElementStyle('postCover', post.slug)}
      >
        {post.cover_image !== null && (
          <Image
            src={post.cover_image}
            alt=''
            fill
            sizes='(max-width: 768px) 100vw, 373px'
            className='object-cover'
          />
        )}
      </div>

      <div className='flex flex-col gap-2.5'>
        {/* Pill → /topic/[slug] (f13): link hermano elevado con z-10 sobre el
            stretched-link del título — click en el pill va al topic, click en
            el resto de la card va al post. Nunca links anidados. */}
        {topic !== undefined && (
          <TagPill href={`/topic/${topic.slug}`} className='z-10 self-start'>
            {topic.name}
          </TagPill>
        )}
        <h3
          className='font-heading text-2xl font-bold leading-[1.2] text-text-primary'
          style={sharedElementStyle('postTitle', post.slug)}
        >
          <TransitionLink href={`/post/${post.slug}`} className='after:absolute after:inset-0'>
            {post.title}
          </TransitionLink>
        </h3>
        {post.excerpt !== null && (
          <p className='font-body text-sm leading-[1.55] text-text-secondary'>{post.excerpt}</p>
        )}
      </div>

      <div className='flex items-center gap-2.5'>
        {post.author.avatar_url !== null && (
          <Avatar src={post.author.avatar_url} alt={post.author.name} size={28} />
        )}
        <span className='font-caption text-[13px] font-medium text-text-primary'>
          {post.author.name}
        </span>
        <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
        <span className='font-caption text-[13px] text-text-muted'>{meta}</span>
        {/* Bookmark discreto (f11): único engagement de la card. Client
            island; ml-auto lo alinea a la derecha de la fila Meta. */}
        <BookmarkButton
          postId={post.id}
          bookmarked={bookmarked}
          size='card'
          label={t('bookmarkStory', { title: post.title })}
          className='ml-auto'
        />
      </div>
    </article>
  )
}
