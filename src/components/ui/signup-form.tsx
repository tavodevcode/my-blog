'use client'

import { Mail, Sparkles, UserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useActionState } from 'react'
import { AuthPasswordField } from '@/components/ui/auth-password-field'
import { AuthTextField } from '@/components/ui/auth-text-field'
import { Button } from '@/components/ui/button'
import { signUp, type AuthFormState } from '@/lib/actions/auth'

// Formulario de Create Account (c5vZ7X): name + email + password (eye
// toggle), Password Hint Row (sparkles 12 + Geist 12 muted) y submit primary
// 360×42. Mismo tratamiento de error inline que SignInForm.

const INITIAL_STATE: AuthFormState = { error: null }

export function SignUpForm () {
  const t = useTranslations('forms.auth')
  const [state, formAction, pending] = useActionState(signUp, INITIAL_STATE)

  return (
    <form action={formAction} aria-label={t('createAccountLabel')} className='flex flex-col items-center gap-3.5 max-md:w-full'>
      {state.error !== null && (
        <p
          role='alert'
          className='w-[360px] rounded-full bg-accent-secondary max-md:w-full px-[18px] py-2 text-center font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}
      <AuthTextField
        id='signup-name'
        name='name'
        label={t('nameLabel')}
        placeholder={t('namePlaceholder')}
        icon={UserRound}
        autoComplete='name'
        required
      />
      <AuthTextField
        id='signup-email'
        name='email'
        label={t('emailLabel')}
        type='email'
        placeholder={t('emailPlaceholder')}
        icon={Mail}
        autoComplete='email'
        required
      />
      <AuthPasswordField
        id='signup-password'
        label={t('passwordLabel')}
        placeholder={t('createPasswordPlaceholder')}
        autoComplete='new-password'
      />
      {/* Hint solo-desktop: el frame mobile K06an no lo dibuja. */}
      <div className='flex w-[360px] items-center gap-1.5 max-md:hidden'>
        <Sparkles aria-hidden='true' className='h-3 w-3 shrink-0 text-accent-primary' />
        <p className='font-caption text-xs text-text-muted'>
          {t('passwordHintSignup')}
        </p>
      </div>
      <Button type='submit' disabled={pending} className='h-[42px] w-[360px] max-md:w-full'>
        {t('createAccountSubmit')}
      </Button>
    </form>
  )
}
