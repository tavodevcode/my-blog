import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'

// Campo de las pantallas auth (WLzu1/c5vZ7X): 360×46, fill blanco
// (token text-inverse), radius-full, padding horizontal 18, icono lucide 16
// muted + input Inter 14 con outline crayon. En <768px es fluido (w-full):
// los frames mobile (ksJo2…) lo dibujan a 358 = 390 − padding 16×2. El label
// es sr-only: el diseño no muestra labels visibles, pero la accesibilidad
// los exige.

export interface AuthTextFieldProps {
  id: string
  name: string
  label: string
  placeholder: string
  icon: LucideIcon
  type?: string
  autoComplete?: string
  required?: boolean
  /** Slot al final del campo (p. ej. el eye toggle del password). */
  trailing?: ReactNode
}

export function AuthTextField ({
  id,
  name,
  label,
  placeholder,
  icon: Icon,
  type = 'text',
  autoComplete,
  required = false,
  trailing,
}: AuthTextFieldProps) {
  return (
    <div className='relative flex h-[46px] w-[360px] items-center gap-2.5 rounded-full bg-text-inverse px-[18px] max-md:w-full'>
      <CrayonFieldOutline />
      <Icon aria-hidden='true' className='h-4 w-4 shrink-0 text-text-muted' />
      <label htmlFor={id} className='sr-only'>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className='relative h-full min-w-0 flex-1 bg-transparent font-body text-sm text-text-primary outline-none placeholder:text-text-muted'
      />
      {trailing}
    </div>
  )
}
