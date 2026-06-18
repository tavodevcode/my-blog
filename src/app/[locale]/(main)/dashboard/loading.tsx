import { useTranslations } from 'next-intl'
import { Skeleton } from '@/components/ui/skeleton'

// Loading de /dashboard (LOADING — SKELETON de R13FeO). El dashboard NO es una
// malla de story cards: es header + 3 stat cards + tabs + una Story List card
// con filas (Vspox). Reusar PostCardSkeleton mentiría sobre la forma (cover
// 180), así que el skeleton replica la geometría real reutilizando el bloque
// base Skeleton — placeholders border-subtle@50%, mismas dimensiones aprox que
// el contenido real para no introducir CLS. Ruta protegida: si no hay sesión
// el middleware redirige antes; este loading solo cubre el fetch de stats y
// stories. A <768px (frame fXa3U): stat cards compactas en fila, sin tabs. El
// TopNav y el Footer los pone el layout del grupo (main).

function StatCardSkeleton () {
  return (
    <div className='flex flex-1 flex-col gap-1.5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-7 py-6 shadow-featured max-md:items-center max-md:gap-0.5 max-md:px-3 max-md:py-3.5'>
      <Skeleton className='h-9 w-[60px] rounded-md max-md:h-7' />
      <Skeleton className='h-3.5 w-[130px] rounded-md' />
      <Skeleton className='h-3 w-[90px] rounded-md max-md:hidden' />
    </div>
  )
}

function StoryRowSkeleton () {
  return (
    <div className='flex items-center gap-4 px-7 py-[18px] max-md:px-4 max-md:py-3.5'>
      <Skeleton className='h-[18px] w-16 shrink-0 rounded-full' />
      <Skeleton className='h-4 w-[280px] max-w-full rounded-md' />
    </div>
  )
}

export default function DashboardLoading () {
  const t = useTranslations('states.loading')
  return (
    <main id='main' tabIndex={-1} aria-busy='true'>
      <p role='status' className='sr-only'>{t('dashboard')}</p>

      <header className='flex items-center justify-between px-[120px] pb-8 pt-[52px] max-md:px-4 max-md:pb-4 max-md:pt-6'>
        <div className='flex flex-col gap-2 max-md:gap-2.5'>
          <Skeleton className='h-[50px] w-[240px] rounded-md max-md:h-9' />
          <Skeleton className='h-4 w-[360px] max-w-full rounded-md' />
        </div>
        <Skeleton className='h-[42px] w-[186px] rounded-full max-md:hidden' />
      </header>

      <section aria-label={t('yourStats')} className='flex gap-8 px-[120px] pb-8 pt-2 max-md:gap-3 max-md:px-4 max-md:pb-5 max-md:pt-0'>
        {Array.from({ length: 3 }, (_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </section>

      <div className='flex gap-6 px-[120px] max-md:hidden'>
        <Skeleton className='h-7 w-[110px] rounded-full' />
        <Skeleton className='h-7 w-[110px] rounded-full' />
        <Skeleton className='h-7 w-[110px] rounded-full' />
      </div>

      <section aria-label={t('yourStories')} className='px-[120px] pb-[72px] pt-8 max-md:px-4 max-md:pb-7 max-md:pt-4'>
        <div className='rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply py-2 shadow-featured max-md:py-1.5'>
          {Array.from({ length: 4 }, (_, i) => (
            <StoryRowSkeleton key={i} />
          ))}
        </div>
      </section>
    </main>
  )
}
