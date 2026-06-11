import { Feather, Mail, Sparkle, Sparkles } from 'lucide-react'
import Image from 'next/image'
import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { FeedGrid } from '@/components/ui/feed-grid'
import { NewsletterForm } from '@/components/ui/newsletter-form'
import { TagPill } from '@/components/ui/tag-pill'
import { Avatar } from '@/components/ui/avatar'
import { formatPostDate } from '@/lib/format-date'
import { readingTimeLabel } from '@/lib/reading-time'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getFeaturedPosts } from '@/lib/queries/get-featured-posts'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import { createClient } from '@/lib/supabase/server'
import type { FeaturedPost } from '@/lib/queries/get-featured-posts'

// Home Feed fiel al frame ogQAa del .pen: Hero (yKEKm) + Featured (rGUkQ)
// + Feed (N2N2N) + Newsletter (eqcW9). El Nav y el Footer los pone el
// layout del grupo (main) (f3). Estructura exacta del diseño en
// progress/explore_home_feed.md.

export const metadata: Metadata = {
  title: 'gusblog — Stories worth slowing down for',
  description:
    'A quiet corner of the internet where writers share essays, field notes and small wonders.',
}

// Illustration Left/Right del Hero: 220×260, rotación ±2°, radius-xl y
// combo crayon (stroke 1.5 + sombra offset 2,3), como los botones.
function HeroIllustration ({ src, rotationClass }: { src: string, rotationClass: string }) {
  return (
    <div
      className={`relative h-[260px] w-[220px] shrink-0 overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon ${rotationClass}`}
    >
      <Image src={src} alt='' fill sizes='220px' className='object-cover' />
    </div>
  )
}

function Hero () {
  return (
    <section
      aria-label='Welcome'
      className='flex items-center justify-center gap-6 px-16 pb-12 pt-[72px]'
    >
      <HeroIllustration src='/images/generated-1781130702708.png' rotationClass='-rotate-2' />

      <div className='flex w-[620px] flex-col items-center gap-6 text-center'>
        <span className='inline-flex items-center gap-2 rounded-full bg-accent-secondary px-4 py-1.5'>
          <Sparkles aria-hidden='true' className='h-3.5 w-3.5 text-text-primary' />
          <span className='font-caption text-xs font-medium text-text-primary'>
            New stories every morning
          </span>
        </span>

        <h1 className='font-heading text-[58px] font-bold leading-[1.12] text-text-primary'>
          Stories worth slowing down for
        </h1>

        <p className='w-[480px] font-body text-[17px] leading-[1.6] text-text-secondary'>
          A quiet corner of the internet where writers share essays, field notes and small
          wonders.
        </p>

        <div className='flex items-center gap-3.5'>
          {/* Ancla honesta al feed (#latest): "leer" empieza en las stories */}
          <Button href='#latest'>Start reading</Button>
          <Button variant='secondary' href='/signup'>Become a writer</Button>
        </div>

        <p className='flex items-center gap-2 font-caption text-[13px] text-text-muted'>
          <Feather aria-hidden='true' className='h-3.5 w-3.5 text-accent-primary' />
          2,400 writers · 18k weekly readers
        </p>
      </div>

      <HeroIllustration src='/images/generated-1781130700460.png' rotationClass='rotate-2' />
    </section>
  )
}

