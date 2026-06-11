import { MailOpen } from 'lucide-react'

// Mail Mark 64×64 de /check-email (c7b1zI): la MISMA geometry del crayon
// circle del logo (viewBox 32) escalada a 64, fill accent-secondary y
// stroke crayon 1.5 (0.75 en unidades del viewBox porque se escala ×2),
// con el lucide mail-open 28 text-primary centrado.

export function AuthMailMark () {
  return (
    <span data-slot='mail-mark' className='relative flex h-16 w-16 items-center justify-center'>
      <svg
        aria-hidden='true'
        viewBox='0 0 32 32'
        className='absolute inset-0 h-full w-full overflow-visible'
      >
        <path
          d='M16 2.2c7-0.7 13.5 4.8 13.8 13.3 0.2 8.5-5.8 14.7-14.1 14.3-7.7-0.3-13.5-5.8-13.3-14 0.2-7.8 6.6-13 13.6-13.6z'
          className='fill-accent-secondary stroke-crayon'
          strokeWidth={0.75}
          strokeLinejoin='round'
        />
      </svg>
      <MailOpen aria-hidden='true' className='relative h-7 w-7 text-text-primary' />
    </span>
  )
}
