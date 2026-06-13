// Crayon Circle dsK0V del Logo Mark (path 32×32 del .pen): círculo dibujado
// a mano con fill accent-primary + stroke crayon 1.5. Vivía inline en TopNav
// (f3); la f21 lo extrae para reutilizarlo en el logo del MobileNav (26px,
// PvN67) y en el botón Write del TabBar (46px, ggg9M). El SVG se estira al
// tamaño del span contenedor, así que el diámetro lo decide quien lo usa.

export function CrayonCircle () {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 32 32'
      className='absolute inset-0 h-full w-full overflow-visible'
    >
      <path
        d='M16 2.2c7-0.7 13.5 4.8 13.8 13.3 0.2 8.5-5.8 14.7-14.1 14.3-7.7-0.3-13.5-5.8-13.3-14 0.2-7.8 6.6-13 13.6-13.6z'
        className='fill-accent-primary stroke-crayon'
        strokeWidth={1.5}
        strokeLinejoin='round'
      />
    </svg>
  )
}
