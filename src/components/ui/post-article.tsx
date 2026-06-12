import { Ellipsis, Share } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Avatar } from '@/components/ui/avatar'
import { BookmarkButton } from '@/components/ui/bookmark-button'
import { Button } from '@/components/ui/button'
import { ClapButton } from '@/components/ui/clap-button'
import { TagPill } from '@/components/ui/tag-pill'
import { formatPostDate } from '@/lib/format-date'
import { readingTimeLabel } from '@/lib/reading-time'

// Article Wrap ZVcG1 del frame Article Reader (b7LwnQ): header 720 centrado,
// hero 860×460 con --shadow-featured, body 720 (Inter 17/1.7) y foot con
// divider, tag row y Author Bio Card. Estructura exacta en
// progress/explore_article_reader.md. Componente puro: recibe el post por
// props, cero fetching. El More Stories full-bleed lo compone la page
// (lleva PostCards y datos propios).

// Shape estructural mínimo, compatible con PostDetail (getPostBySlug) sin
// acoplar ui/ a los tipos de Supabase (mismo patrón que PostCardPost).
export interface ArticlePost {
  title: string
  excerpt: string | null
  content: string
  cover_image: string | null
  published_at: string | null
  author: {
    /** Entrada al Author Profile (f12): byline y bio card enlazan al perfil. */
    username: string
    name: string
    bio: string | null
    avatar_url: string | null
  }
  topics: Array<{ name: string, slug: string }>
}

// Estado de engagement del byline (f11): contadores reales desde la DB
// (lib/queries/get-post-engagement); los botones son client islands que
// llaman a las Server Actions de lib/actions/engagement.
export interface ArticleEngagement {
  postId: string
  totalClaps: number
  userClaps: number
  bookmarked: boolean
}

export interface PostArticleProps {
  post: ArticlePost
  engagement: ArticleEngagement
}

export function PostArticle ({ post, engagement }: PostArticleProps) {
  const topic = post.topics[0]
  const reading = readingTimeLabel(post.content)
  // Byline con año ("Jun 8, 2026"), a diferencia de las cards ("Jun 8").
  const meta = post.published_at === null
    ? reading
    : `${formatPostDate(post.published_at, { withYear: true })} · ${reading}`
  // El content del seed es texto plano con párrafos separados por línea en
  // blanco (sin markdown): split directo, nada de parser.
  const paragraphs = post.content
    .split(/\n\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

  return (
    <article className='flex flex-col items-center gap-10 pb-14 pt-14'>
      {/* Article Header dd4hL */}
      <header className='flex w-[720px] flex-col items-center gap-5'>
        {/* Pill del topic principal → /topic/[slug] (f13) */}
        {topic !== undefined && <TagPill href={`/topic/${topic.slug}`}>{topic.name}</TagPill>}

        <h1 className='text-center font-heading text-5xl font-bold leading-[1.15] text-text-primary'>
          {post.title}
        </h1>

        {post.excerpt !== null && (
          <p className='w-[600px] text-center font-body text-lg leading-[1.6] text-text-secondary'>
            {post.excerpt}
          </p>
        )}

        {/* Byline R8Oros */}
        <div className='flex w-full items-center justify-between pt-3'>
          {/* Avatar + nombre → /author/[username] (f12): stretched link del
              nombre (after:inset-0) sobre el bloque izquierdo, mismo patrón
              que el título de PostCard — un solo link, nombre accesible. */}
          <div className='relative flex items-center gap-3'>
            {post.author.avatar_url !== null && (
              <Avatar src={post.author.avatar_url} alt='' size={44} />
            )}
            <div className='flex flex-col gap-[3px]'>
              <Link
                href={`/author/${post.author.username}`}
                className='font-caption text-sm font-semibold text-text-primary after:absolute after:inset-0'
              >
                {post.author.name}
              </Link>
              <span className='font-caption text-[13px] text-text-muted'>{meta}</span>
            </div>
          </div>

          {/* Fila de iconos 20px gap 18 de b7LwnQ: clap (extensión f11) +
              bookmark reales; share y ellipsis siguen decorativos (sin feature) */}
          <div className='flex items-center gap-[18px]'>
            <ClapButton
              postId={engagement.postId}
              totalClaps={engagement.totalClaps}
              userClaps={engagement.userClaps}
            />
            <BookmarkButton postId={engagement.postId} bookmarked={engagement.bookmarked} />
            <span aria-hidden='true' className='flex items-center gap-[18px] text-text-secondary'>
              <Share className='h-5 w-5' />
              <Ellipsis className='h-5 w-5' />
            </span>
          </div>
        </div>
      </header>

      {/* Article Hero Image Pwp73 */}
      <div className='relative h-[460px] w-[860px] overflow-hidden rounded-xl bg-surface-secondary shadow-featured'>
        {post.cover_image !== null && (
          <Image src={post.cover_image} alt='' fill sizes='860px' priority className='object-cover' />
        )}
      </div>

      {/* Article Body f4XhV */}
      <div className='flex w-[720px] flex-col gap-7'>
        {paragraphs.map((paragraph) => (
          <p key={paragraph} className='font-body text-[17px] leading-[1.7] text-text-secondary'>
            {paragraph}
          </p>
        ))}
      </div>

      {/* Article Foot M364A6 */}
      <footer className='flex w-[720px] flex-col gap-8 pt-2'>
        <hr className='w-full border-t border-border-subtle' />

        {/* Tag Row: pills de todos los topics → /topic/[slug] (f13) */}
        <div className='flex items-center gap-2.5'>
          {post.topics.map((postTopic) => (
            <TagPill key={postTopic.slug} href={`/topic/${postTopic.slug}`}>
              {postTopic.name}
            </TagPill>
          ))}
        </div>

        {/* Author Bio Card Dl9kl */}
        <div className='flex items-center gap-5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-8 py-7 shadow-featured'>
          {post.author.avatar_url !== null && (
            <Avatar src={post.author.avatar_url} alt='' size={64} />
          )}
          <div className='flex flex-1 flex-col gap-1.5'>
            <h2 className='font-heading text-xl font-bold text-text-primary'>
              <Link href={`/author/${post.author.username}`}>{post.author.name}</Link>
            </h2>
            {post.author.bio !== null && (
              <p className='font-body text-sm leading-[1.55] text-text-secondary'>
                {post.author.bio}
              </p>
            )}
          </div>
          {/* Follow visual en la f7: deshabilitado honesto (mismo patrón que Subscribe, f6) */}
          <Button variant='secondary' disabled title='Following authors is not available yet'>
            Follow
          </Button>
        </div>
      </footer>
    </article>
  )
}
