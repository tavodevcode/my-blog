import { useTranslations } from 'next-intl'
import { Skeleton } from '@/components/ui/skeleton'

// Loading de /topics (LOADING — SKELETON de R13FeO). El índice no es una malla
// de story cards (sin portadas): cada item es una Topic Card (badge + nombre +
// descripción). Reusar PostCardSkeleton mentiría sobre la forma (cover 180), así
// que el skeleton replica la geometría real de la topic card reutilizando el
// bloque base Skeleton — placeholders border-subtle@50%, mismas dimensiones
// aprox que la card real para no introducir CLS. Header centrado y grid de 3
// columnas con gap 10 como la page; a <768px pasa a 1 columna. El TopNav y el
// Footer los pone el layout del grupo (main).

function TopicCardSkeleton () {
  return (
    <div className='flex flex-col gap-3 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-7 py-7 shadow-featured max-md:gap-2.5 max-md:p-[18px]'>
      <div className='flex items-center justify-between gap-3'>
        <Skeleton className='h-[26px] w-[80px] rounded-full' />
        <Skeleton className='h-[18px] w-[18px] shrink-0 rounded-md' />
      </div>
      <Skeleton className='h-[22px] w-[160px] rounded-md max-md:h-[18px]' />
      <Skeleton className='h-3.5 w-full rounded-md' />
      <Skeleton className='h-3.5 w-[180px] max-w-full rounded-md' />
    </div>
  )
}

export default function TopicsLoading () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true'>
      <p role='status' className='sr-only'>{t('topics')}</p>

      <header className='flex flex-col items-center gap-3.5 px-[120px] pb-10 pt-[52px] max-md:gap-2.5 max-md:px-4 max-md:pb-5 max-md:pt-7'>
        <Skeleton className='h-3.5 w-[90px] rounded-md' />
        <Skeleton className='h-[58px] w-[200px] rounded-md max-md:h-10' />
        <Skeleton className='h-4 w-[520px] max-w-full rounded-md' />
      </header>

      <section aria-label={t('allTopics')} className='px-[120px] pb-16 pt-6 max-md:px-4 max-md:pb-7 max-md:pt-3'>
        <div className='grid grid-cols-3 gap-10 max-md:grid-cols-1 max-md:gap-5'>
          {Array.from({ length: 6 }, (_, i) => (
            <TopicCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </main>
  )
}
