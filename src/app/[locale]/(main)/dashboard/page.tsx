import { Bookmark, Feather, HandHeart } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@/i18n/server-redirect'
import { Button } from '@/components/ui/button'
import { DashboardTabs } from '@/components/ui/dashboard-tabs'
import { StatCard } from '@/components/ui/stat-card'
import { StoryListCard } from '@/components/ui/story-list-card'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getWriterStories } from '@/lib/queries/get-writer-stories'
import { localizedAlternates } from '@/lib/seo/alternates'
import { createClient } from '@/lib/supabase/server'
import { computeWriterStats, parseDashboardTab, storiesForTab } from '@/lib/writer-stats'
import type { DashboardTab } from '@/lib/writer-stats'

// Traductor laxo del namespace states.dashboard (mismo patrón que CardsTranslator):
// las helpers locales lo reciben sin acoplarse a los tipos narrow de next-intl.
interface DashboardTranslator {
  (key: string, values?: Record<string, string | number>): string
}

// Writer Dashboard (feature 18), fiel al frame Vspox: header "Your stories"
// + CTA Write a new story, 3 stat cards, tabs Published/Drafts (?tab=, con
// counts) + Archived presentacional, y la Story List con pill + menú por
// fila. TODOS los números salen de la DB del usuario logueado (decisión 1
// del explore: las cifras del frame — views, read-through, followers — son
// fake y no existen en el esquema; las cards reales son stories published /
// claps received / bookmarks received). Ruta protegida: el middleware (f8)
// redirige a /signin; el redirect de aquí es el cinturón (patrón f10/f17).
// El frame corta tras la lista, pero la ruta vive en (main) y hereda
// Nav + Footer (desviación aceptada, decisión 8). <768px (f22, frame fXa3U):
// header compacto, stat cards en fila, lista única sin tabs y CTA al final.

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.dashboard' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/dashboard'),
  }
}

interface DashboardPageProps {
  searchParams: Promise<{ tab?: string | string[] }>
}

const TAB_EMPTY_KEY: Record<DashboardTab, string> = {
  published: 'emptyPublished',
  drafts: 'emptyDrafts',
  archived: 'emptyArchived',
}

const TAB_SECTION_KEY: Record<DashboardTab, string> = {
  published: 'sectionPublished',
  drafts: 'sectionDrafts',
  archived: 'sectionArchived',
}

// Saludo con el nombre de pila y un dato real (decisión 2: nada de "96
// hours" inventadas; el Σ de claps es del usuario y de la DB). El plural de
// aplausos sale del namespace `cards` (ICU).
function greeting (t: DashboardTranslator, tCards: DashboardTranslator, name: string, claps: number): string {
  const firstName = name.split(/\s+/)[0]
  return t('greeting', { name: firstName, claps: tCards('claps', { count: claps }) })
}

// "en N historias" solo cuando hay dato que contar (decisión 1: la línea
// delta se omite antes que inventarse).
function acrossStories (t: DashboardTranslator, count: number): string | undefined {
  if (count === 0) return undefined
  return t('acrossStories', { count })
}

export default async function DashboardPage ({ searchParams }: DashboardPageProps) {
  const t = await getTranslations('states.dashboard')
  const tCards = await getTranslations('cards')
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  if (profile === null) redirect(localizedPath(await getLocale(), '/signin'))

  const { tab } = await searchParams
  const activeTab = parseDashboardTab(tab)

  const stories = await getWriterStories(supabase)
  const stats = computeWriterStats(stories)
  const rows = storiesForTab(stories, activeTab)
  const emptyLabel = t(TAB_EMPTY_KEY[activeTab])
  const sectionLabel = t(TAB_SECTION_KEY[activeTab])
  // Mobile (fXa3U) no tiene tabs ni el kebab (solo-desktop): la lista única
  // muestra las stories ACTIVAS (published + drafts mezclados); las archivadas
  // se gestionan en desktop, así que no se cuelan en la lista mobile.
  const mobileStories = stories.filter((story) => story.archived_at === null)

  return (
    <main id='main' tabIndex={-1}>
      {/* Mobile (fXa3U): header [24,16,16,16] gap 10, título 32 + saludo 13;
          el CTA del header baja al MD CTA centrado del final. */}
      <header className='flex items-center justify-between px-[120px] pb-8 pt-[52px] max-md:px-4 max-md:pb-4 max-md:pt-6'>
        <div className='flex flex-col gap-2 max-md:gap-2.5'>
          <h1 className='font-heading text-[44px] font-bold leading-[1.15] text-text-primary max-md:text-[32px]'>
            {t('title')}
          </h1>
          <p className='font-body text-[15px] leading-[1.6] text-text-secondary max-md:text-[13px] max-md:leading-[1.5]'>
            {greeting(t, tCards, profile.name, stats.claps)}
          </p>
        </div>
        <Button href='/write' className='h-[42px] w-[186px] px-0 max-md:hidden'>
          {t('writeNewStory')}
        </Button>
      </header>

      <section aria-label={t('yourStats')} className='flex gap-8 px-[120px] pb-8 pt-2 max-md:gap-3 max-md:px-4 max-md:pb-5 max-md:pt-0'>
        <StatCard
          value={stats.published}
          label={t('storiesPublished')}
          delta={t('draftsInProgress', { count: stats.drafts })}
          icon={<Feather aria-hidden='true' className='h-5 w-5' />}
        />
        <StatCard
          value={stats.claps}
          label={t('clapsReceived')}
          delta={acrossStories(t, stats.clappedStories)}
          icon={<HandHeart aria-hidden='true' className='h-5 w-5' />}
        />
        <StatCard
          value={stats.bookmarks}
          label={t('bookmarksReceived')}
          delta={acrossStories(t, stats.bookmarkedStories)}
          icon={<Bookmark aria-hidden='true' className='h-5 w-5' />}
        />
      </section>

      {/* Los tabs son solo desktop: el frame fXa3U no los dibuja (su lista
          mezcla published y drafts). Ocultos con CSS, no desmontados, como
          el featured/tabs del Topic en la f22A. */}
      <div className='px-[120px] max-md:hidden'>
        <DashboardTabs
          active={activeTab}
          publishedCount={stats.published}
          draftsCount={stats.drafts}
          archivedCount={stats.archived}
        />
      </div>

      <section
        aria-label={sectionLabel}
        className='px-[120px] pb-[72px] pt-8 max-md:hidden'
      >
        <StoryListCard stories={rows} emptyLabel={emptyLabel} />
      </section>

      {/* MD List (fXa3U): en mobile la card lista las stories ACTIVAS, con sus
          pills Published/Draft mezcladas, sin tabs (las archivadas se gestionan
          en desktop). */}
      <section aria-label={t('allYourStories')} className='px-4 pb-5 md:hidden'>
        <StoryListCard stories={mobileStories} emptyLabel={t('emptyAll')} />
      </section>

      {/* MD CTA (fXa3U): botón 186w centrado, padding [4,16,28,16]. */}
      <div className='flex justify-center px-4 pb-7 pt-1 md:hidden'>
        <Button href='/write' className='h-[42px] w-[186px] px-0'>
          {t('writeNewStory')}
        </Button>
      </div>
    </main>
  )
}
