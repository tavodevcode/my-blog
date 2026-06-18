import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'

// Estado honesto de /new-password cuando no hay sesión de recovery (visita
// directa, link caducado o ya usado). No existe frame en el .pen para este
// estado: copy sobrio con los estilos de las pantallas auth y un CTA real
// de vuelta a /reset-password (decisión documentada en
// progress/impl_auth_reset_password.md).

export function RecoveryLinkExpired () {
  const t = useTranslations('pages.auth')
  return (
    <div className='flex w-[360px] flex-col items-center gap-5 text-center max-md:w-full'>
      <p className='font-body text-sm text-text-secondary'>
        {t('recoveryExpiredBody')}
      </p>
      <Button href='/reset-password' className='h-[42px] w-[360px] max-md:w-full'>
        {t('recoveryRequestNew')}
      </Button>
    </div>
  )
}
