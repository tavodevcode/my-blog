'use client'

import { Search, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { CrayonFieldOutline } from '@/components/ui/crayon-field-outline'

// Big Search Field de /search (LA8cn/FKUgJ): 560×52, fill surface-card,
// radius-full, padding [0,22], gap 12, outline crayon 1.4 (mismo path del
// Search Pill estirado), icono search 18 + input Inter 16/500 + clear ×16.
// <768px (M Search Head de qadJm/Tyr47, f22): full-width 46h, padding [0,18].
// Es la búsqueda REAL: form GET nativo a /search — Enter navega con ?q= y
// el Server Component lee searchParams. Client island solo por el clear
// (limpia el input y devuelve el foco); el clear se muestra únicamente con
// texto, como en ambos estados de referencia.

export interface SearchFieldProps {
  /** Query actual (searchParams.q) con la que se precarga el input. */
  initialQuery?: string
}

export function SearchField ({ initialQuery = '' }: SearchFieldProps) {
  const t = useTranslations('states.search')
  const [value, setValue] = useState(initialQuery)
  const inputRef = useRef<HTMLInputElement>(null)

  function clear () {
    setValue('')
    inputRef.current?.focus()
  }

  return (
    <form
      action='/search'
      method='get'
      role='search'
      className='crayon-field relative flex h-[52px] w-[560px] items-center gap-3 rounded-full bg-surface-card px-[22px] max-md:h-[46px] max-md:w-full max-md:px-[18px]'
    >
      <CrayonFieldOutline strokeWidth={1.4} />
      <Search aria-hidden='true' className='h-[18px] w-[18px] shrink-0 text-text-secondary' />
      <input
        ref={inputRef}
        type='text'
        name='q'
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={t('fieldLabel')}
        placeholder={t('fieldPlaceholder')}
        autoComplete='off'
        className='min-w-0 flex-1 bg-transparent font-body text-base font-medium text-text-primary outline-none placeholder:text-text-muted'
      />
      {value !== '' && (
        <button
          type='button'
          onClick={clear}
          aria-label={t('clearSearch')}
          className='relative z-10 shrink-0 text-text-muted'
        >
          <X aria-hidden='true' className='h-4 w-4' />
        </button>
      )}
    </form>
  )
}
