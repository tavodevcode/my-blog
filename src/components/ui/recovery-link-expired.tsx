import { Button } from '@/components/ui/button'

// Estado honesto de /new-password cuando no hay sesión de recovery (visita
// directa, link caducado o ya usado). No existe frame en el .pen para este
// estado: copy sobrio con los estilos de las pantallas auth y un CTA real
// de vuelta a /reset-password (decisión documentada en
// progress/impl_auth_reset_password.md).

export function RecoveryLinkExpired () {
  return (
    <div className='flex w-[360px] flex-col items-center gap-5 text-center max-md:w-full'>
      <p className='font-body text-sm text-text-secondary'>
        This reset link has expired or was already used. Request a fresh one
        and we&apos;ll email it right away.
      </p>
      <Button href='/reset-password' className='h-[42px] w-[360px] max-md:w-full'>
        Request a new link
      </Button>
    </div>
  )
}
