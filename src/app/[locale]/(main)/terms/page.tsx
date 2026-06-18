import type { Metadata } from 'next'

// Terms estática (feature 55): sin frame Pencil, sigue el molde de /about (hero
// + secciones de prosa con tokens). Términos genéricos y honestos para un blog
// de lectura/escritura, en el registro en inglés del sitio. Boilerplate sensato
// que el equipo (o su asesoría legal) ajustará — no es asesoramiento legal. El
// Nav y el Footer los pone el layout (main).

const PAGE_INTRO =
  'The short version: be kind, write honestly, and keep what you publish yours. The longer version is below.'

const UPDATED = 'Last updated: June 2026'

interface TermsSection {
  heading: string
  paragraphs: readonly string[]
}

const SECTIONS: readonly TermsSection[] = [
  {
    heading: 'Using gusblog',
    paragraphs: [
      'gusblog is a place to read and write. You may use it to publish your own work and to enjoy the work of others. You agree to use it lawfully and not to disrupt the experience for other readers and writers.',
      'You need an account to write, save and follow. You are responsible for what happens under your account, so keep your sign-in details to yourself.',
    ],
  },
  {
    heading: 'Your content',
    paragraphs: [
      'You keep ownership of everything you write. By publishing on gusblog you grant us the permission needed to host your work and show it to readers on the site.',
      'You are responsible for what you publish. Only post work that is yours to share, and that does not infringe anyone else’s rights.',
    ],
  },
  {
    heading: 'Being a good neighbour',
    paragraphs: [
      'Comments are letters, not megaphones. We ask that you write with warmth and read twice before replying. Harassment, hate and spam have no place here, and we may remove content or accounts that bring them.',
    ],
  },
  {
    heading: 'What we provide',
    paragraphs: [
      'We work to keep gusblog available and pleasant to use, but we offer it as is. We cannot promise it will never go down or change, and we are not liable for losses that follow from using the site.',
    ],
  },
  {
    heading: 'Changes and contact',
    paragraphs: [
      'We may update these terms as the product grows; when we do, we will revise the date above. If a change matters to how you use gusblog, continued use means you accept it. Questions are welcome — get in touch and we will answer.',
    ],
  },
]

export function generateMetadata (): Metadata {
  return {
    title: 'Terms — gusblog',
    description: PAGE_INTRO,
  }
}

export default function TermsPage () {
  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-[18px] px-[120px] pb-12 pt-14 max-md:gap-3.5 max-md:px-4 max-md:pb-6 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          TERMS OF SERVICE
        </span>
        <h1 className='w-[720px] text-center font-heading text-[50px] font-bold leading-[1.15] text-text-primary max-md:w-full max-md:text-[32px] max-md:leading-[1.18]'>
          Our quiet terms
        </h1>
        <p className='w-[580px] text-center font-body text-[17px] leading-[1.7] text-text-secondary max-md:w-[330px] max-md:max-w-full max-md:text-sm max-md:leading-[1.6]'>
          {PAGE_INTRO}
        </p>
        <p className='font-caption text-[13px] text-text-muted'>{UPDATED}</p>
      </header>

      <section
        aria-label='Terms of service'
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
