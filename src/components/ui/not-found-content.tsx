import { Sparkle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

// Contenido puro del 404, compartido por el boundary raíz (src/app/not-found.tsx)
// y el del grupo (main) (src/app/(main)/not-found.tsx). No monta chrome ni lee
// sesión: cada wrapper decide el chrome (el root not-found lo monta él mismo;
// dentro de (main) lo aporta el layout). Así se evita el doble TopNav/Footer/
// MobileNav que aparecía al lanzarse notFound() dentro de (main) (feature 32).
//
// Fiel al frame iDUxR (referencia en progress/design-refs/iDUxR.jpeg):
// ilustración del erizo con mapa (390×330, rotación -1.5°, combo crayon),
// kicker ERROR 404 en accent-primary, título Playfair 48 "This page wandered
// off", texto Inter 15 w440 y CTAs Back home (primary → /) + Search stories
// (secondary → /search). En mobile (frame Q2IWC, f22): cuerpo centrado vertical,
// ilustración 280×240 rot −2°, título 28, texto 300w; botón secundario con
// label corto "Search".

// Sparkles decorativos del frame (en viewport 1440: ~(305,268), (1124,310)
// rot15, (348,724) rot30 y (1088,690) rot-20), anclados al
// <main id='main' tabIndex={-1}> para que sobrevivan a cualquier alto de
// contenido. Ocultos en mobile (Q2IWC).
const SPARKLE_MARKS = [
  'left-[305px] top-[160px] h-4 w-4',
  'right-[300px] top-[200px] h-[18px] w-[18px] rotate-[15deg]',
  'left-[348px] bottom-[120px] h-[13px] w-[13px] rotate-[30deg]',
  'right-[336px] bottom-[155px] h-[15px] w-[15px] -rotate-[20deg]',
] as const

export function NotFoundContent () {
  const t = useTranslations('states.notFound')
  return (
    // Desktop: pt-[110px]; mobile (Q2IWC): cuerpo centrado vertical
    // (justify-center), gap 14, padding lateral 16 sin TabBar abajo.
    <main id='main' tabIndex={-1} className='relative flex flex-1 flex-col items-center gap-[18px] px-16 pb-24 pt-[110px] max-md:justify-center max-md:gap-3.5 max-md:px-4 max-md:pb-6 max-md:pt-6'>
      {SPARKLE_MARKS.map((positionClass) => (
        <Sparkle
          key={positionClass}
          aria-hidden='true'
          className={`pointer-events-none absolute text-accent-primary max-md:hidden ${positionClass}`}
        />
      ))}

      {/* Desktop: 390×330, rot −1.5°; mobile (Q2IWC): 280×240, rot −2°. */}
      <div
        aria-hidden='true'
        className='relative mb-1.5 h-[330px] w-[390px] -rotate-[1.5deg] overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon max-md:-rotate-2 max-md:h-[240px] max-md:w-[280px]'
      >
        <Image
          src='/images/generated-1781143385295.png'
          alt=''
          fill
          sizes='(max-width: 768px) 280px, 390px'
          className='object-cover'
        />
      </div>

      <p className='font-caption text-[13px] font-medium tracking-[2px] text-accent-text max-md:text-xs'>
        {t('kicker')}
      </p>

      {/* Desktop: 48px; mobile (Q2IWC): 28px. */}
      <h1 className='font-heading text-[48px] font-bold leading-[1.15] text-text-primary max-md:text-[28px]'>
        {t('title')}
      </h1>

      {/* Desktop: w-[440px] text-[15px]; mobile (Q2IWC): w-[300px] text-[14px]/1.55. */}
      <p className='w-[440px] text-center font-body text-[15px] leading-[1.6] text-text-secondary max-md:w-[300px] max-md:text-[14px] max-md:leading-[1.55]'>
        {t('description')}
      </p>

      {/* Mobile (Q2IWC): gap 12, padding-top 6; botón secundario label corto. */}
      <div className='flex items-center gap-3.5 pt-1.5 max-md:gap-3 max-md:pt-1.5'>
        <Button href='/'>{t('backHome')}</Button>
        <Button variant='secondary' href='/search' aria-label={t('searchStories')}>
          <span className='max-md:hidden'>{t('searchStories')}</span>
          <span className='hidden max-md:inline'>{t('searchShort')}</span>
        </Button>
      </div>
    </main>
  )
}
