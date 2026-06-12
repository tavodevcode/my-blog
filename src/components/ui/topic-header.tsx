import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { TagPill } from '@/components/ui/tag-pill'
import type { TopicRef, TopicStats } from '@/lib/topic-insights'

// Topic Header maRqd del frame Topic Page (G1iXn): crest 92 rotado 2° con
// combo crayon, kicker TOPIC, nombre Playfair 54, descripción Inter 16 w520,
// stats y acciones. Decisiones en progress/explore_topic_page.md: stats
// REALES "N stories · N writers" (sin followers fake), crest decorativo
// determinista (lib/topic-crest), Follow topic/Share deshabilitados honestos
// y RELATED real por co-ocurrencia (omitido si no hay). Componente puro:
// recibe todo por props, cero fetching.

export interface TopicHeaderProps {
  topic: {
    name: string
    description: string | null
  }
  stats: TopicStats
  related: TopicRef[]
  /** Ilustración decorativa del crest (topicCrestImage(slug)). */
  crestSrc: string
}

function countLabel (count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function TopicHeader ({ topic, stats, related, crestSrc }: TopicHeaderProps) {
  return (
    <header className='flex flex-col items-center gap-4 px-[120px] pb-9 pt-[52px]'>
      {/* Topic Crest: 92×92 radius-xl, rotación 2°, stroke crayon 1.5 + sombra */}
      <div
        aria-hidden='true'
        className='relative h-[92px] w-[92px] shrink-0 rotate-2 overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon'
      >
        <Image src={crestSrc} alt='' fill sizes='92px' className='object-cover' />
      </div>

      <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted'>
        TOPIC
      </span>

      <h1 className='font-heading text-[54px] font-bold leading-[1.15] text-text-primary'>
        {topic.name}
      </h1>

      {topic.description !== null && (
        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary'>
          {topic.description}
        </p>
      )}

      <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary'>
        {countLabel(stats.stories, 'story', 'stories')}
        <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
        {countLabel(stats.writers, 'writer', 'writers')}
      </p>

      {/* Follow topic/Share visuales: deshabilitados honestos (sin backend),
          mismo patrón que Follow/Message del Author Profile (f12) */}
      <div className='flex items-center gap-3.5 pt-1'>
        <Button disabled title='Following topics is not available yet'>
          Follow topic
        </Button>
        <Button variant='secondary' disabled title='Sharing is not available yet'>
          Share
        </Button>
      </div>

      {related.length > 0 && (
        <div className='flex items-center gap-2.5 pt-2.5'>
          <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted'>
            RELATED
          </span>
          {related.map((relatedTopic) => (
            <TagPill key={relatedTopic.slug} href={`/topic/${relatedTopic.slug}`}>
              {relatedTopic.name}
            </TagPill>
          ))}
        </div>
      )}
    </header>
  )
}
