'use client'

import { useTranslations } from 'next-intl'
import { useActionState, useState } from 'react'
import { AvatarPicker } from '@/components/ui/avatar-picker'
import { Button } from '@/components/ui/button'
import { SettingsTextField } from '@/components/ui/settings-text-field'
import { updateProfile, type ProfileFormState } from '@/lib/actions/settings'
import type { SettingsProfile } from '@/lib/queries/get-settings-profile'

// Public profile de /settings (frame VgRWr, card M8HWq): avatar row +
// DISPLAY NAME / USERNAME / BIO / EMAIL + save row. El bloque USERNAME no
// está en el frame pero el acceptance exige editarlo con validación de
// duplicado (decisión 2 del explore); EMAIL es read-only honesto (el email
// vive en auth.users y cambiarlo exige confirmación por correo — decisión
// 3). Los campos editables van CONTROLADOS para sobrevivir al reset de
// React 19 tras la action (el error de duplicado no pierde lo tecleado).

const INITIAL_STATE: ProfileFormState = { error: null, fieldErrors: {}, savedAt: null }

export interface ProfileSettingsFormProps {
  profile: SettingsProfile
  avatarOptions: string[]
}

export function ProfileSettingsForm ({ profile, avatarOptions }: ProfileSettingsFormProps) {
  const t = useTranslations('forms.settings')
  const [state, formAction, pending] = useActionState(updateProfile, INITIAL_STATE)
  const [name, setName] = useState(profile.name)
  const [username, setUsername] = useState(profile.username)
  const [bio, setBio] = useState(profile.bio ?? '')
  const [avatar, setAvatar] = useState(profile.avatar_url)

  return (
    <form action={formAction} aria-label={t('profileLabel')} className='flex flex-col gap-6 max-md:gap-[18px]'>
      {/* La card mobile (tjxYs) arranca directa en el avatar row: el título
          de sección es solo desktop. */}
      <h2 className='font-heading text-2xl font-bold text-text-primary max-md:hidden'>{t('profileHeading')}</h2>

      {state.error !== null && (
        <p
          role='alert'
          className='self-start rounded-full bg-accent-secondary px-[18px] py-2 font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}

      <input type='hidden' name='avatar' value={avatar ?? ''} />
      <AvatarPicker options={avatarOptions} value={avatar} onChange={setAvatar} name={name} />

      <SettingsTextField
        id='settings-name'
        name='name'
        label={t('nameLabel')}
        value={name}
        onChange={setName}
        autoComplete='name'
        error={state.fieldErrors.name}
      />
      <SettingsTextField
        id='settings-username'
        name='username'
        label={t('usernameLabel')}
        value={username}
        onChange={setUsername}
        autoComplete='username'
        error={state.fieldErrors.username}
        hint={t('usernameHint', { username: username === '' ? t('usernamePlaceholderToken') : username })}
      />
      <SettingsTextField
        id='settings-bio'
        name='bio'
        label={t('bioLabel')}
        value={bio}
        onChange={setBio}
        multiline
      />
      <SettingsTextField
        id='settings-email'
        name='email'
        label={t('emailLabel')}
        value={profile.email}
        disabled
        hint={t('emailHint')}
      />

      <div className='flex items-center gap-3.5 pt-2'>
        <Button type='submit' disabled={pending} className='h-[42px] w-[145px] px-0'>
          {t('save')}
        </Button>
        {state.savedAt !== null && (
          <p role='status' className='font-caption text-xs text-text-muted'>
            {t('savedJustNow')}
          </p>
        )}
      </div>
    </form>
  )
}
