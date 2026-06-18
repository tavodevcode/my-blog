'use client'

import { ImagePlus, Loader2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { useDialogFocusTrap } from '@/lib/a11y/use-dialog-focus-trap'
import {
  COVER_ACCEPT_ATTR,
  uploadCover,
  validateCoverFile,
} from '@/lib/storage/cover-upload'
import { createClient } from '@/lib/supabase/client'

// Cover Dropzone del frame Mkyd0 (height 180, surface-card, stroke
// border-subtle 1.5, icono image-plus 28 + copy Geist 13 muted). En <768px
// baja a 120h (M Write Body de P9L6xs). Feature 42: el drag-and-drop ahora es
// REAL — arrastrar o "browse" sube el archivo al bucket 'covers' de Supabase
// Storage (covers/<uid>/…) con el cliente @supabase/ssr del navegador y la RLS
// del bucket como barrera. La galería de public/images/ se conserva como
// alternativa ("Choose from library").

export interface CoverImagePickerProps {
  /** Rutas públicas de las ilustraciones disponibles (/images/…). */
  options: string[]
  value: string | null
  onChange: (value: string | null) => void
  /** id del usuario autenticado: raíz de su carpeta covers/<uid>/ en Storage. */
  uid: string
}

function coverLabel (src: string): string {
  return src.split('/').pop() ?? src
}

export function CoverImagePicker ({ options, value, onChange, uid }: CoverImagePickerProps) {
  const t = useTranslations('forms.write.coverPicker')
  const [open, setOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  // A-004/AA-005: foco inicial + trap de Tab + Escape + retorno de foco.
  const dialogRef = useDialogFocusTrap<HTMLDivElement>({ open, onClose: () => setOpen(false) })

  // Fire-and-forget desde handlers síncronos (onChange del input, onDrop). El
  // resultado se refleja en el estado (uploading/error/onChange); uploadCover ya
  // captura sus fallos y devuelve un resultado tipado, así que no hay rejection
  // que escape. El .catch defensivo evita una promesa flotante.
  function handleFile (file: File): void {
    setError(null)
    const valid = validateCoverFile(file)
    if (!valid.ok) {
      // valid.error/result.error son CLAVES i18n (cover-upload.ts es puro):
      // se traducen aquí con el namespace forms.write.coverPicker.
      setError(t(valid.error))
      return
    }
    setUploading(true)
    const supabase = createClient()
    uploadCover(supabase, uid, file)
      .then((result) => {
        setUploading(false)
        if (!result.ok) {
          setError(t(result.error))
          return
        }
        onChange(result.publicUrl)
      })
      .catch(() => {
        setUploading(false)
        setError(t('errorUploadFailed'))
      })
  }

  function onInputChange (event: React.ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0]
    // Reset para que elegir el MISMO archivo otra vez vuelva a disparar change.
    event.target.value = ''
    if (file !== undefined) handleFile(file)
  }

  function onDrop (event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    setDragOver(false)
    if (uploading) return
    const file = event.dataTransfer.files?.[0]
    if (file !== undefined) handleFile(file)
  }

  if (value !== null) {
    return (
      <div className='relative h-[180px] overflow-hidden rounded-xl border-[1.5px] border-border-subtle max-md:h-[120px]'>
        <Image src={value} alt={t('coverAlt')} fill sizes='760px' className='object-cover' />
        <button
          type='button'
          aria-label={t('removeCover')}
          onClick={() => onChange(null)}
          className='absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-surface-card text-text-primary shadow-featured'
        >
          <X aria-hidden='true' className='h-4 w-4' />
        </button>
      </div>
    )
  }

  return (
    <div className='relative flex flex-col gap-2'>
      <input
        ref={fileInputRef}
        type='file'
        accept={COVER_ACCEPT_ATTR}
        aria-label={t('uploadLabel')}
        onChange={onInputChange}
        className='sr-only'
      />

      {/* Dropzone: arrastrar un archivo O clic para browse (abre el input). El
          drag-and-drop es real (f42). La galería queda en el botón inferior. */}
      <div
        role='button'
        tabIndex={0}
        aria-disabled={uploading}
        aria-label={t('dropzoneLabel')}
        onClick={() => { if (!uploading) fileInputRef.current?.click() }}
        onKeyDown={(event) => {
          if ((event.key === 'Enter' || event.key === ' ') && !uploading) {
            event.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`flex h-[180px] w-full flex-col items-center justify-center gap-3 rounded-xl border-[1.5px] bg-surface-card max-md:h-[120px] max-md:gap-2 ${dragOver ? 'border-accent-primary' : 'border-border-subtle'}`}
      >
        {uploading
          ? (
            <>
              <Loader2 aria-hidden='true' className='h-7 w-7 animate-spin text-text-muted' />
              <span className='font-caption text-[13px] text-text-muted'>{t('uploading')}</span>
            </>
            )
          : (
            <>
              <ImagePlus aria-hidden='true' className='h-7 w-7 text-text-muted' />
              <span className='font-caption text-[13px] text-text-muted'>
                {t('dropzonePrompt')}
              </span>
            </>
            )}
      </div>

      {error !== null && (
        <p role='alert' className='font-caption text-xs text-accent-primary'>
          {error}
        </p>
      )}

      <button
        type='button'
        aria-haspopup='dialog'
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className='self-start font-caption text-[13px] text-text-muted underline underline-offset-2'
      >
        {t('chooseFromLibrary')}
      </button>

      {open && (
        <div
          ref={dialogRef}
          role='dialog'
          aria-modal='true'
          aria-label={t('dialogLabel')}
          className='absolute inset-x-0 top-[calc(100%+8px)] z-10 flex max-h-80 flex-col gap-3 overflow-y-auto rounded-xl border border-border-subtle bg-surface-card p-4 shadow-featured'
        >
          <p className='font-caption text-xs font-medium tracking-[0.5px] text-text-muted'>
            {t('galleryHeading')}
          </p>
          <div className='grid grid-cols-4 gap-3'>
            {options.map((src) => (
              <button
                key={src}
                type='button'
                aria-label={t('useCover', { name: coverLabel(src) })}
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
