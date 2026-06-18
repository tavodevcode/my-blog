'use client'

import { useTranslations } from 'next-intl'
import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { SettingsPasswordField } from '@/components/ui/settings-password-field'
import { changePassword, type PasswordFormState } from '@/lib/actions/settings'

// Sección Account de /settings (feature 19): cambio de password con el
// mismo lenguaje visual del Profile Form Card (título Playfair 24, labels
// UPPER, fields crayon, botón primary). El frame VgRWr solo pinta la
// sección Profile: esta card replica su anatomía (decisión 6 del explore).
// Sin pedir la password actual: auth.updateUser no la requiere con sesión
// activa. Los campos van NO controlados a propósito: el reset de React 19
// tras el éxito deja el form limpio, que es lo deseable con passwords.

const INITIAL_STATE: PasswordFormState = { error: null, updatedAt: null }

export function AccountSettingsForm () {
  const t = useTranslations('forms.settings')
  const [state, formAction, pending] = useActionState(changePassword, INITIAL_STATE)

  return (
    <form action={formAction} aria-label={t('accountLabel')} className='flex flex-col gap-6'>
      <h2 className='font-heading text-2xl font-bold text-text-primary'>{t('accountHeading')}</h2>
      <p className='font-body text-sm leading-[1.5] text-text-secondary'>
        {t('accountIntro')}
      </p>

      {state.error !== null && (
        <p
          role='alert'
          className='self-start rounded-full bg-accent-secondary px-[18px] py-2 font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}

      <SettingsPasswordField
        id='settings-new-password'
        name='password'
        label={t('newPasswordLabel')}
        autoComplete='new-password'
      />
      <SettingsPasswordField
        id='settings-repeat-password'
        name='repeat'
        label={t('confirmPasswordLabel')}
        autoComplete='new-password'
      />

      <div className='flex items-center gap-3.5 pt-2'>
        <Button type='submit' disabled={pending} className='h-[42px] w-[180px] px-0'>
          {t('updatePassword')}
        </Button>
        {state.updatedAt !== null && (
          <p role='status' className='font-caption text-xs text-text-muted'>
            {t('passwordUpdatedHint')}
          </p>
        )}
      </div>
    </form>
  )
}
