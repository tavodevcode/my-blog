// Nav Wavy Rule gtefR del .pen: línea separadora dibujada a mano, estirada
// al 100% del ancho del contenedor (preserveAspectRatio="none"). Vivía
// inline en TopNav (f3); la f21 la extrae para reutilizarla en MobileNav
// (regla inferior de PvN67) y TabBar (regla superior de ggg9M) sin duplicar
// el trazo, según la convención "el crayon se implementa una sola vez".

export interface WavyRuleProps {
  /** Borde del contenedor al que se pega la regla. */
  position?: 'top' | 'bottom'
}

export function WavyRule ({ position = 'bottom' }: WavyRuleProps) {
  const positionClass = position === 'top' ? 'top-0' : 'bottom-0'
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 1440 3'
      preserveAspectRatio='none'
      className={`pointer-events-none absolute inset-x-0 ${positionClass} h-[3px] w-full text-border-subtle`}
      fill='none'
    >
      <path
        d='M0 1.5c240-1 480 1 720 0 240-1 480 1 720 0'
        stroke='currentColor'
        strokeWidth={1.2}
        strokeLinecap='round'
      />
    </svg>
  )
}
