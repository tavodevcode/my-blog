import { Feather, Mail, Sparkle, Sparkles, UserPlus, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { FeaturedStoryCard } from '@/components/ui/featured-story-card'
import { FeedGrid } from '@/components/ui/feed-grid'
import { FeedTabs } from '@/components/ui/feed-tabs'
import { NewsletterForm } from '@/components/ui/newsletter-form'
import { parseFeedTab } from '@/lib/feed-tab'
import { localizedAlternates } from '@/lib/seo/alternates'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getFeaturedPosts } from '@/lib/queries/get-featured-posts'
import { getFeedPosts } from '@/lib/queries/get-feed-posts'
import { getFollowingFeedPosts } from '@/lib/queries/get-following-feed-posts'
import { getPopularPosts } from '@/lib/queries/get-popular-posts'
import { createClient } from '@/lib/supabase/server'
import type { FeaturedPost } from '@/lib/queries/get-featured-posts'
import type { PostCardPost } from '@/components/ui/post-card'

// Home Feed fiel al frame ogQAa del .pen: Hero (yKEKm) + Featured (rGUkQ)
// + Feed (N2N2N) + Newsletter (eqcW9). El Nav y el Footer los pone el
// layout del grupo (main) (f3). Estructura exacta del diseño en
// progress/explore_home_feed.md.

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.home' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/'),
  }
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
  const t = useTranslations('home')
  return (
    <section
      aria-label={t('welcome')}
      className='flex items-center justify-center gap-6 px-16 pb-12 pt-[72px] max-md:px-4 max-md:pb-7 max-md:pt-8'
    >
      <HeroIllustration src='/images/generated-1781130702708.png' rotationClass='-rotate-2' />

      <div className='flex w-[620px] flex-col items-center gap-6 text-center max-md:w-full max-md:gap-4'>
        <span className='inline-flex items-center gap-2 rounded-full bg-accent-secondary px-4 py-1.5'>
          <Sparkles aria-hidden='true' className='h-3.5 w-3.5 text-text-primary' />
          <span className='font-caption text-xs font-medium text-text-primary'>
            {t('newStoriesBadge')}
          </span>
        </span>

        <h1 className='font-heading text-[58px] font-bold leading-[1.12] text-text-primary max-md:text-[34px] max-md:leading-[1.15]'>
          {t('heroTitle')}
        </h1>

        <p className='w-[480px] font-body text-[17px] leading-[1.6] text-text-secondary max-md:w-full max-md:max-w-[300px] max-md:text-sm'>
          {t('heroSubtitle')}
        </p>

        <div className='flex items-center gap-3.5 max-md:gap-3'>
          {/* Ancla honesta al feed (#latest): "leer" empieza en las stories */}
          <Button href='#latest'>{t('startReading')}</Button>
          <Button variant='secondary' href='/signup'>{t('becomeWriter')}</Button>
        </div>

        {/* El frame mobile cierra el hero en las acciones: caption solo desktop */}
        <p className='flex items-center gap-2 font-caption text-[13px] text-text-muted max-md:hidden'>
          <Feather aria-hidden='true' className='h-3.5 w-3.5 text-accent-primary' />
          {t('heroStats')}
        </p>
      </div>

      <HeroIllustration src='/images/generated-1781130700460.png' rotationClass='rotate-2' />
    </section>
  )
}

