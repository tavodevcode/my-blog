import { useTranslations } from 'next-intl'

// Profile Tabs EV79R del frame Author Profile (n48PY): "Stories" activo
// (Geist 14/600 + underline 2px accent) + "About"/"Saved" muted + rule.
// Presentacionales como los tabs del Home Feed (f6): texto plano, sin
// botones muertos — Stories es el único contenido real del perfil.
// i18n (f57): labels vía tabs.*.

export function AuthorProfileTabs () {
  const t = useTranslations('tabs')
  const inactive = [t('profileAbout'), t('profileSaved')]
  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm font-semibold text-text-primary'>{t('profileStories')}</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-accent-primary' />
      </div>
      {inactive.map((label) => (
        <div key={label} className='flex flex-col gap-2 pr-7'>
          <span className='font-caption text-sm text-text-muted'>{label}</span>
          <span aria-hidden='true' className='h-0.5 w-full bg-transparent' />
        </div>
      ))}
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </div>
  )
}
