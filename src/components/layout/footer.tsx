// Fiel a la sección Footer `lrZTn` del frame Home (ogQAa): rule 1px
// border-subtle + UNA fila space-between (logo | links | copyright).
// Estructura exacta en progress/explore_top_nav_footer_layout.md.

// A-003: el diseño dibuja estos enlaces pero no existe destino real para
// ninguno (no hay páginas Help/Privacy/Terms ni feed RSS). En vez de href='#'
// (que mentía: navegaba al top), se renderizan como botones deshabilitados
// honestos —mismo patrón que Follow/Subscribe— con title explicativo.
const FOOTER_LINKS = ['Help', 'Privacy', 'Terms', 'RSS'] as const

export function Footer () {
  return (
    <footer className='flex w-full flex-col gap-6 px-30 pb-12'>
      <div aria-hidden='true' className='h-px w-full bg-border-subtle' />
      <div className='flex w-full items-center justify-between'>
        <span className='flex items-center gap-2'>
          {/* Mark xOYhy: círculo liso 20px accent-primary, sin stroke crayon */}
          <span aria-hidden='true' className='h-5 w-5 rounded-full bg-accent-primary' />
          <span className='font-heading text-lg font-bold text-text-primary'>gusblog</span>
        </span>
        <nav aria-label='Footer'>
          <ul className='flex items-center gap-6'>
            {FOOTER_LINKS.map((label) => (
              <li key={label}>
                <button
                  type='button'
                  disabled
                  title={`${label} is not available yet`}
                  className='font-caption text-[13px] text-text-muted'
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p className='font-caption text-[13px] text-text-muted'>© 2026 gusblog</p>
      </div>
    </footer>
  )
}
