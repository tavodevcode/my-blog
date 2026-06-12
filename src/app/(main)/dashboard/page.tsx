import { Bookmark, Feather, HandHeart } from 'lucide-react'
import { redirect } from 'next/navigation'
import { Fragment } from 'react'
import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { DashboardTabs } from '@/components/ui/dashboard-tabs'
import { StatCard } from '@/components/ui/stat-card'
import { StoryRow } from '@/components/ui/story-row'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getWriterStories } from '@/lib/queries/get-writer-stories'
import { createClient } from '@/lib/supabase/server'
import { computeWriterStats, parseDashboardTab, storiesForTab } from '@/lib/writer-stats'

// Writer Dashboard (feature 18), fiel al frame Vspox: header "Your stories"
// + CTA Write a new story, 3 stat cards, tabs Published/Drafts (?tab=, con
// counts) + Archived presentacional, y la Story List con pill + menú por
// fila. TODOS los números salen de la DB del usuario logueado (decisión 1
// del explore: las cifras del frame — views, read-through, followers — son
// fake y no existen en el esquema; las cards reales son stories published /
// claps received / bookmarks received). Ruta protegida: el middleware (f8)
// redirige a /signin; el redirect de aquí es el cinturón (patrón f10/f17).
// El frame corta tras la lista, pero la ruta vive en (main) y hereda
// Nav + Footer (desviación aceptada, decisión 8).

export const metadata: Metadata = {
  title: 'Your stories — gusblog',
  description: 'Your published stories, drafts in progress, and how readers respond.',
}

interface DashboardPageProps {
  searchParams: Promise<{ tab?: string | string[] }>
}

function pluralize (count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`
}

// Saludo con el nombre de pila y un dato real (decisión 2: nada de "96
// hours" inventadas; el Σ de claps es del usuario y de la DB).
function greeting (name: string, claps: number): string {
  const firstName = name.split(/\s+/)[0]
  return `Hello ${firstName} — your words have ${pluralize(claps, 'clap')} and counting.`
}

// "across N stories" solo cuando hay dato que contar (decisión 1: la línea
// delta se omite antes que inventarse).
function acrossStories (count: number): string | undefined {
  if (count === 0) return undefined
  return count === 1 ? 'across 1 story' : `across ${count} stories`
}

export default async function DashboardPage ({ searchParams }: DashboardPageProps) {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  if (profile === null) redirect('/signin')

  const { tab } = await searchParams
  const activeTab = parseDashboardTab(tab)

  const stories = await getWriterStories(supabase)
  const stats = computeWriterStats(stories)
  const rows = storiesForTab(stories, activeTab)
  const emptyLabel = activeTab === 'published' ? 'No published stories yet.' : 'No drafts yet.'

  return (
    <main>
      <header className='flex items-center justify-between px-[120px] pb-8 pt-[52px]'>
        <div className='flex flex-col gap-2'>
          <h1 className='font-heading text-[44px] font-bold leading-[1.15] text-text-primary'>
            Your stories
          </h1>
          <p className='font-body text-[15px] leading-[1.6] text-text-secondary'>
            {greeting(profile.name, stats.claps)}
          </p>
        </div>
        <Button href='/write' className='h-[42px] w-[186px] px-0'>
          Write a new story
        </Button>
      </header>

      <section aria-label='Your stats' className='flex gap-8 px-[120px] pb-8 pt-2'>
        <StatCard
          value={stats.published}
          label='stories published'
          delta={pluralize(stats.drafts, 'draft') + ' in progress'}
          icon={<Feather aria-hidden='true' className='h-5 w-5' />}
        />
        <StatCard
          value={stats.claps}
          label='claps received'
          delta={acrossStories(stats.clappedStories)}
          icon={<HandHeart aria-hidden='true' className='h-5 w-5' />}
        />
        <StatCard
          value={stats.bookmarks}
          label='bookmarks received'
          delta={acrossStories(stats.bookmarkedStories)}
          icon={<Bookmark aria-hidden='true' className='h-5 w-5' />}
        />
      </section>

      <div className='px-[120px]'>
        <DashboardTabs
          active={activeTab}
          publishedCount={stats.published}
          draftsCount={stats.drafts}
        />
      </div>

      <section
        aria-label={activeTab === 'published' ? 'Published stories' : 'Draft stories'}
        className='px-[120px] pb-[72px] pt-8'
      >
        <div className='rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply py-2 shadow-featured'>
          {rows.length === 0
            ? (
              <p className='px-7 py-[18px] font-caption text-[13px] text-text-muted'>
                {emptyLabel}
              </p>
              )
            : (
              <ul className='flex flex-col'>
                {rows.map((story, index) => (
                  <Fragment key={story.id}>
                    {index > 0 && (
                      <li role='presentation' aria-hidden='true' className='px-7'>
                        <span className='block h-px bg-border-subtle' />
                      </li>
                    )}
                    <StoryRow story={story} />
                  </Fragment>
                ))}
              </ul>
              )}
        </div>
      </section>
    </main>
  )
}
