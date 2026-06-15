import { Feather, Mail, Sparkle, Sparkles } from 'lucide-react'
import Image from 'next/image'
import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { FeaturedStoryCard } from '@/components/ui/featured-story-card'
import { FeedGrid } from '@/components/ui/feed-grid'
import { NewsletterForm } from '@/components/ui/newsletter-form'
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
// combo crayon (stroke 1.5 + sombra offset 2,3), como los botones. El frame
// mobile (rqTYe) no las lleva: hero de 1 columna sin ilustraciones <768px.
function HeroIllustration ({ src, rotationClass }: { src: string, rotationClass: string }) {
  return (
    <div
      className={`relative h-[260px] w-[220px] shrink-0 overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon max-md:hidden ${rotationClass}`}
    >
      <Image src={src} alt='' fill sizes='220px' className='object-cover' />
    </div>
  )
}

// Mobile (M Hero de rqTYe): 1 columna centrada, padding [32,16,28,16],
// gap 16, título 34/1.15 y sub 14/1.6 a 300 de ancho.
function Hero () {
  return (
    <section
      aria-label='Welcome'
      className='flex items-center justify-center gap-6 px-16 pb-12 pt-[72px] max-md:px-4 max-md:pb-7 max-md:pt-8'
    >
      <HeroIllustration src='/images/generated-1781130702708.png' rotationClass='-rotate-2' />

      <div className='flex w-[620px] flex-col items-center gap-6 text-center max-md:w-full max-md:gap-4'>
        <span className='inline-flex items-center gap-2 rounded-full bg-accent-secondary px-4 py-1.5'>
          <Sparkles aria-hidden='true' className='h-3.5 w-3.5 text-text-primary' />
          <span className='font-caption text-xs font-medium text-text-primary'>
            New stories every morning
          </span>
        </span>

        <h1 className='font-heading text-[58px] font-bold leading-[1.12] text-text-primary max-md:text-[34px] max-md:leading-[1.15]'>
          Stories worth slowing down for
        </h1>

        <p className='w-[480px] font-body text-[17px] leading-[1.6] text-text-secondary max-md:w-full max-md:max-w-[300px] max-md:text-sm'>
          A quiet corner of the internet where writers share essays, field notes and small
          wonders.
        </p>

        <div className='flex items-center gap-3.5 max-md:gap-3'>
          {/* Ancla honesta al feed (#latest): "leer" empieza en las stories */}
          <Button href='#latest'>Start reading</Button>
          <Button variant='secondary' href='/signup'>Become a writer</Button>
        </div>

        {/* El frame mobile cierra el hero en las acciones: caption solo desktop */}
        <p className='flex items-center gap-2 font-caption text-[13px] text-text-muted max-md:hidden'>
          <Feather aria-hidden='true' className='h-3.5 w-3.5 text-accent-primary' />
          2,400 writers · 18k weekly readers
        </p>
      </div>

      <HeroIllustration src='/images/generated-1781130700460.png' rotationClass='rotate-2' />
    </section>
  )
}

// La card vive en FeaturedStoryCard (extraída en la f13 para compartirla
// con /topic/[slug]); aquí solo queda la section wrapper del frame Home.
function FeaturedSection ({ post }: { post: FeaturedPost }) {
  return (
    <section aria-label='Featured story' className='px-[120px] pb-16 pt-6 max-md:px-4 max-md:pb-7 max-md:pt-0'>
      <FeaturedStoryCard post={post} priority />
    </section>
  )
}

// Tabs KE8wq: presentacionales en la f6 — "Latest" es el único tab real (el
// feed de abajo). El resto se renderiza como texto plano, sin botones que no
// hacen nada (decisión registrada en progress/explore_home_feed.md).
// El frame mobile (M Tabs de rqTYe) solo trae Latest/Popular/Following:
// Audio queda oculto <768px.
const INACTIVE_TABS = ['Popular', 'Following', 'Audio'] as const

function FeedTabs () {
  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7 max-md:pr-5'>
        <span className='font-caption text-sm font-semibold text-text-primary'>Latest</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-accent-primary' />
      </div>
      {INACTIVE_TABS.map((label) => (
        <div
          key={label}
          className={`flex flex-col gap-2 pr-7 max-md:pr-5 ${label === 'Audio' ? 'max-md:hidden' : ''}`.trim()}
        >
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

// El frame mobile (rqTYe) cierra la Home en el feed + TabBar: la newsletter
// es solo desktop (max-md:hidden), igual que el footer.
function NewsletterSection () {
  return (
    <section aria-label='Newsletter' className='px-[120px] pb-20 max-md:hidden'>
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
  // El destacado puede ser también uno de los más recientes del feed: lo
  // excluimos de la grid de abajo para no repetir la story y, de paso, para
  // que su `view-transition-name` (post-cover/title-<slug>, f25) sea único en
  // el documento — un mismo nombre en dos elementos abortaría el morfeo.
  const feedWithoutFeatured = featured === undefined
    ? feedPosts
    : feedPosts.filter((post) => post.slug !== featured.slug)
  // Batch único por los posts visibles (f11): el bookmark de cada card.
  const bookmarkedPostIds = await getBookmarkedPostIds(
    supabase,
    feedWithoutFeatured.map((post) => post.id)
  )

  return (
    <main id='main' tabIndex={-1}>
      <Hero />
      {featured !== undefined && <FeaturedSection post={featured} />}
      <section id='latest' aria-label='Latest stories' className='flex flex-col gap-9 px-[120px] pb-[72px] max-md:gap-6 max-md:px-4 max-md:pb-7'>
        <FeedTabs />
        <FeedGrid posts={feedWithoutFeatured} bookmarkedPostIds={bookmarkedPostIds} />
      </section>
      <NewsletterSection />
    </main>
  )
}
