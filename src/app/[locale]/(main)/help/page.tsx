import type { Metadata } from 'next'

// Help estática (feature 55): no hay frame Pencil para esta ruta, así que sigue
// el molde de /about (hero centrado + secciones con tokens del design system) y
// su registro en inglés. Contenido boilerplate honesto de uso del producto que
// el equipo puede ajustar luego — sin números de marketing inventados ni copy
// que prometa funciones inexistentes. El Nav y el Footer los pone el layout
// (main); aquí solo va el <main>.

const PAGE_INTRO =
  'A short guide to finding your way around gusblog. Most of it works the way you would hope; the rest is explained below.'

interface HelpTopic {
  question: string
  answer: string
}

const TOPICS: readonly HelpTopic[] = [
  {
    question: 'How do I read a story?',
    answer:
      'Open any piece from the home feed, a topic page or an author. Stories are plain pages built for reading — no pop-ups, no autoplay, nothing that blinks at you.',
  },
  {
    question: 'How do I save something for later?',
    answer:
      'Tap the bookmark on any story and it lands in your Library. Your Library is private to you, and a saved story stays there until you remove it.',
  },
  {
    question: 'How do I write and publish?',
    answer:
      'Head to Write to start a draft. Drafts save as you go, so you can leave and come back. When a piece is ready, publish it and it appears in the public feed.',
  },
  {
    question: 'How do I follow an author?',
    answer:
      'Use the Follow button on any author page or story byline. Following keeps the writers you care about close, without turning reading into a numbers game.',
  },
  {
    question: 'How do I change my account settings?',
    answer:
      'Open Settings from your avatar menu to update your name, bio and preferences, including switching between the light and dark themes.',
  },
]

export function generateMetadata (): Metadata {
  return {
    title: 'Help — gusblog',
    description: PAGE_INTRO,
  }
}

export default function HelpPage () {
  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-[18px] px-[120px] pb-12 pt-14 max-md:gap-3.5 max-md:px-4 max-md:pb-6 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          HELP
        </span>
        <h1 className='w-[720px] text-center font-heading text-[50px] font-bold leading-[1.15] text-text-primary max-md:w-full max-md:text-[32px] max-md:leading-[1.18]'>
          How gusblog works
        </h1>
        <p className='w-[580px] text-center font-body text-[17px] leading-[1.7] text-text-secondary max-md:w-[330px] max-md:max-w-full max-md:text-sm max-md:leading-[1.6]'>
          {PAGE_INTRO}
        </p>
      </header>

      <section
        aria-label='Frequently asked questions'
        className='mx-auto flex w-[720px] max-w-full flex-col gap-6 px-[120px] pb-[72px] max-md:gap-4 max-md:px-4 max-md:pb-7'
      >
        {TOPICS.map(({ question, answer }) => (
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
