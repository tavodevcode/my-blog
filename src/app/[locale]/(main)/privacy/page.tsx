import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { localizedAlternates } from '@/lib/seo/alternates'

// Privacy estática (feature 55): sin frame Pencil, sigue el molde de /about
// (hero + secciones de prosa con tokens). Política genérica y honesta para un
// blog de lectura/escritura. Es boilerplate sensato que el equipo (o su asesoría
// legal) ajustará — no pretende ser asesoramiento legal. El Nav y el Footer los
// pone el layout (main). i18n (f57): copy (pages.privacy) y metadata localizados.

interface PolicySection { heading: string, paragraphs: readonly string[] }

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'pages.privacy' })
  return {
    title: t('title'),
    description: t('intro'),
    alternates: localizedAlternates(locale, '/privacy'),
  }
}

export default function PrivacyPage () {
  const t = useTranslations('pages.privacy')
  const sections = t.raw('sections') as PolicySection[]
  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-[18px] px-[120px] pb-12 pt-14 max-md:gap-3.5 max-md:px-4 max-md:pb-6 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          {t('kicker')}
        </span>
        <h1 className='w-[720px] text-center font-heading text-[50px] font-bold leading-[1.15] text-text-primary max-md:w-full max-md:text-[32px] max-md:leading-[1.18]'>
          {t('title')}
        </h1>
        <p className='w-[580px] text-center font-body text-[17px] leading-[1.7] text-text-secondary max-md:w-[330px] max-md:max-w-full max-md:text-sm max-md:leading-[1.6]'>
          {t('intro')}
        </p>
        <p className='font-caption text-[13px] text-text-muted'>{t('updated')}</p>
      </header>

      <section
        aria-label={t('label')}
        className='mx-auto flex w-[720px] max-w-full flex-col gap-8 px-[120px] pb-[72px] max-md:gap-6 max-md:px-4 max-md:pb-7'
      >
        {sections.map(({ heading, paragraphs }) => (
          <div key={heading} className='flex flex-col gap-3 max-md:gap-2'>
            <h2 className='font-heading text-[26px] font-bold leading-[1.2] text-text-primary max-md:text-[20px]'>
              {heading}
            </h2>
            {paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className='font-body text-[15px] leading-[1.7] text-text-secondary max-md:text-sm max-md:leading-[1.6]'
              >
                {paragraph}
              </p>
            ))}
          </div>
        ))}
      </section>
    </main>
  )
}
