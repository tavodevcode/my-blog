'use client'

import { LockKeyhole, Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useActionState } from 'react'
import { AuthPasswordField } from '@/components/ui/auth-password-field'
import { Button } from '@/components/ui/button'
import { updatePassword, type AuthFormState } from '@/lib/actions/auth'

// Formulario de /new-password (r4RbTx): campos New password (lock + eye) y
// Repeat new password (lock-keyhole + eye) con gap 14, hint row (sparkles 12
// accent-primary + Geist 12 muted) y submit primary 360×42 "Save new
// password". Errores inline con la pill de la f8.

const INITIAL_STATE: AuthFormState = { error: null }

export function NewPasswordForm () {
  const t = useTranslations('forms.auth')
  const [state, formAction, pending] = useActionState(updatePassword, INITIAL_STATE)

  return (
    <form action={formAction} aria-label={t('newPasswordFormLabel')} className='flex flex-col items-center gap-5 max-md:w-full'>
      {state.error !== null && (
        <p
          role='alert'
          className='w-[360px] rounded-full bg-accent-secondary max-md:w-full px-[18px] py-2 text-center font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}
      <div className='flex flex-col gap-3.5 max-md:w-full'>
        <AuthPasswordField
          id='new-password'
          name='password'
          label={t('newPasswordLabel')}
          placeholder={t('newPasswordPlaceholder')}
          autoComplete='new-password'
        />
        <AuthPasswordField
          id='repeat-new-password'
          name='repeat'
          label={t('repeatPasswordLabel')}
          placeholder={t('repeatPasswordPlaceholder')}
          autoComplete='new-password'
          icon={LockKeyhole}
        />
        <p className='flex w-[360px] items-center gap-1.5 px-1 max-md:w-full'>
          <Sparkles aria-hidden='true' className='h-3 w-3 shrink-0 text-accent-primary' />
          <span className='font-caption text-xs text-text-muted'>
            {t('passwordHintNew')}
          </span>
        </p>
      </div>
      <Button type='submit' disabled={pending} className='h-[42px] w-[360px] max-md:w-full'>
        {t('saveNewPassword')}
      </Button>
    </form>
  )
}
