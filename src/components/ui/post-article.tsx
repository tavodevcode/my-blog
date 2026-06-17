import { Ellipsis, Share } from 'lucide-react'
import Image from 'next/image'
import { Avatar } from '@/components/ui/avatar'
import { BackButton } from '@/components/ui/back-button'
import { BookmarkButton } from '@/components/ui/bookmark-button'
import { ClapButton } from '@/components/ui/clap-button'
import { FollowButton } from '@/components/ui/follow-button'
import { MarkdownContent } from '@/components/ui/markdown-content'
import { TagPill } from '@/components/ui/tag-pill'
import { TransitionLink } from '@/components/ui/transition-link'
import { formatPostDate } from '@/lib/format-date'
import { sharedElementStyle } from '@/lib/motion/view-transition-name'
import { readingTimeLabel } from '@/lib/reading-time'

// Article Wrap ZVcG1 del frame Article Reader (b7LwnQ): header 720 centrado,
// hero 860×460 con --shadow-featured, body 720 (Inter 17/1.7) y foot con
// divider, tag row y Author Bio Card. Estructura exacta en
// progress/explore_article_reader.md. Componente puro: recibe el post por
// props, cero fetching. El More Stories full-bleed lo compone la page
// (lleva PostCards y datos propios).
//
// <768px (frame Mobile/Article k2AKJQ, f21): M Article Bar arriba (back +
// bookmark + share/ellipsis), título 30/1.18, hero 220h a sangre de 16px,
// byline centrado sin fila de iconos (el bookmark vive en la barra) y bio
// card apilada. Todo vía max-md:/md: — desktop intacto.