// La card vive en FeaturedStoryCard (extraída en la f13 para compartirla
// con /topic/[slug]); aquí solo queda la section wrapper del frame Home.
function FeaturedSection ({ post }: { post: FeaturedPost }) {
  const t = useTranslations('home')
  return (
    <section aria-label={t('featuredStory')} className='px-[120px] pb-16 pt-6 max-md:px-4 max-md:pb-7 max-md:pt-0'>
      <FeaturedStoryCard post={post} priority />
    </section>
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
  const t = useTranslations('newsletter')
  return (
    <section aria-label={t('label')} className='px-[120px] pb-20 max-md:hidden'>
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
              {t('kicker')}
            </span>
          </span>

          <h2 className='font-heading text-[32px] font-bold text-text-primary'>
            {t('title')}
          </h2>

          <p className='w-[460px] font-body text-[15px] leading-[1.6] text-text-secondary'>
            {t('description')}
          </p>

          <NewsletterForm />

          <p className='font-caption text-xs text-text-muted'>
            {t('footnote')}
          </p>
        </div>

        <MailPlate src='/images/generated-1781133765031.png' rotationClass='rotate-2' />
      </div>
    </section>
  )
}

// El feed cambia según el tab (?feed=, f49): Latest por fecha, Popular por
// claps, Following por autores seguidos. Following requiere sesión: anon →
// prompt de sign-in; logueado sin posts de seguidos → empty state. Devuelve la
// lista de cards ya resuelta + un estado vacío opcional (cuando no hay nada que
// mostrar, p. ej. Following sin follows). El viewerId resuelve el feed Following.
async function resolveFeed (
  supabase: Awaited<ReturnType<typeof createClient>>,
  tab: ReturnType<typeof parseFeedTab>,
  viewerId: string | null
): Promise<{ posts: PostCardPost[], emptyState?: { variant: 'anon' | 'no-follows' } }> {
  if (tab === 'popular') {
    return { posts: await getPopularPosts(supabase) }
  }
  if (tab === 'following') {
    if (viewerId === null) return { posts: [], emptyState: { variant: 'anon' } }
    const posts = await getFollowingFeedPosts(supabase, viewerId)
    return posts.length === 0
      ? { posts: [], emptyState: { variant: 'no-follows' } }
      : { posts }
  }
  return { posts: await getFeedPosts(supabase) }
}

// Estado vacío de Following, fiel al EMPTY — FOLLOWING FEED del frame System
// States (R13FeO, reusa EmptyState): anon invita a iniciar sesión, el logueado
// sin follows a descubrir autores. Copy distinto, mismo lenguaje visual.
function FollowingEmptyState ({ variant }: { variant: 'anon' | 'no-follows' }) {
  const t = useTranslations('home')
  if (variant === 'anon') {
    return (
      <EmptyState
        icon={Users}
        title={t('followingAnonTitle')}
        description={t('followingAnonDescription')}
      >
        <Button href='/signin'>{t('signIn')}</Button>
      </EmptyState>
    )
  }
  return (
    <EmptyState
      icon={UserPlus}
      title={t('followingEmptyTitle')}
      description={t('followingEmptyDescription')}
    >
      <Button variant='secondary' href='/authors'>{t('findWriters')}</Button>
    </EmptyState>
  )
}

interface HomePageProps {
  searchParams: Promise<{ feed?: string | string[] }>
}

export default async function HomePage ({ searchParams }: HomePageProps) {
  const t = await getTranslations('home')
  const supabase = await createClient()
  const { feed } = await searchParams
  const activeTab = parseFeedTab(feed)

  const { data: { user } } = await supabase.auth.getUser()
  const viewerId = user?.id ?? null

  const [featuredPosts, feedResult] = await Promise.all([
    getFeaturedPosts(supabase, 1),
    resolveFeed(supabase, activeTab, viewerId),
  ])
  const featured = featuredPosts[0]
  // El destacado puede ser también uno de los posts del feed: lo excluimos de
  // la grid de abajo para no repetir la story y, de paso, para que su
  // `view-transition-name` (post-cover/title-<slug>, f25) sea único en el
  // documento — un mismo nombre en dos elementos abortaría el morfeo.
  const feedPosts = featured === undefined
    ? feedResult.posts
    : feedResult.posts.filter((post) => post.slug !== featured.slug)
  // Batch único por los posts visibles (f11): el bookmark de cada card.
  const bookmarkedPostIds = await getBookmarkedPostIds(
    supabase,
    feedPosts.map((post) => post.id)
  )

  return (
    <main id='main' tabIndex={-1}>
      <Hero />
      {featured !== undefined && <FeaturedSection post={featured} />}
      <section id='latest' aria-label={t('stories')} className='flex flex-col gap-9 px-[120px] pb-[72px] max-md:gap-6 max-md:px-4 max-md:pb-7'>
        <FeedTabs active={activeTab} />
        {feedResult.emptyState === undefined
          ? <FeedGrid posts={feedPosts} bookmarkedPostIds={bookmarkedPostIds} />
          : <FollowingEmptyState variant={feedResult.emptyState.variant} />}
      </section>
      <NewsletterSection />
    </main>
  )
}
