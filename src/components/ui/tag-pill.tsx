import type { HTMLAttributes } from 'react'

// Fiel a n2Hj0 del frame Components (gd7Nc): fill accent-secondary,
// radius-full, padding 5/14, label Geist 12 medium + trazo crayon.
// Estructura exacta en progress/explore_ui_core_components.md.
// `tone='featured'` es la variante del Featured Card de Home (OCTnb):
// mismo pill con fill accent-primary (mismo patrón de extensión que el
// `href` del Button — sin duplicar el componente).

export type TagPillTone = 'default' | 'featured'

export interface TagPillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: TagPillTone
}

const TONE_CLASSES: Record<TagPillTone, string> = {
  default: 'bg-accent-secondary',
  featured: 'bg-accent-primary',
}

export function TagPill ({ tone = 'default', className = '', children, ...rest }: TagPillProps) {
  return (
    <span
      className={`relative inline-flex items-center rounded-full ${TONE_CLASSES[tone]} px-3.5 py-[5px] font-caption text-xs font-medium text-text-primary ${className}`.trim()}
      {...rest}
    >
      {children}
      <svg
        aria-hidden='true'
        viewBox='0 0 100 26'
        preserveAspectRatio='none'
        className='pointer-events-none absolute inset-0 h-full w-full overflow-visible text-crayon'
        fill='none'
      >
        <path
          d='M14 1.8c21-1 51 0.8 73-0.2 8-0.4 11.8 4.4 11.4 11.4-0.4 6.5-3.9 11.6-12.4 11.2-24 1.4-50-0.6-71 0.4-8 0.5-13.6-4.1-13.2-11.4 0.3-6.7 4.7-11 12.2-11.4z'
          stroke='currentColor'
          strokeWidth={1.2}
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    </span>
  )
}
