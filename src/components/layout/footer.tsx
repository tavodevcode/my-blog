import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/ui/transition-link'

// Fiel a la sección Footer `lrZTn` del frame Home (ogQAa): rule 1px
// border-subtle + UNA fila space-between (logo | links | copyright).
// Estructura exacta en progress/explore_top_nav_footer_layout.md.

// Help/Privacy/Terms son páginas reales (feature 55); RSS es el feed real en
// /feed.xml. Help/Privacy/Terms navegan con TransitionLink (navegación SPA);
// RSS es un recurso (el XML del feed), no una vista de la app, así que va con un
// <a> normal — TransitionLink lo dejaría caer a navegación nativa de todos modos.
//
// i18n (feature 56): labels vía useTranslations('footer') (Server Component
// síncrono); el copyright usa el placeholder ICU {year}. El feed sigue en
// /feed.xml (la versión por locale es f57).
const LINK_CLASS = 'font-caption text-[13px] text-text-muted'

const NAV_LINKS = [
  { labelKey: 'help', href: '/help' },
  { labelKey: 'privacy', href: '/privacy' },
  { labelKey: 'terms', href: '/terms' },
] as const

export function Footer () {
  const t = useTranslations('footer')

  return (
    <footer className='flex w-full flex-col gap-6 px-30 pb-12'>
      <div aria-hidden='true' className='h-px w-full bg-border-subtle' />
      <div className='flex w-full items-center justify-between'>
        <span className='flex items-center gap-2'>
          {/* Mark xOYhy: círculo liso 20px accent-primary, sin stroke crayon */}
          <span aria-hidden='true' className='h-5 w-5 rounded-full bg-accent-primary' />
          <span className='font-heading text-lg font-bold text-text-primary'>gusblog</span>
        </span>
        <nav aria-label={t('label')}>
          <ul className='flex items-center gap-6'>
            {NAV_LINKS.map(({ labelKey, href }) => (
              <li key={labelKey}>
                <TransitionLink href={href} className={LINK_CLASS}>
                  {t(labelKey)}
                </TransitionLink>
              </li>
            ))}
            <li>
              <a href='/feed.xml' type='application/rss+xml' className={LINK_CLASS}>
                {t('rss')}
              </a>
            </li>
          </ul>
        </nav>
        <p className='font-caption text-[13px] text-text-muted'>{t('copyright', { year: 2026 })}</p>
      </div>
    </footer>
  )
}
