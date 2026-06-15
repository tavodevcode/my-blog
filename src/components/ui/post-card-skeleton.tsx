import { Skeleton } from '@/components/ui/skeleton'

// Skeleton de una story card, fiel al componente reutilizable WF7s1 (Skeleton
// Post Card) del frame System States R13FeO — spec verificado vía MCP pencil
// en progress/design-refs/pencil-dark-toggle-loading.md §3. Frame vertical
// gap 14 (gap-3.5) entre todos los placeholders; color = border-subtle@50%
// (lo fija el Skeleton base). Mantiene las proporciones de PostCard (W4saxa)
// para no introducir CLS:
//   · Sk Cover  → width fill, height 180, radius-xl
//   · Sk Tag    → 64×22, radius-full
//   · Sk Line 1 → width fill, height 18, radius-md
//   · Sk Line 2 → 240×18, radius-md
//   · Sk Meta   → row gap 10 align center: avatar 28×28 full + nombre 120×13 md
// Se usa en los loading.tsx del feed, search, library, perfil de autor y topic.

export function PostCardSkeleton () {
  return (
    <div data-testid='post-card-skeleton' className='flex flex-col gap-3.5'>
      <Skeleton className='h-[180px] w-full rounded-xl' />
      <Skeleton className='h-[22px] w-16 rounded-full' />
      <Skeleton className='h-[18px] w-full rounded-md' />
      <Skeleton className='h-[18px] w-[240px] max-w-full rounded-md' />
      <div className='flex items-center gap-2.5'>
        <Skeleton className='h-7 w-7 rounded-full' />
        <Skeleton className='h-[13px] w-[120px] rounded-md' />
      </div>
    </div>
  )
}
