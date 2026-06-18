import { useTranslations } from 'next-intl'
import type { FeedTab } from '@/lib/feed-tab'
import { TransitionLink } from '@/components/ui/transition-link'

// Tabs del feed del Home (frame ogQAa, sección KE8wq). Mismo dibujo que el
// resto de tabs del repo (dashboard f46, perfil f12): label Geist 14 +
// underline 2px accent-primary en el activo + rule que rellena. Desde la f49
// son FUNCIONALES: links server-rendered por searchParam ?feed=, en lugar de
// los <span> inertes de la f6. La pestaña "Audio" del frame se elimina (no hay
// modelo de audio). El activo lleva aria-current='page' para a11y.

const TABS: ReadonlyArray<{ tab: FeedTab, href: string, labelKey: 'feedLatest' | 'feedPopular' | 'feedFollowing' }> = [
  { tab: 'latest', href: '/', labelKey: 'feedLatest' },
  { tab: 'popular', href: '/?feed=popular', labelKey: 'feedPopular' },
  { tab: 'following', href: '/?feed=following', labelKey: 'feedFollowing' },
]

interface TabLinkProps {
  href: string
  label: string
  active: boolean
}

function TabLink ({ href, label, active }: TabLinkProps) {
  return (
    <TransitionLink
      href={href}
      // Las tabs navegan a la MISMA ruta (`/`), solo cambia `?feed=`. Sin
      // `scroll={false}` el `router.push` de Next resetea el scroll al tope al
      // cambiar de pestaña (f51); con él se conserva la posición de lectura.
      scroll={false}
      aria-current={active ? 'page' : undefined}
      className='flex flex-col gap-2 pr-7 max-md:pr-5'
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

export function FeedTabs ({ active }: { active: FeedTab }) {
  const t = useTranslations('tabs')
  return (
    <nav aria-label={t('feedLabel')} className='flex items-end'>
      {TABS.map(({ tab, href, labelKey }) => (
        <TabLink key={tab} href={href} label={t(labelKey)} active={active === tab} />
      ))}
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </nav>
  )
}
