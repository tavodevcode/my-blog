import type { DashboardTab } from '@/lib/writer-stats'
import { TransitionLink } from '@/components/ui/transition-link'

// Dash Tabs del Writer Dashboard (frame Vspox, r4I82), mismo dibujo que los
// tabs del repo (f6/f12/f17): label Geist 14 + underline 2px + rule. A
// diferencia de aquellos, Published y Drafts son FUNCIONALES (acceptance:
// operar drafts): links server-rendered por searchParam ?tab=, con counts
// reales. "Archived" queda presentacional muted — post_status no tiene ese
// estado en el esquema (decisión 3 del explore), sin tab fantasma clicable.

export interface DashboardTabsProps {
  active: DashboardTab
  publishedCount: number
  draftsCount: number
}

interface TabLinkProps {
  href: string
  label: string
  active: boolean
}

function TabLink ({ href, label, active }: TabLinkProps) {
  return (
    <TransitionLink
      href={href}
      aria-current={active ? 'page' : undefined}
      className='flex flex-col gap-2 pr-7'
    >
      <span
        className={
          active
            ? 'font-caption text-sm font-semibold text-text-primary'
            : 'font-caption text-sm text-text-muted'
        }
      >
        {label}
      </span>
      <span
        aria-hidden='true'
        className={`h-0.5 w-full ${active ? 'bg-accent-primary' : 'bg-transparent'}`}
      />
    </TransitionLink>
  )
}

export function DashboardTabs ({ active, publishedCount, draftsCount }: DashboardTabsProps) {
  return (
    <nav aria-label='Your stories tabs' className='flex items-end'>
      <TabLink
        href='/dashboard'
        label={`Published (${publishedCount})`}
        active={active === 'published'}
      />
      <TabLink
        href='/dashboard?tab=drafts'
        label={`Drafts (${draftsCount})`}
        active={active === 'drafts'}
      />
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm text-text-muted'>Archived</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-transparent' />
      </div>
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </nav>
  )
}
