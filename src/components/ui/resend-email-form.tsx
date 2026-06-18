'use client'

import { useTranslations } from 'next-intl'
import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { requestPasswordReset, type AuthFormState } from '@/lib/actions/auth'

// Resend Row de /check-email (c7b1zI): botón primary 145×42 "Resend email".
// Acción real, no decorativa: reutiliza requestPasswordReset con el email
// del solicitante (hidden input) y, en éxito, la action vuelve a redirigir
// a /check-email?email=…. Los errores (p. ej. el rate limit de envío) se
// muestran inline con la pill de la f8.

const INITIAL_STATE: AuthFormState = { error: null }

export interface ResendEmailFormProps {
  email: string
}

export function ResendEmailForm ({ email }: ResendEmailFormProps) {
  const t = useTranslations('forms.auth')
  const [state, formAction, pending] = useActionState(requestPasswordReset, INITIAL_STATE)

  return (
    <form action={formAction} aria-label={t('resendEmailLabel')} className='flex flex-col items-center gap-5 max-md:w-full'>
      {state.error !== null && (
        <p
          role='alert'
          className='w-[360px] rounded-full bg-accent-secondary max-md:w-full px-[18px] py-2 text-center font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}
      <input type='hidden' name='email' value={email} />
      <Button type='submit' disabled={pending} className='h-[42px] w-[145px]'>
        {t('resendEmail')}
      </Button>
    </form>
  )
}
