import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'

// Campo de las pantallas auth (WLzu1/c5vZ7X): 360×46, fill surface-input
// (blanco en light / surface oscura en dark, f30), radius-full, padding 18, icono lucide 16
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
    <div className='crayon-field relative flex h-[46px] w-[360px] items-center gap-2.5 rounded-full bg-surface-input px-[18px] max-md:w-full'>
      <CrayonFieldOutline />
      <Icon aria-hidden='true' className='h-4 w-4 shrink-0 text-text-muted' />
      {/* AA-004: el label es sr-only (el diseño no muestra labels). El estado
          requerido lo comunica a AT `aria-required`/`required`; el indicador
          visible para usuarios videntes es el asterisco aria-hidden al final
          del campo. No se ensucia el nombre accesible con "(required)". */}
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
        aria-required={required ? true : undefined}
        className='relative h-full min-w-0 flex-1 bg-transparent font-body text-sm text-text-primary outline-none placeholder:text-text-muted'
      />
      {/* El asterisco se posiciona en absoluto para NO restar ancho al input
          (los frames mobile lo miden fluido a 358). Va pegado al borde derecho;
          si hay trailing (eye toggle) se desplaza a su izquierda para no
          solaparse. */}
      {required && (
        <span
          aria-hidden='true'
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 font-body text-sm text-accent-text ${trailing !== undefined ? 'right-11' : 'right-[18px]'}`}
        >
          *
        </span>
      )}
      {trailing}
    </div>
  )
}
