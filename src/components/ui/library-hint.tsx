import { Bookmark } from 'lucide-react'

// Library Hint del frame Your Library (N5LvLh): icono bookmark 14
// accent-primary + guía Geist 13 muted. Es también el lenguaje del estado
// vacío (decisión en progress/explore_your_library.md: el .pen no trae
// frame vacío de Library).

export function LibraryHint () {
  return (
    <p className='flex items-center gap-2 pt-4 max-md:justify-center'>
      <Bookmark aria-hidden='true' className='h-3.5 w-3.5 text-accent-primary' />
      <span className='font-caption text-[13px] text-text-muted'>
        Tap the bookmark on any story to add it here.
      </span>
    </p>
  )
}