function FeaturedSection ({ post }: { post: FeaturedPost }) {
  const topic = post.topics[0]
  const reading = readingTimeLabel(post.content)
  const meta = post.published_at === null
    ? reading
    : `${formatPostDate(post.published_at)} · ${reading}`

  return (
    <section aria-label='Featured story' className='px-[120px] pb-16 pt-6'>
      <article className='flex overflow-hidden rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply shadow-featured'>
        <div className='relative h-[414px] w-[560px] shrink-0 bg-surface-secondary'>
          {post.cover_image !== null && (
            <Image src={post.cover_image} alt='' fill sizes='560px' className='object-cover' />
          )}
        </div>

        <div className='flex flex-1 flex-col justify-center gap-4 px-12 py-10'>
          <div className='flex items-center gap-2.5'>
            <TagPill tone='featured'>Featured</TagPill>
            {topic !== undefined && <TagPill>{topic.name}</TagPill>}
          </div>

          <h2 className='font-heading text-4xl font-bold leading-[1.18] text-text-primary'>
            {post.title}
          </h2>

          {post.excerpt !== null && (
            <p className='font-body text-base leading-[1.6] text-text-secondary'>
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

          <div className='pt-2'>
            <Button variant='secondary' href={`/post/${post.slug}`}>Read the story</Button>
          </div>
        </div>
      </article>
    </section>
  )
}

// Tabs KE8wq: presentacionales en la f6 — "Latest" es el único tab real (el
// feed de abajo). El resto se renderiza como texto plano, sin botones que no
// hacen nada (decisión registrada en progress/explore_home_feed.md).
const INACTIVE_TABS = ['Popular', 'Following', 'Audio'] as const

function FeedTabs () {
  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm font-semibold text-text-primary'>Latest</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-accent-primary' />
      </div>
      {INACTIVE_TABS.map((label) => (
        <div key={label} className='flex flex-col gap-2 pr-7'>
          <span className='font-caption text-sm text-text-muted'>{label}</span>
          <span aria-hidden='true' className='h-0.5 w-full bg-transparent' />
        </div>
      ))}
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </div>
  )
}

const SPARKLE_MARKS = [
  'left-[70px] top-[36px] h-4 w-4',
  'left-[1115px] top-[52px] h-[18px] w-[18px] rotate-[15deg]',
  'left-[150px] top-[250px] h-[13px] w-[13px] rotate-[30deg]',
  'left-[1052px] top-[238px] h-[15px] w-[15px] -rotate-[20deg]',
] as const

// Mail Plate Left/Right del Newsletter Card: 200×215, rotación ±2°, crayon.
function MailPlate ({ src, rotationClass }: { src: string, rotationClass: string }) {
  return (
    <div
      className={`relative h-[215px] w-[200px] shrink-0 overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon ${rotationClass}`}
    >
      <Image src={src} alt='' fill sizes='200px' className='object-cover' />
    </div>
  )
}

function NewsletterSection () {
  return (
    <section aria-label='Newsletter' className='px-[120px] pb-20'>
      <div className='relative flex items-center gap-11 rounded-xl border-[1.5px] border-crayon bg-accent-secondary bg-[url(/images/paper-grain.png)] bg-blend-multiply px-14 py-11 shadow-crayon'>
        {SPARKLE_MARKS.map((positionClass) => (
          <Sparkle
            key={positionClass}
            aria-hidden='true'
            className={`pointer-events-none absolute text-accent-primary ${positionClass}`}
          />
        ))}

        <MailPlate src='/images/generated-1781133764458.png' rotationClass='-rotate-2' />

        <div className='flex flex-1 flex-col items-center gap-4 text-center'>
          <span className='inline-flex items-center gap-2 rounded-full bg-surface-card px-4 py-1.5'>
            <Mail aria-hidden='true' className='h-[13px] w-[13px] text-accent-primary' />
            <span className='font-caption text-[11px] font-semibold tracking-[1.2px] text-text-primary'>
              THE SUNDAY LETTER
            </span>
          </span>

          <h2 className='font-heading text-[32px] font-bold text-text-primary'>
            One good story, every Sunday
          </h2>

          <p className='w-[460px] font-body text-[15px] leading-[1.6] text-text-secondary'>
            Our editors pick the week&apos;s most quietly brilliant piece and send it with
            their notes. No noise, ever.
          </p>

          <NewsletterForm />

          <p className='font-caption text-xs text-text-muted'>
            Join 18,000 readers · one email a week · unsubscribe anytime
          </p>
        </div>

        <MailPlate src='/images/generated-1781133765031.png' rotationClass='rotate-2' />
      </div>
    </section>
  )
}

export default async function HomePage () {
  const supabase = await createClient()
  const [featuredPosts, feedPosts] = await Promise.all([
    getFeaturedPosts(supabase, 1),
    getFeedPosts(supabase),
  ])
  const featured = featuredPosts[0]
  // Batch único por los posts visibles (f11): el bookmark de cada card.
  const bookmarkedPostIds = await getBookmarkedPostIds(
    supabase,
    feedPosts.map((post) => post.id)
  )

  return (
    <main>
      <Hero />
      {featured !== undefined && <FeaturedSection post={featured} />}
      <section id='latest' aria-label='Latest stories' className='flex flex-col gap-9 px-[120px] pb-[72px]'>
        <FeedTabs />
        <FeedGrid posts={feedPosts} bookmarkedPostIds={bookmarkedPostIds} />
      </section>
      <NewsletterSection />
    </main>
  )
}
