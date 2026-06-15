import type { ChangeEvent, ReactNode } from 'react'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'

// Bloque de campo del Profile Form Card de /settings (frame VgRWr): label
// MAYÚSCULAS Geist 12/500 tracking 1 muted + field blanco con outline crayon
// 1.3. Variantes del frame: input 420×46 radius-full y textarea (BIO)
// 560×84 radius-lg. A diferencia de auth-text-field (f8, labels sr-only,
// icono), aquí el label es visible y no hay icono. El error de validación
// se muestra inline bajo el campo con la pill sobria del repo (f8/f10) y se
// conecta con aria-describedby; mismo destino para el hint (EMAIL).

export interface SettingsTextFieldProps {
  id: string
  name: string
  label: string
  /**
   * Valor CONTROLADO (con onChange): al completar una form action React 19
   * resetea los no controlados y el error de username perdería lo tecleado
   * (mismo porqué que el editor de la f10).
   */
  value?: string
  onChange?: (value: string) => void
  /** Valor inicial no controlado (passwords de Account: el reset es deseable). */
  defaultValue?: string
  multiline?: boolean
  disabled?: boolean
  autoComplete?: string
  /** Copy corta bajo el campo (p. ej. por qué EMAIL no es editable). */
  hint?: string
  /** Error de validación inline de la Server Action. */
  error?: string
  type?: string
  /** Slot al final del campo (eye toggle del password de Account). */
  trailing?: ReactNode
}

export function SettingsTextField ({
  id,
  name,
  label,
  value,
  onChange,
  defaultValue,
  multiline = false,
  disabled = false,
  autoComplete,
  hint,
  error,
  type = 'text',
  trailing,
}: SettingsTextFieldProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [
    error !== undefined ? errorId : null,
    hint !== undefined ? hintId : null,
  ].filter((value) => value !== null).join(' ')

  const inputClasses =
    'relative h-full min-w-0 flex-1 bg-transparent font-body text-sm leading-[1.5] outline-none ' +
    (disabled ? 'text-text-muted' : 'text-text-primary')

  const valueProps = value !== undefined
    ? {
        value,
        onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
          onChange?.(event.target.value),
      }
    : { defaultValue }

  return (
    <div className='flex flex-col gap-2'>
      <label
        htmlFor={id}
        className='font-caption text-xs font-medium uppercase tracking-[1px] text-text-muted'
      >
        {label}
      </label>
      {multiline
        ? (
          <div className='crayon-field relative flex h-[84px] w-[560px] rounded-lg bg-surface-input px-[18px] py-3 max-md:w-full'>
            <CrayonFieldOutline />
            <textarea
              id={id}
              name={name}
              {...valueProps}
              disabled={disabled}
              aria-describedby={describedBy === '' ? undefined : describedBy}
              className={`${inputClasses} resize-none`}
            />
          </div>
          )
        : (
          <div className='crayon-field relative flex h-[46px] w-[420px] items-center gap-2.5 rounded-full bg-surface-input px-[18px] max-md:w-full'>
            <CrayonFieldOutline />
            <input
              id={id}
              name={name}
              type={type}
              {...valueProps}
              disabled={disabled}
              autoComplete={autoComplete}
              aria-describedby={describedBy === '' ? undefined : describedBy}
              className={inputClasses}
            />
            {trailing}
          </div>
          )}
      {error !== undefined && (
        <p
          id={errorId}
          role='alert'
          className='self-start rounded-full bg-accent-secondary px-[18px] py-2 font-caption text-xs text-text-primary'
        >
          {error}
        </p>
      )}
      {hint !== undefined && (
        <p id={hintId} className='font-caption text-xs text-text-muted'>
          {hint}
        </p>
      )}
    </div>
  )
}
