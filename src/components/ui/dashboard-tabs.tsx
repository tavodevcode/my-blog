import type { DashboardTab } from '@/lib/writer-stats'
import { TransitionLink } from '@/components/ui/transition-link'

// Dash Tabs del Writer Dashboard (frame Vspox, r4I82), mismo dibujo que los
// tabs del repo (f6/f12/f17): label Geist 14 + underline 2px + rule. Published,
// Drafts y Archived son FUNCIONALES: links server-rendered por searchParam
// ?tab=, con counts reales. Desde la f46 (dashboard_archive) Archived dejó de
// ser un tab muerto — ya existe el modelo archived_at en posts.

export interface DashboardTabsProps {
  active: DashboardTab
  publishedCount: number
  draftsCount: number
  archivedCount: number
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
      // Las tabs navegan a la MISMA ruta (`/dashboard`), solo cambia `?tab=`.
      // Sin `scroll={false}` el `router.push` de Next resetea el scroll al tope
      // al cambiar de pestaña (f51); con él se conserva la posición.
      scroll={false}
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

export function DashboardTabs ({ active, publishedCount, draftsCount, archivedCount }: DashboardTabsProps) {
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
      <TabLink
        href='/dashboard?tab=archived'
        label={`Archived (${archivedCount})`}
        active={active === 'archived'}
      />
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </nav>
  )
}
