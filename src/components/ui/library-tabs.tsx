// Library Tabs del frame Your Library (N5LvLh): "Saved stories" activo
// (Geist 14/600 + underline 2px accent) + "Reading history"/"Highlights"
// muted + rule. Presentacionales como los tabs del Home/Topic/Author
// (f6/f12/f13): texto plano, sin botones muertos — solo existe la vista de
// guardados en esta feature. En mobile (frame XUkWY, f22) los labels son los
// cortos del diseño: Saved / History / Highlights (dos spans responsive,
// mismo patrón de recorte por frame que la f21/f22A).

const INACTIVE_TABS = [
  { desktop: 'Reading history', mobile: 'History' },
  { desktop: 'Highlights', mobile: 'Highlights' },
] as const

export function LibraryTabs () {
  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm font-semibold text-text-primary max-md:hidden'>Saved stories</span>
        <span className='hidden font-caption text-sm font-semibold text-text-primary max-md:inline'>Saved</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-accent-primary' />
      </div>
      {INACTIVE_TABS.map((tab) => (
        <div key={tab.desktop} className='flex flex-col gap-2 pr-7'>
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
