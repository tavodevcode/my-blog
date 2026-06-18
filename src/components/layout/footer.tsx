import { TransitionLink } from '@/components/ui/transition-link'

// Fiel a la sección Footer `lrZTn` del frame Home (ogQAa): rule 1px
// border-subtle + UNA fila space-between (logo | links | copyright).
// Estructura exacta en progress/explore_top_nav_footer_layout.md.

// Help/Privacy/Terms son páginas reales (feature 55); RSS es el feed real en
// /feed.xml. Help/Privacy/Terms navegan con TransitionLink (navegación SPA);
// RSS es un recurso (el XML del feed), no una vista de la app, así que va con un
// <a> normal — TransitionLink lo dejaría caer a navegación nativa de todos modos.
const LINK_CLASS = 'font-caption text-[13px] text-text-muted'

const NAV_LINKS = [
  { label: 'Help', href: '/help' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
] as const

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
            {NAV_LINKS.map(({ label, href }) => (
              <li key={label}>
                <TransitionLink href={href} className={LINK_CLASS}>
                  {label}
                </TransitionLink>
              </li>
            ))}
            <li>
              <a href='/feed.xml' type='application/rss+xml' className={LINK_CLASS}>
                RSS
              </a>
            </li>
          </ul>
        </nav>
        <p className='font-caption text-[13px] text-text-muted'>© 2026 gusblog</p>
      </div>
    </footer>
  )
}
