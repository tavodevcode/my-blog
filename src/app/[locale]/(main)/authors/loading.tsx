import { useTranslations } from 'next-intl'
import { Skeleton } from '@/components/ui/skeleton'

// Loading de /authors (LOADING — SKELETON de R13FeO). El directorio NO es una
// malla de story cards (no hay portadas): cada item es una Author Card
// centrada con avatar 76, nombre, bio y stats (J27HlC). Reusar
// PostCardSkeleton aquí mentiría sobre la forma (cover 180), así que el
// skeleton replica la geometría real de la author card reutilizando el bloque
// base Skeleton — placeholders border-subtle@50%, mismas dimensiones aprox que
// la card real para no introducir CLS. Header centrado (kicker + título 54 +
// descripción) y grid de 3 columnas con gap 10 como la page. A <768px (frame
// xUDZJ) las cards pasan a fila full-width en 1 columna. El TopNav y el Footer
// los pone el layout del grupo (main).

function AuthorCardSkeleton () {
  return (
    <div className='flex flex-col items-center gap-2.5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-7 py-8 shadow-featured max-md:flex-row max-md:gap-3.5 max-md:p-[18px]'>
      <Skeleton className='h-[76px] w-[76px] shrink-0 rounded-full max-md:h-[62px] max-md:w-[62px]' />
      <div className='flex flex-col items-center gap-2.5 max-md:flex-1 max-md:items-start max-md:gap-1.5'>
        <Skeleton className='h-[22px] w-[140px] rounded-md max-md:h-[18px]' />
        <Skeleton className='h-3.5 w-[200px] max-w-full rounded-md' />
        <Skeleton className='h-3 w-[120px] rounded-md' />
      </div>
    </div>
  )
}

export default function AuthorsLoading () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true'>
      <p role='status' className='sr-only'>{t('authors')}</p>

      <header className='flex flex-col items-center gap-3.5 px-[120px] pb-10 pt-[52px] max-md:gap-2.5 max-md:px-4 max-md:pb-5 max-md:pt-7'>
        <Skeleton className='h-3.5 w-[80px] rounded-md' />
        <Skeleton className='h-[58px] w-[220px] rounded-md max-md:h-10' />
        <Skeleton className='h-4 w-[520px] max-w-full rounded-md' />
      </header>

      <section aria-label={t('allAuthors')} className='px-[120px] pb-16 pt-6 max-md:px-4 max-md:pb-7 max-md:pt-3'>
        <div className='grid grid-cols-3 gap-10 max-md:grid-cols-1 max-md:gap-5'>
          {Array.from({ length: 6 }, (_, i) => (
            <AuthorCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </main>
  )
}
