import { useTranslations } from 'next-intl'

// Library Tabs del frame Your Library (N5LvLh): "Saved stories" activo
// (Geist 14/600 + underline 2px accent) + "Reading history"/"Highlights"
// muted + rule. Presentacionales como los tabs del Home/Topic/Author
// (f6/f12/f13): texto plano, sin botones muertos — solo existe la vista de
// guardados en esta feature. En mobile (frame XUkWY, f22) los labels son los
// cortos del diseño: Saved / History / Highlights (dos spans responsive,
// mismo patrón de recorte por frame que la f21/f22A). i18n (f57): labels
// desde tabs.library* (largo/corto por locale).

export function LibraryTabs () {
  const t = useTranslations('tabs')
  const inactiveTabs = [
    { key: 'history', desktop: t('libraryHistory'), mobile: t('libraryHistoryShort') },
    { key: 'highlights', desktop: t('libraryHighlights'), mobile: t('libraryHighlights') },
  ] as const

  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm font-semibold text-text-primary max-md:hidden'>{t('librarySaved')}</span>
        <span className='hidden font-caption text-sm font-semibold text-text-primary max-md:inline'>{t('librarySavedShort')}</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-accent-primary' />
      </div>
      {inactiveTabs.map((tab) => (
        <div key={tab.key} className='flex flex-col gap-2 pr-7'>
          {tab.desktop === tab.mobile
            ? <span className='font-caption text-sm text-text-muted'>{tab.desktop}</span>
            : (
              <>
                <span className='font-caption text-sm text-text-muted max-md:hidden'>{tab.desktop}</span>
                <span className='hidden font-caption text-sm text-text-muted max-md:inline'>{tab.mobile}</span>
              </>
              )}
          <span aria-hidden='true' className='h-0.5 w-full bg-transparent' />
        </div>
      ))}
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </div>
  )
}
