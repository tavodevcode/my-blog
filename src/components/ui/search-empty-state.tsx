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

export function SearchEmptyState ({ suggestions }: SearchEmptyStateProps) {
  return (
    <div className='flex flex-col items-center gap-[18px] pb-10 pt-6'>
      <div
        aria-hidden='true'
        className='relative h-[280px] w-[300px] -rotate-[1.5deg] overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon'
      >
        <Image
          src='/images/generated-1781143267902.png'
          alt=''
          fill
          sizes='300px'
          className='object-cover'
        />
      </div>

      <h2 className='font-heading text-[30px] font-bold leading-[1.2] text-text-primary'>
        We looked everywhere
      </h2>

      <p className='w-[440px] text-center font-body text-[15px] leading-[1.6] text-text-secondary'>
        No stories about that yet. Try different words — or be the first to write it.
      </p>

      {suggestions.length > 0 && (
        <div className='flex items-center gap-2.5'>
          <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted'>
            TRY
          </span>
          {suggestions.map((topic) => (
            <TagPill key={topic.slug} href={`/topic/${topic.slug}`}>
              {topic.name}
            </TagPill>
          ))}
        </div>
      )}

      <div className='flex items-center gap-3.5 pt-1.5'>
        <Button href='/write'>Write it yourself</Button>
        <Button variant='secondary' href='/topics'>Browse topics</Button>
      </div>
    </div>
  )
}
