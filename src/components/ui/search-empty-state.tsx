import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { TagPill } from '@/components/ui/tag-pill'

// Empty state de /search (FKUgJ), cuando 0 resultados en TODO: ilustración
// 300×280 rotada -1.5° con stroke crayon 1.5 + sombra crayon (decorativa,
// aria-hidden), "We looked everywhere" Playfair 30/700, texto Inter 15
// centrado w440, fila TRY con sugerencias = topics REALES (los 3 con más
// posts, getTopTopics) → links a sus topic pages, y acciones "Write it
// yourself" (primary → /write) + "Browse topics" (secondary → /topics,
// consistente con el link Topics del nav de la f3; la ruta /topics no está
// en el backlog — gap conocido documentado, fuera del scope de la f14).

export interface SearchEmptyStateProps {
  suggestions: Array<{ name: string, slug: string }>
}

// <768px (ME Body de Tyr47, f22): ilustración 240×220 rotada +1.5°, título
// 24, texto 14/1.55 a 300w, gap 14 y solo el CTA primary "Write it yourself"
// (170×42); el frame recorta Browse topics.
export function SearchEmptyState ({ suggestions }: SearchEmptyStateProps) {
  const t = useTranslations('states.search')
  return (
    <div className='flex flex-col items-center gap-[18px] pb-10 pt-6 max-md:gap-3.5 max-md:pb-0 max-md:pt-0'>
      <div
        aria-hidden='true'
        className='relative h-[280px] w-[300px] -rotate-[1.5deg] overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon max-md:h-[220px] max-md:w-[240px] max-md:rotate-[1.5deg]'
      >
        <Image
          src='/images/generated-1781143267902.png'
          alt=''
          fill
          sizes='300px'
          className='object-cover'
        />
      </div>

      <h2 className='font-heading text-[30px] font-bold leading-[1.2] text-text-primary max-md:text-2xl'>
        {t('emptyTitle')}
      </h2>

      <p className='w-[440px] text-center font-body text-[15px] leading-[1.6] text-text-secondary max-md:w-[300px] max-md:max-w-full max-md:text-sm max-md:leading-[1.55]'>
        {t('emptyDescription')}
      </p>

      {suggestions.length > 0 && (
        <div className='flex items-center gap-2.5 max-md:flex-wrap max-md:justify-center max-md:gap-2'>
          <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted'>
            {t('try')}
          </span>
          {suggestions.map((topic) => (
            <TagPill key={topic.slug} href={`/topic/${topic.slug}`}>
              {topic.name}
            </TagPill>
          ))}
        </div>
      )}

      <div className='flex items-center gap-3.5 pt-1.5'>
        <Button href='/write' className='max-md:h-[42px] max-md:w-[170px]'>{t('writeItYourself')}</Button>
        <Button variant='secondary' href='/topics' className='max-md:hidden'>{t('browseTopics')}</Button>
      </div>
    </div>
  )
}
