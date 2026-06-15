import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'
import { TransitionLink } from '@/components/ui/transition-link'

// Fiel a EyXGJ (primary) / jMLFa (secondary) del frame Components (gd7Nc).
// Estructura exacta en progress/explore_ui_core_components.md.

export type ButtonVariant = 'primary' | 'secondary'

interface ButtonStyleProps {
  variant?: ButtonVariant
}

export interface ButtonAsButtonProps
  extends ButtonStyleProps, ButtonHTMLAttributes<HTMLButtonElement> {
  href?: undefined
}

// Con `href` el botón navega (<Link>) conservando el mismo efecto crayon:
// el diseño usa botones-enlace en el Top Nav (Write / Sign in / Get started)
// y la convención prohíbe duplicar el crayon ad hoc.
export interface ButtonAsLinkProps
  extends ButtonStyleProps, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string
}

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent-primary text-text-inverse',
  secondary: 'bg-surface-card text-text-primary',
}

// Trazos decorativos del efecto crayon: dos paths del .pen (viewBox 200×48)
// que se estiran al tamaño del botón (preserveAspectRatio="none").
function CrayonStrokes () {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 200 48'
      preserveAspectRatio='none'
      className='pointer-events-none absolute inset-0 h-full w-full overflow-visible text-crayon'
      fill='none'
    >
      <path
        d='M26 3.5c44-2 99 1.5 146-0.5 16-0.8 25.5 9 25 21-0.5 12-8 21.5-24 20.8-45 2.7-101-1.3-145 0.7-15 0.8-25.5-8.5-24.8-21 0.6-12.5 8.8-20 22.8-21z'
        stroke='currentColor'
        strokeWidth={2}
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M30 6c45-2 95 1 138-1m-136 37.5c48 3 96-1 138 1m25.5-26.5c1.3 5 0.8 13-3 19.5m-187-6c-1.5-4.5-1-13 3-19.5'
        stroke='currentColor'
        strokeWidth={1.2}
        strokeLinecap='round'
        opacity={0.25}
      />
    </svg>
  )
}

export function Button (props: ButtonProps) {
  const variant = props.variant ?? 'primary'
  const classes = `motion-press relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-text-primary px-6 py-3 font-body text-[15px] font-semibold shadow-crayon ${VARIANT_CLASSES[variant]} ${props.className ?? ''}`.trim()

  if (props.href !== undefined) {
    const { variant: _variant, className: _className, href, children, ...rest } = props
    return (
      <TransitionLink href={href} className={classes} {...rest}>
        {children}
        <CrayonStrokes />
      </TransitionLink>
    )
  }

  const { variant: _variant, className: _className, href: _href, children, ...rest } = props
  return (
    <button className={classes} {...rest}>
      {children}
      <CrayonStrokes />
    </button>
  )
}