// Shape estructural mínimo, compatible con PostDetail (getPostBySlug) sin
// acoplar ui/ a los tipos de Supabase (mismo patrón que PostCardPost).
export interface ArticlePost {
  /** Slug del post: ancla de los shared elements (post-cover/title-<slug>, f25). */
  slug: string
  title: string
  excerpt: string | null
  content: string
  cover_image: string | null
  published_at: string | null
  author: {
    /** id del autor (f52): estado del botón Follow de la bio / detectar el
        propio viewer (no te sigues a ti mismo). */
    id: string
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
  /** id del viewer logueado (null = anónimo). Si coincide con el autor, la bio
      card no muestra el botón Follow (no te sigues a ti mismo, igual que el
      header del perfil, f48). */
  viewerId: string | null
  /** ¿El viewer ya sigue al autor? Estado inicial del botón Follow de la bio. */
  viewerFollowing: boolean
}

export function PostArticle ({ post, engagement, viewerId, viewerFollowing }: PostArticleProps) {
  // El botón Follow de la bio no se muestra en el propio artículo del viewer
  // (mismo criterio que author-profile-header, f48).
  const isOwnPost = viewerId !== null && viewerId === post.author.id
  const topic = post.topics[0]
  const reading = readingTimeLabel(post.content)
  // Byline con año ("Jun 8, 2026"), a diferencia de las cards ("Jun 8").
  const meta = post.published_at === null
    ? reading
    : `${formatPostDate(post.published_at, { withYear: true })} · ${reading}`

  return (
    <article className='flex flex-col items-center gap-10 pb-14 pt-14 max-md:gap-[18px] max-md:pb-8 max-md:pt-3'>
      {/* M Article Bar (k2AKJQ): solo mobile — back + acciones. El bookmark
          es el mismo botón real del byline (que en mobile queda oculto). */}
      <div className='flex w-full items-center justify-between px-4 md:hidden'>
        <BackButton />
        <div className='flex items-center gap-4'>
          <BookmarkButton postId={engagement.postId} bookmarked={engagement.bookmarked} />
          {/* A-002: afordancias de acción honestas (sin backend) → botones
              deshabilitados con label accesible, no iconos aria-hidden. */}
          <button
            type='button'
            disabled
            aria-label='Share (not available yet)'
            title='Sharing is not available yet'
            className='text-text-secondary'
          >
            <Share aria-hidden='true' className='h-5 w-5' />
          </button>
          <button
            type='button'
            disabled
            aria-label='More options (not available yet)'
            title='More options are not available yet'
            className='text-text-secondary'
          >
            <Ellipsis aria-hidden='true' className='h-5 w-5' />
          </button>
        </div>
      </div>

      {/* Article Header dd4hL */}
      <header className='flex w-[720px] flex-col items-center gap-5 max-md:w-full max-md:gap-4 max-md:px-4'>
        {/* Pill del topic principal → /topic/[slug] (f13) */}
        {topic !== undefined && <TagPill href={`/topic/${topic.slug}`}>{topic.name}</TagPill>}

        <h1
          className='text-center font-heading text-5xl font-bold leading-[1.15] text-text-primary max-md:text-[30px] max-md:leading-[1.18]'
          style={sharedElementStyle('postTitle', post.slug)}
        >
          {post.title}
        </h1>

        {post.excerpt !== null && (
          <p className='w-[600px] text-center font-body text-lg leading-[1.6] text-text-secondary max-md:w-full max-md:text-base'>
            {post.excerpt}
          </p>
        )}

        {/* Byline R8Oros — centrado en mobile, sin fila de iconos */}
        <div className='flex w-full items-center justify-between pt-3 max-md:justify-center max-md:pt-1'>
          {/* Avatar + nombre → /author/[username] (f12): stretched link del
              nombre (after:inset-0) sobre el bloque izquierdo, mismo patrón
              que el título de PostCard — un solo link, nombre accesible. */}
          {/* En mobile el byline se apila centrado (avatar sobre nombre/fecha, k2AKJQ) */}
          <div className='relative flex items-center gap-3 max-md:flex-col max-md:gap-2'>
            {post.author.avatar_url !== null && (
              // Mobile (k2AKJQ/ViaBi): el byline avatar lleva stroke crayon 1.5;
              // en desktop no. Vía className max-md: (no `outlined`, que es always-on).
              <Avatar
                src={post.author.avatar_url}
                alt={post.author.name}
                size={44}
                className='max-md:border-[1.5px] max-md:border-crayon'
              />
            )}
            <div className='flex flex-col gap-[3px] max-md:items-center'>
              <TransitionLink
                href={`/author/${post.author.username}`}
                className='font-caption text-sm font-semibold text-text-primary after:absolute after:inset-0'
              >
                {post.author.name}
              </TransitionLink>
              <span className='font-caption text-[13px] text-text-muted'>{meta}</span>
            </div>
          </div>

          {/* Fila de iconos 20px gap 18 de b7LwnQ: clap (extensión f11) +
              bookmark reales; share y ellipsis siguen decorativos (sin
              feature). En mobile la fila no existe (k2AKJQ): las acciones
              viven en la M Article Bar. */}
          <div className='flex items-center gap-[18px] max-md:hidden'>
            <ClapButton
              postId={engagement.postId}
              totalClaps={engagement.totalClaps}
              userClaps={engagement.userClaps}
            />
            <BookmarkButton postId={engagement.postId} bookmarked={engagement.bookmarked} />
            {/* A-002: ver nota de la M Article Bar — botones deshabilitados
                accesibles en lugar de iconos aria-hidden. */}
            <button
              type='button'
              disabled
              aria-label='Share (not available yet)'
              title='Sharing is not available yet'
              className='text-text-secondary'
            >
              <Share aria-hidden='true' className='h-5 w-5' />
            </button>
            <button
              type='button'
              disabled
              aria-label='More options (not available yet)'
              title='More options are not available yet'
              className='text-text-secondary'
            >
              <Ellipsis aria-hidden='true' className='h-5 w-5' />
            </button>
          </div>
        </div>
      </header>

      {/* Article Hero Image Pwp73 — 220h con margen de 16px en mobile.
          Shared element (f25): morfea desde la portada de la card de origen
          (post-cover-<slug>). */}
      <div
        className='relative h-[460px] w-[860px] overflow-hidden rounded-xl bg-surface-secondary shadow-featured max-md:h-[220px] max-md:w-[calc(100%-32px)]'
        style={sharedElementStyle('postCover', post.slug)}
      >
        {post.cover_image !== null && (
          <Image
            src={post.cover_image}
            alt=''
            fill
            sizes='(max-width: 768px) 100vw, 860px'
            priority
            className='object-cover'
          />
        )}
      </div>

      {/* Article Body f4XhV. El cuerpo se renderiza como markdown SEGURO
          (f39): el editor /write guarda markdown y el seed es texto plano, que
          markdown degrada a párrafos. Un <script> en el content NO se ejecuta
          (react-markdown sin rehype-raw). */}
      <MarkdownContent
        content={post.content}
        className='w-[720px] max-md:w-full max-md:px-4'
      />

      {/* Article Foot M364A6 */}
      <footer className='flex w-[720px] flex-col gap-8 pt-2 max-md:w-full max-md:gap-5 max-md:px-4'>
        <hr className='w-full border-t border-border-subtle' />

        {/* Tag Row: pills de todos los topics → /topic/[slug] (f13) */}
        <div className='flex flex-wrap items-center gap-2.5'>
          {post.topics.map((postTopic) => (
            <TagPill key={postTopic.slug} href={`/topic/${postTopic.slug}`}>
              {postTopic.name}
            </TagPill>
          ))}
        </div>

        {/* Author Bio Card Dl9kl — apilada y centrada en mobile (k2AKJQ) */}
        <div className='flex items-center gap-5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-8 py-7 shadow-featured max-md:flex-col max-md:gap-4 max-md:px-6 max-md:text-center'>
          {post.author.avatar_url !== null && (
            // Mobile (k2AKJQ/ViaBi): el bio avatar lleva stroke crayon 1.5; desktop no.
            <Avatar
              src={post.author.avatar_url}
              alt={post.author.name}
              size={64}
              className='max-md:border-[1.5px] max-md:border-crayon'
            />
          )}
          <div className='flex flex-1 flex-col gap-1.5'>
            <h2 className='font-heading text-xl font-bold text-text-primary'>
              <TransitionLink href={`/author/${post.author.username}`}>{post.author.name}</TransitionLink>
            </h2>
            {post.author.bio !== null && (
              <p className='font-body text-sm leading-[1.55] text-text-secondary'>
                {post.author.bio}
              </p>
            )}
          </div>
          {/* Follow real (f52): client island con estado Follow/Following
              persistido en la tabla follows (f48); anónimo → la action redirige
              a /signin. En el propio artículo del viewer no se muestra (no te
              sigues a ti mismo). */}
          {!isOwnPost && (
            <FollowButton
              authorId={post.author.id}
              authorUsername={post.author.username}
              authorName={post.author.name}
              initialFollowing={viewerFollowing}
            />
          )}
        </div>
      </footer>
    </article>
  )
}
