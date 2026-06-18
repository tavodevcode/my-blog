import { useTranslations } from 'next-intl'
import { PostCardSkeleton } from '@/components/ui/post-card-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

// Loading de /library (LOADING — SKELETON de R13FeO, componente WF7s1):
// reproduce la geometría de la page (library/page.tsx) para no introducir
// CLS — header "Your library" (título 44 + descripción), fila de tabs y la
// malla de 3 columnas de cards guardadas (gap-x-10 gap-y-12). A <768px sigue
// el frame XUkWY: 1 columna. Ruta protegida: si no hay sesión el middleware
// redirige antes de llegar aquí; este loading solo cubre el fetch de los
// bookmarks. El TopNav y el Footer los pone el layout del grupo (main).

export default function LibraryLoading () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true'>
      <p role='status' className='sr-only'>{t('library')}</p>

      <header className='flex flex-col gap-3 px-[120px] pb-8 pt-[52px] max-md:gap-1.5 max-md:px-4 max-md:pb-4 max-md:pt-6'>
        <Skeleton className='h-[50px] w-[280px] rounded-md max-md:h-9' />
        <Skeleton className='h-4 w-[420px] max-w-full rounded-md max-md:hidden' />
      </header>

      <div className='flex gap-6 px-[120px] max-md:px-4'>
        <Skeleton className='h-7 w-[120px] rounded-full' />
        <Skeleton className='h-7 w-[120px] rounded-full' />
      </div>

      <section aria-label={t('savedStories')} className='px-[120px] pb-[72px] pt-9 max-md:px-4 max-md:pb-7 max-md:pt-5'>
        <div className='grid grid-cols-3 gap-x-10 gap-y-12 max-md:grid-cols-1 max-md:gap-y-8'>
          {Array.from({ length: 6 }, (_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </main>
  )
}
