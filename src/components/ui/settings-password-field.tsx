'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { SettingsTextField } from '@/components/ui/settings-text-field'

// Campo de password de la sección Account de /settings (feature 19): el
// bloque de campo del frame VgRWr (label UPPER visible + field crayon) con
// el mismo eye toggle accesible de las pantallas auth (f8). No reutiliza
// auth-password-field porque aquel fija 360px, icono lock y label sr-only.

export interface SettingsPasswordFieldProps {
  id: string
  name: string
  label: string
  autoComplete: string
  error?: string
}

export function SettingsPasswordField ({
  id,
  name,
  label,
  autoComplete,
  error,
}: SettingsPasswordFieldProps) {
  const t = useTranslations('forms.settings')
  const [visible, setVisible] = useState(false)
  const ToggleIcon = visible ? EyeOff : Eye

  return (
    <SettingsTextField
      id={id}
      name={name}
      label={label}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      error={error}
      trailing={
        <button
          type='button'
          aria-label={visible ? t('hidePassword') : t('showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className='relative shrink-0 text-text-muted'
        >
          <ToggleIcon aria-hidden='true' className='h-4 w-4' />
        </button>
      }
    />
  )
}
