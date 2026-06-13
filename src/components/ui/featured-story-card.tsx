import Image from 'next/image'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { TagPill } from '@/components/ui/tag-pill'
import { formatPostDate } from '@/lib/format-date'
import { readingTimeLabel } from '@/lib/reading-time'
import type { PostCardPost } from '@/components/ui/post-card'

// Featured Card compartido por Home (frame ogQAa, card OCTnb) y Topic Page
// (frame G1iXn, sección k1LSc): imagen 560×414 izquierda + contenido con
// pills ("Featured" accent-primary + topic), título Playfair 36/1.18,
// excerpt Inter 16, meta avatar 32 y "Read the story". La f6 lo dejó inline
// en la Home; la f13 lo extrae aquí SIN duplicar. El pill del topic enlaza a
// /topic/[slug] (f13); el pill "Featured" no es link. Componente puro: la
// section wrapper (padding propio de cada frame) la pone cada page.
// <768px (M Featured de rqTYe, f21): 1 columna — imagen 200h arriba,
// contenido debajo; el frame mobile cierra la card en la meta (sin CTA).

export interface FeaturedStoryCardProps {
  post: PostCardPost
}

export function FeaturedStoryCard ({ post }: FeaturedStoryCardProps) {
  const topic = post.topics[0]
  const reading = readingTimeLabel(post.content)
  const meta = post.published_at === null
    ? reading
    : `${formatPostDate(post.published_at)} · ${reading}`

  return (
    <article className='flex overflow-hidden rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply shadow-featured max-md:flex-col'>
      <div className='relative h-[414px] w-[560px] shrink-0 bg-surface-secondary max-md:h-[200px] max-md:w-full'>
        {post.cover_image !== null && (
          <Image
            src={post.cover_image}
            alt=''
            fill
            sizes='(max-width: 768px) 100vw, 560px'
            className='object-cover'
          />
        )}
      </div>

      <div className='flex flex-1 flex-col justify-center gap-4 px-12 py-10 max-md:gap-3 max-md:px-5 max-md:py-6'>
        <div className='flex items-center gap-2.5'>
          <TagPill tone='featured'>Featured</TagPill>
          {topic !== undefined && (
            <TagPill href={`/topic/${topic.slug}`}>{topic.name}</TagPill>
          )}
        </div>

        <h2 className='font-heading text-4xl font-bold leading-[1.18] text-text-primary max-md:text-[26px]'>
          {post.title}
        </h2>

        {post.excerpt !== null && (
          <p className='font-body text-base leading-[1.6] text-text-secondary max-md:text-[15px]'>
            {post.excerpt}
          </p>
        )}

        <div className='flex items-center gap-2.5'>
          {post.author.avatar_url !== null && (
            <Avatar src={post.author.avatar_url} alt='' size={32} />
          )}
          <span className='font-caption text-[13px] font-medium text-text-primary'>
            {post.author.name}
          </span>
          <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
          <span className='font-caption text-[13px] text-text-muted'>{meta}</span>
        </div>

        <div className='pt-2 max-md:hidden'>
          <Button variant='secondary' href={`/post/${post.slug}`}>Read the story</Button>
        </div>
      </div>
    </article>
  )
}
