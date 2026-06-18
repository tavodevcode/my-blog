import { useLocale, useTranslations } from 'next-intl'
import { StoryRowMenu } from '@/components/ui/story-row-menu'
import { TagPill } from '@/components/ui/tag-pill'
import { writerStoryMeta } from '@/lib/story-meta'
import type { Locale } from '@/i18n/routing'
import type { WriterStory } from '@/lib/queries/get-writer-stories'

// Fila de la Story List del Writer Dashboard (frame Vspox): padding [18,28],
// texto fill (título Playfair 19/700 + meta Geist 12 muted con datos REALES,
// ver story-meta), pill de estado (n2Hj0: Published accent-secondary, Draft
// surface-secondary) y el menú ellipsis (client island). Server Component:
// solo el menú es interactivo. En mobile (frame fXa3U, f22): padding [14,16],
// título 17 que envuelve y SIN ellipsis — el frame no lo dibuja (coherente
// con la f21B: el flujo de drafts en /write es solo-desktop).

export interface StoryRowProps {
  story: WriterStory
}

export function StoryRow ({ story }: StoryRowProps) {
  const t = useTranslations('cards')
  const locale = useLocale() as Locale
  return (
    <li className='motion-row flex items-center gap-4 px-7 py-[18px] max-md:gap-3 max-md:px-4 max-md:py-3.5'>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <h3 className='truncate font-heading text-[19px] font-bold leading-[1.3] text-text-primary max-md:whitespace-normal max-md:text-[17px]'>
          {story.title}
        </h3>
        <p className='font-caption text-xs text-text-muted'>{writerStoryMeta(story, t, locale)}</p>
      </div>
      <TagPill tone={story.status === 'published' ? 'default' : 'muted'}>
        {story.status === 'published' ? t('statusPublished') : t('statusDraft')}
      </TagPill>
      <span className='flex max-md:hidden'>
        <StoryRowMenu story={story} />
      </span>
    </li>
  )
}
