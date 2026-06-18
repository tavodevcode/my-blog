'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useState } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useDialogFocusTrap } from '@/lib/a11y/use-dialog-focus-trap'

// Avatar Row del Profile Form Card de /settings (frame VgRWr): ellipse 76
// con stroke crayon + botón secondary "Change photo" + hint Geist 12 muted.
// No hay backend de upload: "Change photo" abre el selector accesible de
// ilustraciones de public/images (mismo patrón que CoverImagePicker, f10),
// así que la copy del hint es la honesta de galería, no la de upload del
// frame ("PNG or JPG, up to 2 MB") — decisión 4 del explore.

export interface AvatarPickerProps {
  /** Rutas públicas de los retratos disponibles (/images/…). */
  options: string[]
  value: string | null
  onChange: (value: string) => void
  /** Nombre del usuario: alt del preview y monograma si aún no hay avatar. */
  name: string
}

function portraitLabel (src: string): string {
  return src.split('/').pop() ?? src
}

export function AvatarPicker ({ options, value, onChange, name }: AvatarPickerProps) {
  const t = useTranslations('avatarPicker')
  const [open, setOpen] = useState(false)
  // A-004/AA-005: foco inicial + trap de Tab + Escape + retorno de foco.
  const dialogRef = useDialogFocusTrap<HTMLDivElement>({ open, onClose: () => setOpen(false) })

  return (
    <div className='relative flex items-center gap-5'>
      {value !== null
        ? <Avatar src={value} alt={name} size={76} outlined />
        : (
          <span
            aria-hidden='true'
            className='flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-crayon bg-accent-secondary font-heading text-3xl font-bold text-text-primary'
          >
            {name.charAt(0).toUpperCase()}
          </span>
          )}
      <div className='flex flex-col gap-2'>
        <Button
          type='button'
          variant='secondary'
          aria-haspopup='dialog'
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className='h-[42px] w-[145px] px-0'
        >
          {t('changePhoto')}
        </Button>
        <p className='font-caption text-xs text-text-muted'>
          {t('hint')}
        </p>
      </div>

      {open && (
        <div
          ref={dialogRef}
          role='dialog'
          aria-modal='true'
          aria-label={t('dialogLabel')}
          className='absolute left-0 top-[calc(100%+8px)] z-10 flex max-h-80 w-[560px] flex-col gap-3 overflow-y-auto rounded-xl border border-border-subtle bg-surface-card p-4 shadow-featured'
        >
          <p className='font-caption text-xs font-medium tracking-[0.5px] text-text-muted'>
            {t('galleryHeading')}
          </p>
          <div className='grid grid-cols-6 gap-3'>
            {options.map((src) => (
              <button
                key={src}
                type='button'
                aria-label={t('usePortrait', { name: portraitLabel(src) })}
                aria-pressed={src === value}
                onClick={() => {
                  onChange(src)
                  setOpen(false)
                }}
                className={`relative h-[76px] w-[76px] overflow-hidden rounded-full border ${src === value ? 'border-crayon' : 'border-border-subtle'}`}
              >
                <Image src={src} alt='' fill sizes='76px' className='object-cover' />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
