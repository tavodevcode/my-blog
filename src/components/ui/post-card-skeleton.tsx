import { Skeleton } from '@/components/ui/skeleton'

// Skeleton de una story card (LOADING — SKELETON del frame System States
// R13FeO), con las mismas proporciones que PostCard (W4saxa): cover 220
// radius-xl, tag pill, línea larga + línea media y fila meta con círculo de
// avatar + línea corta. Se usa en los loading.tsx del feed, perfil de autor
// y topic.

export function PostCardSkeleton () {
  return (
    <div data-testid='post-card-skeleton' className='flex flex-col gap-4'>
      <Skeleton className='h-[220px] w-full rounded-xl' />
      <div className='flex flex-col gap-2.5'>
        <Skeleton className='h-[26px] w-[88px] rounded-full' />
        <Skeleton className='h-5 w-full rounded-md' />
        <Skeleton className='h-5 w-3/5 rounded-md' />
      </div>
      <div className='flex items-center gap-2.5'>
        <Skeleton className='h-7 w-7 rounded-full' />
        <Skeleton className='h-3.5 w-[120px] rounded-md' />
      </div>
    </div>
  )
}
