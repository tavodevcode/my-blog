import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { TagPill } from '@/components/ui/tag-pill'
import { sharedElementStyle } from '@/lib/motion/view-transition-name'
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
    /** Ancla de los shared elements del crest/título (topic-*-<slug>, f25). */
    slug: string
    name: string
    description: string | null
  }
  stats: TopicStats
  related: TopicRef[]
  /** Ilustración decorativa del crest (topicCrestImage(slug)). */
  crestSrc: string
}

// <768px (M Topic Header de i0dk9h, f22): padding [28,16,20,16], gap 12,
// crest 72 rotado −2°, kicker 11/ls1.5, nombre 38, descripción 14/1.55 a
// 320w, stats 12 y solo el botón Follow topic (135×42); el frame recorta
// Share y el label RELATED (quedan solo las pills).
export function TopicHeader ({ topic, stats, related, crestSrc }: TopicHeaderProps) {
  const t = useTranslations('cards')
  const tTopic = useTranslations('topic')
  return (
    <header className='flex flex-col items-center gap-4 px-[120px] pb-9 pt-[52px] max-md:gap-3 max-md:px-4 max-md:pb-5 max-md:pt-7'>
      {/* Topic Crest: 92×92 radius-xl, rotación 2°, stroke crayon 1.5 + sombra
          (72×72 rotado −2° en el frame mobile). Shared element (f25): morfea
          entre topics (único por slug). */}
      <div
        aria-hidden='true'
        style={sharedElementStyle('topicCrest', topic.slug)}
        className='relative h-[92px] w-[92px] shrink-0 rotate-2 overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon max-md:h-[72px] max-md:w-[72px] max-md:-rotate-2'
      >
        <Image src={crestSrc} alt='' fill sizes='92px' className='object-cover' />
      </div>

      <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
        {tTopic('kicker')}
      </span>

      <h1
        className='font-heading text-[54px] font-bold leading-[1.15] text-text-primary max-md:text-[38px]'
        style={sharedElementStyle('topicTitle', topic.slug)}
      >
        {topic.name}
      </h1>

      {topic.description !== null && (
        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary max-md:w-[320px] max-md:max-w-full max-md:text-sm max-md:leading-[1.55]'>
          {topic.description}
        </p>
      )}

      <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary max-md:text-xs'>
        {t('stories', { count: stats.stories })}
        <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
        {t('writers', { count: stats.writers })}
      </p>

      {/* Follow topic/Share visuales: deshabilitados honestos (sin backend),
          mismo patrón que Follow/Message del Author Profile (f12) */}
      <div className='flex items-center gap-3.5 pt-1'>
        <Button
          disabled
          title={tTopic('followTopicUnavailable')}
          className='max-md:h-[42px] max-md:w-[135px]'
        >
          {tTopic('followTopic')}
        </Button>
        <Button
          variant='secondary'
          disabled
          title={tTopic('shareUnavailable')}
          className='max-md:hidden'
        >
          {tTopic('share')}
        </Button>
      </div>

      {related.length > 0 && (
        <div className='flex items-center gap-2.5 pt-2.5 max-md:flex-wrap max-md:justify-center max-md:gap-2 max-md:pt-1.5'>
          <span className='font-caption text-xs font-medium tracking-[1px] text-text-muted max-md:hidden'>
            {tTopic('related')}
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
