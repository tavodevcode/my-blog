import type { Metadata } from 'next'

// Privacy estática (feature 55): sin frame Pencil, sigue el molde de /about
// (hero + secciones de prosa con tokens). Política genérica y honesta para un
// blog de lectura/escritura, redactada en el registro en inglés del sitio. Es
// boilerplate sensato que el equipo (o su asesoría legal) ajustará — no
// pretende ser asesoramiento legal. El Nav y el Footer los pone el layout (main).

const PAGE_INTRO =
  'We keep gusblog quiet, and that includes how we treat your data. This page explains what we collect, why, and the choices you have.'

const UPDATED = 'Last updated: June 2026'

interface PolicySection {
  heading: string
  paragraphs: readonly string[]
}

const SECTIONS: readonly PolicySection[] = [
  {
    heading: 'What we collect',
    paragraphs: [
      'When you create an account we store the details you give us — your name, email and anything you add to your profile, such as a bio or avatar. When you write, save or follow, we store those actions so the product can work for you.',
      'We collect a small amount of technical information needed to run the site, such as your session, so you stay signed in between visits.',
    ],
  },
  {
    heading: 'How we use it',
    paragraphs: [
      'We use your information to show you your Library, your drafts and the authors you follow, and to keep your account secure. We do not sell your data, and we do not build advertising profiles from it.',
    ],
  },
  {
    heading: 'What we share',
    paragraphs: [
      'Anything you publish is public by design — your stories and the name on the byline are visible to readers. Your private data, such as your email, your drafts and your Library, stays private and is never shared with other users.',
      'We rely on a small number of service providers to host the site and store data. They process information only on our behalf.',
    ],
  },
  {
    heading: 'Your choices',
    paragraphs: [
      'You can edit or remove most of your information from Settings at any time. You can unpublish a story, empty your Library or update your profile whenever you like. If you want your account deleted, get in touch and we will take care of it.',
    ],
  },
  {
    heading: 'Changes to this policy',
    paragraphs: [
      'If we change how we handle your data, we will update this page and adjust the date above. Continued use of gusblog after a change means you accept the updated policy.',
    ],
  },
]

export function generateMetadata (): Metadata {
  return {
    title: 'Privacy — gusblog',
    description: PAGE_INTRO,
  }
}

export default function PrivacyPage () {
  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-[18px] px-[120px] pb-12 pt-14 max-md:gap-3.5 max-md:px-4 max-md:pb-6 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          PRIVACY POLICY
        </span>
        <h1 className='w-[720px] text-center font-heading text-[50px] font-bold leading-[1.15] text-text-primary max-md:w-full max-md:text-[32px] max-md:leading-[1.18]'>
          Your data, kept quiet
        </h1>
        <p className='w-[580px] text-center font-body text-[17px] leading-[1.7] text-text-secondary max-md:w-[330px] max-md:max-w-full max-md:text-sm max-md:leading-[1.6]'>
          {PAGE_INTRO}
        </p>
        <p className='font-caption text-[13px] text-text-muted'>{UPDATED}</p>
      </header>

      <section
        aria-label='Privacy policy'
        className='mx-auto flex w-[720px] max-w-full flex-col gap-8 px-[120px] pb-[72px] max-md:gap-6 max-md:px-4 max-md:pb-7'
      >
        {SECTIONS.map(({ heading, paragraphs }) => (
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
