import type { HTMLAttributes } from 'react'
import { TransitionLink } from '@/components/ui/transition-link'

// Fiel a n2Hj0 del frame Components (gd7Nc): fill accent-secondary,
// radius-full, padding 5/14, label Geist 12 medium + trazo crayon.
// Estructura exacta en progress/explore_ui_core_components.md.
// `tone='featured'` es la variante del Featured Card de Home (OCTnb):
// mismo pill con fill accent-primary (mismo patrón de extensión que el
// `href` del Button — sin duplicar el componente). `tone='muted'` es el
// pill "Draft" del Writer Dashboard (Vspox): fill surface-secondary.
// Con `href` el pill navega a su topic (f13: /topic/[slug]) conservando el
// mismo trazo crayon; sobre cards con stretched-link, el caller lo eleva
// con z-10 (link hermano, nunca anidado).

export type TagPillTone = 'default' | 'featured' | 'muted'

export interface TagPillProps extends HTMLAttributes<HTMLElement> {
  tone?: TagPillTone
  href?: string
}

// El label de los TRES tonos es `$text-primary` en el .pen (binding tematizado,
// verificado contra n2Hj0 en la f36): claro en dark, oscuro en light. Por
// fidelidad, todos usan `text-text-primary` (antes default/featured forzaban un
// label oscuro fijo `tag-label`/`text-on-light` que divergía del .pen en dark).
//  · default = accent-secondary, que INVIERTE con el tema → label text-primary,
//    que también invierte (11.05 light / 7.38 dark sobre accent-secondary, AA ✓).
//  · featured = accent-primary, terracota claro en AMBOS temas → label
//    text-primary: oscuro en light (AA ✓), CLARO en dark sobre accent-primary
//    (~1.7:1, < AA): desviación de fidelidad ACEPTADA (f36, ver globals.css).
//  · muted = surface-secondary, sigue al tema → label text-primary, invierte.
const TONE_CLASSES: Record<TagPillTone, string> = {
  default: 'bg-accent-secondary text-text-primary',
  featured: 'bg-accent-primary text-text-primary',
  muted: 'bg-surface-secondary text-text-primary',
}

function CrayonStroke () {
  return (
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
  )
}

export function TagPill ({ tone = 'default', href, className = '', children, ...rest }: TagPillProps) {
  const classes = `relative inline-flex items-center rounded-full ${TONE_CLASSES[tone]} px-3.5 py-[5px] font-caption text-xs font-medium ${className}`.trim()

  if (href !== undefined) {
    return (
      <TransitionLink href={href} className={classes} {...rest}>
        {children}
        <CrayonStroke />
      </TransitionLink>
    )
  }

  return (
    <span className={classes} {...rest}>
      {children}
      <CrayonStroke />
    </span>
  )
}
