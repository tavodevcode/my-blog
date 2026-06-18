import { useTranslations } from 'next-intl'
import { PostCardSkeleton } from '@/components/ui/post-card-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

// Loading de /search (LOADING — SKELETON de R13FeO, componente WF7s1):
// reproduce la geometría real de la page (search/page.tsx) para no introducir
// CLS — Search Head centrado (Big Search Field 46h + línea de contador) y la
// malla STORIES de 3 columnas con el gap del FeedGrid (gap-x-10 gap-y-12).
// A <768px sigue el frame qadJm: campo full-width y 1 columna. El TopNav y el
// Footer los pone el layout del grupo (main).

export default function SearchLoading () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true' className='max-md:flex max-md:min-h-full max-md:flex-col'>
      <p role='status' className='sr-only'>{t('search')}</p>

      <div className='flex flex-col items-center gap-3.5 px-[120px] pb-9 pt-12 max-md:gap-2.5 max-md:px-4 max-md:pb-4 max-md:pt-3'>
        <Skeleton className='h-[52px] w-[560px] max-w-full rounded-full max-md:h-[46px]' />
        <Skeleton className='h-3.5 w-[200px] rounded-md' />
      </div>

      <div className='px-[120px] pb-[72px] pt-4 max-md:px-4 max-md:pb-7 max-md:pt-2'>
        <div className='grid grid-cols-3 gap-x-10 gap-y-12 max-md:grid-cols-1 max-md:gap-y-8'>
          {Array.from({ length: 6 }, (_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </main>
  )
}
