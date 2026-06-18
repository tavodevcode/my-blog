import { useTranslations } from 'next-intl'

// Topic Tabs x7HkUC del frame Topic Page (G1iXn): "Trending" activo
// (Geist 14/600 + underline accent) + "Latest"/"Best of the month" muted +
// rule. Presentacionales como los tabs del Home Feed (f6) y del Author
// Profile (f12): texto plano, sin botones muertos. El grid de la página se
// ordena por claps desc para que el tab activo Trending sea honesto
// (decisión en progress/explore_topic_page.md). i18n (f57): labels vía tabs.*.

export function TopicTabs () {
  const t = useTranslations('tabs')
  const inactive = [t('topicLatest'), t('topicBestOfMonth')]
  return (
    <div className='flex items-end'>
      <div className='flex flex-col gap-2 pr-7'>
        <span className='font-caption text-sm font-semibold text-text-primary'>{t('topicTrending')}</span>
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
