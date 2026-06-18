import { useTranslations } from 'next-intl'
import { PostCardSkeleton } from '@/components/ui/post-card-skeleton'

// Loading de la Home (LOADING — SKELETON de R13FeO): mientras se resuelve
// el feed se muestra la malla de story cards fantasma con las medidas del
// grid real (grid-cols-3, gap 40/48 de FeedGrid). Vive en el route group
// (home) a propósito: scoped SOLO a `/`. Un loading.tsx a nivel de grupo
// (main) envolvería también las rutas con notFound() (/post, /author,
// /topic) y el streaming las degradaría a soft-404 con HTTP 200. El TopNav
// y el Footer siguen visibles: los pone el layout del grupo (main).

export default function HomeLoading () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true' className='px-[120px] pb-[72px] pt-[72px]'>
      <p role='status' className='sr-only'>{t('stories')}</p>
      <div className='grid grid-cols-3 gap-x-10 gap-y-12'>
        {Array.from({ length: 6 }, (_, i) => (
          <PostCardSkeleton key={i} />
        ))}
      </div>
    </main>
  )
}
