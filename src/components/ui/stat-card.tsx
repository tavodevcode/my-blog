import type { ReactNode } from 'react'

// Stat Card del Writer Dashboard (frame Vspox, hijos de hD88u): surface-card
// + grano de papel, radius-xl, sombra doble del repo (shadow-featured),
// padding [24,28], gap 6. Fila superior space-between: número Playfair 36/700
// + icono lucide 20 accent-primary (lo pasa la page como nodo aria-hidden).
// Label Geist 13 secondary y delta Geist 12 accent-primary — la delta es
// OPCIONAL y siempre derivada de datos reales (decisión 1 del explore:
// nunca porcentajes inventados; si no aporta, se omite). En mobile (frame
// fXa3U, f22) la card es compacta y centrada: padding [14,12], gap 2,
// número 24 sin icono ni delta (el frame solo dibuja cifra + label).

export interface StatCardProps {
  value: number
  label: string
  icon: ReactNode
  delta?: string
}

export function StatCard ({ value, label, icon, delta }: StatCardProps) {
  return (
    <article className='flex flex-1 flex-col gap-1.5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-7 py-6 shadow-featured max-md:items-center max-md:gap-0.5 max-md:px-3 max-md:py-3.5'>
      <div className='flex items-center justify-between text-accent-primary max-md:justify-center'>
        <span className='font-heading text-4xl font-bold leading-[1.15] text-text-primary max-md:text-2xl'>
          {value.toLocaleString('en-US')}
        </span>
        <span className='flex max-md:hidden'>{icon}</span>
      </div>
      <span className='font-caption text-[13px] text-text-secondary max-md:text-center max-md:text-[11px]'>{label}</span>
      {delta !== undefined && (
        <span className='font-caption text-xs text-accent-primary max-md:hidden'>{delta}</span>
      )}
    </article>
  )
}
