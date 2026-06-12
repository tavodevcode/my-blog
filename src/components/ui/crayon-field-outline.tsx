// Outline crayon de pills y campos de las pantallas auth (WLzu1/c5vZ7X):
// el MISMO path del .pen que usan el Search Pill del nav y el input de la
// newsletter (viewBox 320×44, stroke 1.3), estirado al tamaño real del
// contenedor con preserveAspectRatio="none". Compartido aquí para no
// duplicarlo en toggle + 5 campos (convención: el crayon se define una vez).
// El Big Search Field de /search (LA8cn) usa el mismo path con stroke 1.4.

export interface CrayonFieldOutlineProps {
  strokeWidth?: number
}

export function CrayonFieldOutline ({ strokeWidth = 1.3 }: CrayonFieldOutlineProps) {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 320 44'
      preserveAspectRatio='none'
      className='pointer-events-none absolute inset-0 h-full w-full overflow-visible text-crayon'
      fill='none'
    >
      <path
        d='M22 3c68-1.5 208 1 276-0.5 12-0.5 19 6.5 18.5 19.5-0.5 11-6.5 19.5-19.5 19-67 2.5-202-0.5-273 1-12 0.6-20.5-6-20-19.5 0.4-12.5 7-18.9 18-19.5z'
        stroke='currentColor'
        strokeWidth={strokeWidth}
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}
