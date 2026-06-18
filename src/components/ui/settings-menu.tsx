import { Bell, ChevronRight, KeyRound, LogOut, Mail, UserRound, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/ui/transition-link'
import { signOut } from '@/lib/actions/auth'
import type { SettingsSection } from '@/lib/settings-section'

// Settings Menu del frame VgRWr (B5fgE, w260): ítem [12,16] radius-lg gap 12
// con icono lucide 17 + label Inter 15. Activo: fill accent-secondary,
// icono+texto text-primary 600; inactivos: icono muted, texto secondary.
// Profile y Account son links reales por ?section= (patrón tabs f18);
// Notifications y Newsletter quedan presentacionales muted (sin feature
// detrás, sin links muertos — decisión 1 del explore); Sign out dispara la
// Server Action real de la f8. En mobile (frame tjxYs, f22) el menú es la
// lista de 4 filas bajo la card (Account/Notifications/Newsletter/Sign out,
// padding [14,16], chevron decorativo a la derecha): la fila Profile es
// solo-desktop porque la card de perfil ya está encima.

export interface SettingsMenuProps {
  active: SettingsSection
}

const ITEM_CLASSES = 'flex items-center gap-3 rounded-lg px-4 py-3 max-md:py-3.5'

// Chevron de las filas mobile (tjxYs): afordancia visual del frame, sin
// handler propio (patrón de los chevrons de Authors/Search de la f22A).
function RowChevron () {
  return (
    <ChevronRight
      aria-hidden='true'
      className='ml-auto hidden h-[18px] w-[18px] text-text-muted max-md:block'
    />
  )
}

interface SectionLinkProps {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
  className?: string
}

function SectionLink ({ href, label, icon: Icon, active, className = '' }: SectionLinkProps) {
  if (active) {
    return (
      <TransitionLink href={href} aria-current='page' className={`${ITEM_CLASSES} bg-accent-secondary ${className}`.trim()}>
        <Icon aria-hidden='true' className='h-[17px] w-[17px] text-text-primary' />
        <span className='font-body text-[15px] font-semibold text-text-primary'>{label}</span>
        <RowChevron />
      </TransitionLink>
    )
  }
  return (
    <TransitionLink href={href} className={`${ITEM_CLASSES} ${className}`.trim()}>
      <Icon aria-hidden='true' className='h-[17px] w-[17px] text-text-muted' />
      <span className='font-body text-[15px] text-text-secondary'>{label}</span>
      <RowChevron />
    </TransitionLink>
  )
}

function PresentationalItem ({ label, icon: Icon }: { label: string, icon: LucideIcon }) {
  return (
    <div className={ITEM_CLASSES}>
      <Icon aria-hidden='true' className='h-[17px] w-[17px] text-text-muted' />
      <span className='font-body text-[15px] text-text-secondary'>{label}</span>
      <RowChevron />
    </div>
  )
}

export function SettingsMenu ({ active }: SettingsMenuProps) {
  const t = useTranslations('pages.settings')
  return (
    <nav aria-label={t('menuLabel')} className='flex w-[260px] shrink-0 flex-col gap-1 max-md:w-full'>
      <SectionLink href='/settings' label={t('profile')} icon={UserRound} active={active === 'profile'} className='max-md:hidden' />
      <SectionLink href='/settings?section=account' label={t('account')} icon={KeyRound} active={active === 'account'} />
      <PresentationalItem label={t('notifications')} icon={Bell} />
      <PresentationalItem label={t('newsletter')} icon={Mail} />
      <form action={signOut}>
        <button type='submit' className={`${ITEM_CLASSES} w-full text-left`}>
          <LogOut aria-hidden='true' className='h-[17px] w-[17px] text-text-muted' />
          <span className='font-body text-[15px] text-text-secondary'>{t('signOut')}</span>
          <RowChevron />
        </button>
      </form>
    </nav>
  )
}
