'use client'

import { Eye, EyeOff, Lock, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { AuthTextField } from '@/components/ui/auth-text-field'

// Campo de password de las pantallas auth con el icono eye del diseño
// convertido en toggle funcional mostrar/ocultar (decisión del explore:
// trivial y accesible). El botón mantiene un label estable y expone el
// estado con aria-pressed. El icono izquierdo es configurable porque el
// campo Repeat de /new-password (r4RbTx) usa lock-keyhole en vez de lock.

export interface AuthPasswordFieldProps {
  id: string
  label: string
  placeholder: string
  autoComplete: string
  name?: string
  icon?: LucideIcon
}

export function AuthPasswordField ({
  id,
  label,
  placeholder,
  autoComplete,
  name = 'password',
  icon = Lock,
}: AuthPasswordFieldProps) {
  const t = useTranslations('reader')
  const [visible, setVisible] = useState(false)
  const ToggleIcon = visible ? EyeOff : Eye

  return (
    <AuthTextField
      id={id}
      name={name}
      label={label}
      placeholder={placeholder}
      icon={icon}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      required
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
