import { useTranslations } from 'next-intl'
import { PostCardSkeleton } from '@/components/ui/post-card-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

// Skeleton de /author/[username] (LOADING — SKELETON de R13FeO) con la
// geometría real de la página (f12): header centrado (avatar 116, nombre,
// bio w520, stats) + grid de stories 2 col + about card 332 a la derecha.
// Es el fallback del <Suspense> de la page — NO un loading.tsx de segmento:
// un loading.tsx haría flush con HTTP 200 antes de que el notFound() del
// username inexistente pudiera responder un 404 honesto (f20).

export function AuthorProfileSkeleton () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true'>
      <p role='status' className='sr-only'>{t('authorProfile')}</p>

      {/* <768px (f22): misma geometría del frame tC60Z — avatar 92, 1 col,
          sin about card; los anchos fijos pasan a max-w-full. */}
      <div className='flex flex-col items-center gap-[18px] px-[120px] pb-10 pt-14 max-md:gap-3 max-md:px-4 max-md:pb-6 max-md:pt-7'>
        <Skeleton className='h-[116px] w-[116px] rounded-full max-md:h-[92px] max-md:w-[92px]' />
        <Skeleton className='h-10 w-[320px] rounded-md max-md:max-w-full' />
        <Skeleton className='h-4 w-[520px] rounded-md max-md:max-w-full' />
        <Skeleton className='h-3.5 w-[180px] rounded-md max-md:max-w-full' />
      </div>

      <div className='flex items-start gap-12 px-[120px] pb-[72px] pt-10 max-md:px-4 max-md:pb-7 max-md:pt-6'>
        <div className='grid flex-1 grid-cols-2 gap-x-10 gap-y-12 max-md:grid-cols-1 max-md:gap-y-8'>
          {Array.from({ length: 4 }, (_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
        <Skeleton className='h-[280px] w-[332px] shrink-0 rounded-xl max-md:hidden' />
      </div>
    </main>
  )
}
