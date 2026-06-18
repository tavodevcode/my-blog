import { ArrowLeft } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/ui/transition-link'

// Back Row de las pantallas de reset (BBocL/c7b1zI): arrow-left 14
// accent-primary + "Volver a iniciar sesión" Inter 14/500 accent-primary, gap 6.

export function AuthBackLink () {
  const t = useTranslations('pages.auth')
  return (
    <TransitionLink
      href='/signin'
      className='flex items-center gap-1.5 font-body text-sm font-medium text-accent-text'
    >
      <ArrowLeft aria-hidden='true' className='h-3.5 w-3.5' />
      {t('backToSignIn')}
    </TransitionLink>
  )
}
