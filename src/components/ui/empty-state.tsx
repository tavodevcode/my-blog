import { Telescope } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

// Empty state global (EMPTY — FOLLOWING FEED del frame System States
// R13FeO): card surface-card radius-xl, círculo accent-secondary con icono
// (telescopio en el diseño), título Playfair, texto Inter centrado y acción
// opcional (Button secondary "Find writers" en el frame). Componente puro:
// el copy, el icono y la acción llegan por props.

export interface EmptyStateProps {
  title: string
  description: string
  /** Icono del círculo accent-secondary. Por defecto, el telescopio de R13FeO. */
  icon?: LucideIcon
  /** Nivel del título: h2 dentro de una página, h1 si la card ES la página. */
  headingLevel?: 'h1' | 'h2'
  /** Acción opcional bajo el texto (p. ej. un Button). */
  children?: ReactNode
}

export function EmptyState ({
  title,
  description,
  icon: Icon = Telescope,
  headingLevel: Heading = 'h2',
  children,
}: EmptyStateProps) {
  return (
    <div className='flex flex-col items-center gap-4 rounded-xl bg-surface-card px-14 py-[52px] text-center'>
      <span
        aria-hidden='true'
        className='flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accent-secondary'
      >
        <Icon className='h-8 w-8 text-text-primary' strokeWidth={1.5} />
      </span>

      <Heading className='font-heading text-[28px] font-bold leading-[1.2] text-text-primary'>
        {title}
      </Heading>

      <p className='max-w-[440px] font-body text-[15px] leading-[1.6] text-text-secondary'>
        {description}
      </p>

      {children !== undefined && <div className='pt-1.5'>{children}</div>}
    </div>
  )
}
