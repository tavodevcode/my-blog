import { useTranslations } from 'next-intl'
import { PostCardSkeleton } from '@/components/ui/post-card-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

// Skeleton de /topic/[slug] (LOADING — SKELETON de R13FeO) con la geometría
// real de la página (f13): header centrado (crest 92 radius-xl, kicker,
// nombre, descripción w520) + grid de stories 3 col. Es el fallback del
// <Suspense> de la page — NO un loading.tsx de segmento: un loading.tsx
// haría flush con HTTP 200 antes de que el notFound() del slug inexistente
// pudiera responder un 404 honesto (f20).

export function TopicSkeleton () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true'>
      <p role='status' className='sr-only'>{t('topic')}</p>

      {/* <768px (f22): misma geometría del frame i0dk9h — crest 72, 1 col;
          los anchos fijos pasan a max-w-full. */}
      <div className='flex flex-col items-center gap-4 px-[120px] pb-9 pt-[52px] max-md:gap-3 max-md:px-4 max-md:pb-5 max-md:pt-7'>
        <Skeleton className='h-[92px] w-[92px] rounded-xl max-md:h-[72px] max-md:w-[72px]' />
        <Skeleton className='h-3.5 w-[60px] rounded-md' />
        <Skeleton className='h-12 w-[360px] rounded-md max-md:max-w-full' />
        <Skeleton className='h-4 w-[520px] rounded-md max-md:max-w-full' />
      </div>

      <div className='grid grid-cols-3 gap-x-10 gap-y-12 px-[120px] pb-[72px] pt-9 max-md:grid-cols-1 max-md:gap-y-8 max-md:px-4 max-md:pb-7 max-md:pt-4'>
        {Array.from({ length: 6 }, (_, i) => (
          <PostCardSkeleton key={i} />
        ))}
      </div>
    </main>
  )
}
