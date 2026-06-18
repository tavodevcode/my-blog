'use client'

import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

// Selector de idioma (feature 56). NO hay frame Pencil para este control: es una
// extensión fuera del diseño, como el UserMenu (f37) y el propio ThemeToggle.
// Se estila con tokens existentes (mismos que theme-toggle: border-border-subtle,
// bg-surface-secondary, bg-surface-card, text-accent-text, text-text-muted) como
// un segmented control "ES | EN" tipo píldora, pareja visual del toggle.
//
// Comportamiento: cambia el locale conservando la ruta lógica vía
// router.replace(pathname, {locale}) del router de next-intl. Va DIRECTO (no por
// el TransitionRouterProvider), así NO abre una View Transition que quedaría
// colgada al no cambiar el pathname lógico (solo cambia el prefijo).

type Locale = typeof routing.locales[number]

const LABEL_KEYS: Record<Locale, 'spanish' | 'english'> = {
  es: 'spanish',
  en: 'english',
}

const FULL_LABEL_KEYS: Record<Locale, 'spanishFull' | 'englishFull'> = {
  es: 'spanishFull',
  en: 'englishFull',
}

export function LanguageSwitcher () {
  const t = useTranslations('languageSwitcher')
  const locale = useLocale() as Locale
  // Path SIN prefijo (p. ej. '/post/x'): next-intl reescribe el prefijo al cambiar.
  const pathname = usePathname()
  const router = useRouter()

  function switchTo (next: Locale) {
    if (next === locale) return
    router.replace(pathname, { locale: next })
  }

  return (
    <div
      role='group'
      aria-label={t('label')}
      className='flex shrink-0 items-center gap-0.5 rounded-full border border-border-subtle bg-surface-secondary p-[3px]'
    >
      {routing.locales.map((option) => {
        const active = option === locale
        return (
          <button
            key={option}
            type='button'
            aria-pressed={active}
            aria-label={t(FULL_LABEL_KEYS[option])}
            onClick={() => switchTo(option)}
            className={`flex h-6 items-center rounded-full px-2 font-caption text-xs font-semibold transition-colors ${
              active
                ? 'bg-surface-card text-accent-text shadow-(--shadow-toggle-knob)'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {t(LABEL_KEYS[option])}
          </button>
        )
      })}
    </div>
  )
}
