import { Fragment } from 'react'
import { StoryRow } from '@/components/ui/story-row'
import type { WriterStory } from '@/lib/queries/get-writer-stories'

// Card de la Story List del Writer Dashboard (frame Vspox / fXa3U):
// surface-card + grano de papel, radius-xl, sombra doble, filas StoryRow con
// separador. Extraída de la page en la f22 porque el dashboard la monta dos
// veces: la desktop (filtrada por tab) y la mobile (todas las stories, como
// dibuja fXa3U — su lista mezcla pills Published y Draft sin tabs).

export interface StoryListCardProps {
  stories: WriterStory[]
  emptyLabel: string
}

export function StoryListCard ({ stories, emptyLabel }: StoryListCardProps) {
  return (
    <div className='rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply py-2 shadow-featured max-md:py-1.5'>
      {stories.length === 0
        ? (
          <p className='px-7 py-[18px] font-caption text-[13px] text-text-muted max-md:px-4 max-md:py-3.5'>
            {emptyLabel}
          </p>
          )
        : (
          <ul className='flex flex-col'>
            {stories.map((story, index) => (
              <Fragment key={story.id}>
                {index > 0 && (
                  <li role='presentation' aria-hidden='true' className='px-7 max-md:px-4'>
                    <span className='block h-px bg-border-subtle' />
                  </li>
                )}
                <StoryRow story={story} />
              </Fragment>
            ))}
          </ul>
          )}
    </div>
  )
}
