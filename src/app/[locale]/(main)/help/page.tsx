import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import type { Metadata } from 'next'
import { localizedAlternates } from '@/lib/seo/alternates'

// Help estática (feature 55): no hay frame Pencil para esta ruta, así que sigue
// el molde de /about (hero centrado + secciones con tokens del design system).
// Contenido boilerplate honesto de uso del producto que el equipo puede ajustar
// luego — sin números de marketing inventados ni copy que prometa funciones
// inexistentes. El Nav y el Footer los pone el layout (main); aquí solo va el
// <main>. i18n (f57): copy (pages.help) y metadata localizados.

interface HelpTopic { question: string, answer: string }

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'pages.help' })
  return {
    title: t('title'),
    description: t('intro'),
    alternates: localizedAlternates(locale, '/help'),
  }
}

export default function HelpPage () {
  const t = useTranslations('pages.help')
  const topics = t.raw('topics') as HelpTopic[]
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
      </header>

      <section
        aria-label={t('faqLabel')}
        className='mx-auto flex w-[720px] max-w-full flex-col gap-6 px-[120px] pb-[72px] max-md:gap-4 max-md:px-4 max-md:pb-7'
      >
        {topics.map(({ question, answer }) => (
          <article
            key={question}
            className='flex flex-col gap-2 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply p-7 shadow-featured max-md:gap-1.5 max-md:p-4'
          >
            <h2 className='font-heading text-[21px] font-bold text-text-primary max-md:text-[17px]'>
              {question}
            </h2>
            <p className='font-body text-sm leading-[1.6] text-text-secondary max-md:text-[13px] max-md:leading-[1.5]'>
              {answer}
            </p>
          </article>
        ))}
      </section>
    </main>
  )
}
