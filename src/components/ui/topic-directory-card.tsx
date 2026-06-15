import { ChevronRight } from 'lucide-react'
import { TagPill } from '@/components/ui/tag-pill'
import { TransitionLink } from '@/components/ui/transition-link'

// Topic Card del índice /topics. No hay frame Pencil para un índice de topics:
// se construye consistente con el sistema reutilizando los mismos tokens y
// recursos que la Author Card del directorio (J27HlC) — surface-card + grain,
// radius-xl, shadow-featured, microinteracciones rise/lift — para que el índice
// encaje visualmente con /authors sin inventar un lenguaje nuevo. La card
// entera navega a /topic/[slug] vía stretched link del nombre (mismo patrón que
// la Author Card). El TagPill (sin href, como badge) reusa el pill del sistema
// para etiquetar el topic con su conteo de stories; el chevron es la afordancia
// de navegación a la derecha.

export interface TopicDirectoryCardProps {
  topic: {
    name: string
    slug: string
    description: string | null
    /** Posts published asociados al topic (conteo real de getTopicsDirectory). */
    stories: number
  }
}

function countLabel (count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function TopicDirectoryCard ({ topic }: TopicDirectoryCardProps) {
  return (
    <article className='motion-card-rise motion-hover-lift relative flex flex-col gap-3 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-7 py-7 shadow-featured max-md:gap-2.5 max-md:p-[18px]'>
      <div className='flex items-center justify-between gap-3'>
        {/* TagPill como badge (sin href): el link real es el stretched link del
            nombre, así que el pill no anida un segundo enlace. */}
        <TagPill className='z-10'>{countLabel(topic.stories, 'story', 'stories')}</TagPill>
        <ChevronRight aria-hidden='true' className='h-[18px] w-[18px] shrink-0 text-text-muted' />
      </div>

      <h2 className='font-heading text-[22px] font-bold leading-[1.2] text-text-primary max-md:text-lg'>
        <TransitionLink
          href={`/topic/${topic.slug}`}
          className='after:absolute after:inset-0'
        >
          {topic.name}
        </TransitionLink>
      </h2>

      {topic.description !== null && topic.description.length > 0 && (
        <p className='line-clamp-2 font-body text-sm leading-[1.55] text-text-secondary'>
          {topic.description}
        </p>
      )}
    </article>
  )
}
