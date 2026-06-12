// Library Tabs del frame Your Library (N5LvLh): "Saved stories" activo
// (Geist 14/600 + underline 2px accent) + "Reading history"/"Highlights"
// muted + rule. Presentacionales como los tabs del Home/Topic/Author
// (f6/f12/f13): texto plano, sin botones muertos — solo existe la vista de
// guardados en esta feature.

const INACTIVE_TABS = ['Reading history', 'Highlights'] as const

export function LibraryTabs () {
  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm font-semibold text-text-primary'>Saved stories</span>
        <span aria-hidden='true' className='h-0.5 w-full bg-accent-primary' />
      </div>
      {INACTIVE_TABS.map((label) => (
        <div key={label} className='flex flex-col gap-2 pr-7'>
          <span className='font-caption text-sm text-text-muted'>{label}</span>
          <span aria-hidden='true' className='h-0.5 w-full bg-transparent' />
        </div>
      ))}
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </div>
  )
}
