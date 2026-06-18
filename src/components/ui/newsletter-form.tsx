'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'

// Form del Newsletter Card uDSdb (frame Home ogQAa): input email 320×43
// blanco radius-full con outline crayon (misma geometry que el Search Pill
// del nav) + Subscribe primary. Decisión registrada en
// progress/explore_home_feed.md: en la f6 la newsletter es visual (no hay
// feature de suscripciones) — input real con label accesible y submit
// deshabilitado con title que lo explica. preventDefault evita el submit
// implícito (Enter) para no recargar la página fingiendo un envío.

// Outline crayon del input: path del .pen (viewBox 320×44, stroke 1.3),
// estirado al tamaño real (preserveAspectRatio="none").
function CrayonInputOutline () {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 320 44'
      preserveAspectRatio='none'
      className='pointer-events-none absolute inset-0 h-full w-full overflow-visible text-crayon'
      fill='none'
    >
      <path
        d='M22 3c68-1.5 208 1 276-0.5 12-0.5 19 6.5 18.5 19.5-0.5 11-6.5 19.5-19.5 19-67 2.5-202-0.5-273 1-12 0.6-20.5-6-20-19.5 0.4-12.5 7-18.9 18-19.5z'
        stroke='currentColor'
        strokeWidth={1.3}
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}

export function NewsletterForm () {
  const t = useTranslations('newsletter')
  return (
    <form
      aria-label={t('label')}
      className='flex items-center justify-center gap-3 pt-2'
      onSubmit={(event) => event.preventDefault()}
    >
      <label htmlFor='newsletter-email' className='sr-only'>
        {t('emailLabel')}
      </label>
      <span className='crayon-field relative inline-flex rounded-full'>
        <input
          id='newsletter-email'
          type='email'
          placeholder={t('emailPlaceholder')}
          autoComplete='email'
          className='h-[43px] w-80 rounded-full bg-surface-input px-5 font-body text-sm text-text-primary outline-none placeholder:text-text-muted'
        />
        <CrayonInputOutline />
      </span>
      <Button type='submit' disabled title={t('unavailable')}>
        {t('subscribe')}
      </Button>
    </form>
  )
}
