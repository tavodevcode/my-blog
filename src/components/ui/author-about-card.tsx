import { CalendarDays } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { TagPill } from '@/components/ui/tag-pill'
import { formatMonthYear } from '@/lib/format-date'
import type { Locale } from '@/i18n/routing'

// About Card del Profile Content (c1hDLc, frame n48PY): surface-card con
// grain, stroke crayon 1.5 + sombra, padding 24, gap 20. Decisiones en
// progress/explore_author_profile.md: el diseño trae map-pin (location) y
// link (website), que NO existen en el esquema — solo queda la fila
// calendar con "Joined {Mes Año}" REAL desde profiles.created_at. Los
// topics son los reales del autor (distinct de sus posts published).
// Solo-desktop (max-md:hidden, f22): el frame mobile tC60Z cierra el perfil
// en el feed — la pestaña About del diseño queda para esta info.

export interface AuthorAboutCardProps {
  name: string
  /** profiles.created_at (ISO). */
  joinedAt: string
  topics: Array<{ name: string, slug: string }>
}

export function AuthorAboutCard ({ name, joinedAt, topics }: AuthorAboutCardProps) {
  const t = useTranslations('author')
  const locale = useLocale() as Locale
  return (
    <aside
      aria-label={t('aboutLabel', { name })}
      className='flex w-[332px] shrink-0 flex-col gap-5 self-start rounded-xl border-[1.5px] border-crayon bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply p-6 shadow-crayon max-md:hidden'
    >
      <h2 className='font-heading text-xl font-bold text-text-primary'>{t('about', { name })}</h2>

      <p className='flex items-center gap-2.5 font-caption text-[13px] text-text-secondary'>
        <CalendarDays aria-hidden='true' className='h-[15px] w-[15px] text-accent-primary' />
        {t('joined', { date: formatMonthYear(joinedAt, locale) })}
      </p>

      <hr className='w-full border-t border-border-subtle' />

      {topics.length > 0 && (
        <div className='flex flex-col gap-2.5'>
          <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted'>
            {t('writesAbout')}
          </span>
          <div className='flex flex-wrap gap-2'>
            {topics.map((topic) => (
              <TagPill key={topic.slug}>{topic.name}</TagPill>
            ))}
          </div>
        </div>
      )}

      {/* Postcard Plate decorativo: 170 alto, rotación 1.5°, crayon */}
      <figure className='flex flex-col gap-2.5'>
        <div className='relative h-[170px] w-full overflow-hidden rounded-lg border-[1.5px] border-crayon shadow-crayon rotate-[1.5deg]'>
          <Image
            src='/images/generated-1781140666323.png'
            alt=''
            aria-hidden='true'
            fill
            sizes='332px'
            className='object-cover'
          />
        </div>
        <figcaption className='font-caption text-[11px] text-text-muted'>
          {t('postcardCaption')}
        </figcaption>
      </figure>
    </aside>
  )
}
