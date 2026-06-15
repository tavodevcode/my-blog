'use client'

import { ImagePlus, X } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import { useDialogFocusTrap } from '@/lib/a11y/use-dialog-focus-trap'

// Cover Dropzone del frame Mkyd0 (height 180, surface-card, stroke
// border-subtle 1.5, icono image-plus 28 + copy Geist 13 muted). En <768px
// baja a 120h (M Write Body de P9L6xs). No hay backend de upload: activarla
// abre un selector accesible con las ilustraciones de public/images/
// (decisión documentada en progress/explore_write_post.md); el copy del
// diseño se mantiene.

export interface CoverImagePickerProps {
  /** Rutas públicas de las ilustraciones disponibles (/images/…). */
  options: string[]
  value: string | null
  onChange: (value: string | null) => void
}

function coverLabel (src: string): string {
  return src.split('/').pop() ?? src
}

export function CoverImagePicker ({ options, value, onChange }: CoverImagePickerProps) {
  const [open, setOpen] = useState(false)
  // A-004/AA-005: foco inicial + trap de Tab + Escape + retorno de foco.
  const dialogRef = useDialogFocusTrap<HTMLDivElement>({ open, onClose: () => setOpen(false) })

  if (value !== null) {
    return (
      <div className='relative h-[180px] overflow-hidden rounded-xl border-[1.5px] border-border-subtle max-md:h-[120px]'>
        <Image src={value} alt='Cover image' fill sizes='760px' className='object-cover' />
        <button
          type='button'
          aria-label='Remove cover image'
          onClick={() => onChange(null)}
          className='absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-surface-card text-text-primary shadow-featured'
        >
          <X aria-hidden='true' className='h-4 w-4' />
        </button>
      </div>
    )
  }

  return (
    <div className='relative'>
      <button
        type='button'
        aria-haspopup='dialog'
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className='flex h-[180px] w-full flex-col items-center justify-center gap-3 rounded-xl border-[1.5px] border-border-subtle bg-surface-card max-md:h-[120px] max-md:gap-2'
      >
        <ImagePlus aria-hidden='true' className='h-7 w-7 text-text-muted' />
        <span className='font-caption text-[13px] text-text-muted'>
          Add a cover image — drag and drop or browse
        </span>
      </button>

      {open && (
        <div
          ref={dialogRef}
          role='dialog'
          aria-modal='true'
          aria-label='Choose a cover image'
          className='absolute inset-x-0 top-[calc(100%+8px)] z-10 flex max-h-80 flex-col gap-3 overflow-y-auto rounded-xl border border-border-subtle bg-surface-card p-4 shadow-featured'
        >
          <p className='font-caption text-xs font-medium tracking-[0.5px] text-text-muted'>
            ILLUSTRATIONS FROM THE GUSBLOG LIBRARY
          </p>
          <div className='grid grid-cols-4 gap-3'>
            {options.map((src) => (
              <button
                key={src}
                type='button'
                aria-label={`Use cover ${coverLabel(src)}`}
                onClick={() => {
                  onChange(src)
                  setOpen(false)
                }}
                className='relative h-20 overflow-hidden rounded-lg border border-border-subtle'
              >
                <Image src={src} alt='' fill sizes='160px' className='object-cover' />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
