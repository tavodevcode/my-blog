'use client'

import { Bookmark, Feather, House, Search, UserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { CrayonCircle } from '@/components/ui/crayon-circle'
import { TransitionLink } from '@/components/ui/transition-link'
import { WavyRule } from '@/components/ui/wavy-rule'
import { usePathname } from '@/i18n/navigation'
import type { LucideIcon } from 'lucide-react'

// Tab Bar fiel a ggg9M (frame Mobile Components GjCKZ): barra inferior FIJA
// solo <768px (md:hidden), fill surface-card con regla wavy superior,
// padding [12,32,22,32] (extra bottom = safe area del diseño). 5 items:
// house / search / botón central Write (círculo crayon 46 con pluma) /
// bookmark / user-round. El item activo según la ruta va en accent-primary;
// el resto en text-muted. Las rutas protegidas (/write, /library, /settings)
// redirigen a /signin sin sesión vía middleware (f8), así que el TabBar no
// necesita conocer la sesión.

interface TabItem {
  /** Clave i18n del label (aria-label) dentro del namespace `tabBar`. */
  labelKey: 'home' | 'search' | 'library' | 'profile'
  href: string
  icon: LucideIcon
  /** Prefijos extra que también activan el item (f22: los frames Mobile/*
      marcan user-round activo en el Author Profile, no solo en /settings). */
  activePrefixes?: readonly string[]
}

const LEFT_TABS: readonly TabItem[] = [
  { labelKey: 'home', href: '/', icon: House },
  { labelKey: 'search', href: '/search', icon: Search },
]

const RIGHT_TABS: readonly TabItem[] = [
  { labelKey: 'library', href: '/library', icon: Bookmark },
  { labelKey: 'profile', href: '/settings', icon: UserRound, activePrefixes: ['/author/'] },
]

function isActive (pathname: string, item: TabItem) {
  if (item.href === '/') return pathname === '/'
  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return true
  return (item.activePrefixes ?? []).some((prefix) => pathname.startsWith(prefix))
}

function TabLink ({ item, active, label }: { item: TabItem, active: boolean, label: string }) {
  const Icon = item.icon
  return (
    <TransitionLink
      href={item.href}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={`flex ${active ? 'text-accent-text' : 'text-text-muted'}`}
    >
      <Icon aria-hidden='true' className='h-[23px] w-[23px]' />
    </TransitionLink>
  )
}

export function TabBar () {
  const t = useTranslations('tabBar')
  const pathname = usePathname()

  return (
    <nav
      aria-label={t('label')}
      className='fixed inset-x-0 bottom-0 z-20 flex items-center justify-between bg-surface-card px-8 pb-[22px] pt-3 md:hidden'
    >
      <WavyRule position='top' />
      {LEFT_TABS.map((item) => (
        <TabLink key={item.href} item={item} active={isActive(pathname, item)} label={t(item.labelKey)} />
      ))}
      <TransitionLink
        href='/write'
        aria-label={t('write')}
        className='relative flex h-[46px] w-[46px] items-center justify-center rounded-full shadow-crayon'
      >
        <CrayonCircle />
        <Feather aria-hidden='true' className='relative h-5 w-5 text-text-inverse' />
      </TransitionLink>
      {RIGHT_TABS.map((item) => (
        <TabLink key={item.href} item={item} active={isActive(pathname, item)} label={t(item.labelKey)} />
      ))}
    </nav>
  )
}
