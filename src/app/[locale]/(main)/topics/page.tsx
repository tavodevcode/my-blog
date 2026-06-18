import type { Metadata } from 'next'
import { TopicDirectoryCard } from '@/components/ui/topic-directory-card'
import { getTopicsDirectory } from '@/lib/queries/get-topics-directory'
import { createClient } from '@/lib/supabase/server'

// Índice /topics. El link 'Topics' del nav apuntaba a /topics (plural) que no
// existía → 404; esta página lo resuelve. NO hay frame Pencil para un índice de
// topics, así que se construye consistente con el sistema reutilizando el
// patrón de /authors (J27HlC): header (kicker + título Playfair + descripción +
// stats reales) y un grid de cards de topic (TopicDirectoryCard, mismos tokens
// que la Author Card). Datos reales del seed vía getTopicsDirectory (conteo de
// stories published embebido). El Nav (Topics activo por la ruta) y el Footer
// los pone el layout del grupo (main).

const PAGE_DESCRIPTION =
  'The threads we keep pulling — the subjects our writers return to, gathered in one place.'

export function generateMetadata (): Metadata {
  return {
    title: 'Topics — gusblog',
    description: PAGE_DESCRIPTION,
  }
}

function countLabel (count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export default async function TopicsPage () {
  const supabase = await createClient()
  const topics = await getTopicsDirectory(supabase)

  // Stats reales sin queries extra (mismo criterio que /authors): topics =
  // secciones listadas, stories = suma de posts published por topic.
  const topicCount = topics.length
  const stories = topics.reduce((sum, topic) => sum + topic.stories, 0)

  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-3.5 px-[120px] pb-10 pt-[52px] max-md:gap-2.5 max-md:px-4 max-md:pb-5 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          THE THREADS
        </span>

        <h1 className='font-heading text-[54px] font-bold leading-[1.15] text-text-primary max-md:text-[38px]'>
          Topics
        </h1>

        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary max-md:w-[320px] max-md:max-w-full max-md:text-sm max-md:leading-[1.55]'>
          {PAGE_DESCRIPTION}
        </p>

        <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary max-md:hidden'>
          {countLabel(topicCount, 'topic', 'topics')}
          <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
          {countLabel(stories, 'story', 'stories')}
        </p>
      </header>

      <section aria-label='All topics' className='px-[120px] pb-16 pt-6 max-md:px-4 max-md:pb-7 max-md:pt-3'>
        <div className='grid grid-cols-3 gap-10 max-md:grid-cols-1 max-md:gap-5'>
          {topics.map((topic) => (
            <TopicDirectoryCard key={topic.slug} topic={topic} />
          ))}
        </div>
      </section>
    </main>
  )
}
