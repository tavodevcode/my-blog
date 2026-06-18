import type { Metadata } from 'next'
import { Footer } from '@/components/layout/footer'
import { TopNav } from '@/components/layout/top-nav'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { NavLink } from '@/components/ui/nav-link'
import { TagPill } from '@/components/ui/tag-pill'

export const metadata: Metadata = {
  title: 'Styleguide — gusblog',
  description: 'Design tokens del design system de gusblog: colores, radios y tipografías.',
}

// Los 16 tokens del .pen (docs/design-map.md). Las clases van escritas como
// literales para que Tailwind las detecte al escanear el código.
const COLOR_TOKENS = [
  { name: 'accent-primary', swatchClass: 'bg-accent-primary' },
  { name: 'accent-secondary', swatchClass: 'bg-accent-secondary' },
  { name: 'surface-primary', swatchClass: 'bg-surface-primary' },
  { name: 'surface-card', swatchClass: 'bg-surface-card' },
  { name: 'surface-secondary', swatchClass: 'bg-surface-secondary' },
  { name: 'text-primary', swatchClass: 'bg-text-primary' },
  { name: 'text-secondary', swatchClass: 'bg-text-secondary' },
  { name: 'text-muted', swatchClass: 'bg-text-muted' },
  { name: 'border-subtle', swatchClass: 'bg-border-subtle' },
] as const

const RADIUS_TOKENS = [
  { name: 'radius-md', sampleClass: 'rounded-md' },
  { name: 'radius-lg', sampleClass: 'rounded-lg' },
  { name: 'radius-xl', sampleClass: 'rounded-xl' },
  { name: 'radius-full', sampleClass: 'rounded-full' },
] as const

const FONT_TOKENS = [
  { name: 'font-heading', family: 'Playfair Display', sampleClass: 'font-heading' },
  { name: 'font-body', family: 'Inter', sampleClass: 'font-body' },
  { name: 'font-caption', family: 'Geist', sampleClass: 'font-caption' },
] as const

const SAMPLE_TEXT = 'The quick brown fox jumps over the lazy dog'

const AVATAR_SRC = '/images/generated-1781129325239.png'

export default function StyleguidePage () {
  return (
    <main id='main' tabIndex={-1} className='py-16'>
      <div className='mx-auto max-w-5xl px-8'>
        <h1 className='font-heading text-4xl text-text-primary'>Styleguide</h1>
        <p className='mt-2 font-body text-text-secondary'>
          Los 16 tokens del design system, tal cual viven en{' '}
          <code className='font-caption text-text-muted'>src/app/globals.css</code>.
        </p>

        <section aria-labelledby='colors-heading' className='mt-12'>
          <h2 id='colors-heading' className='font-heading text-2xl text-text-primary'>
            Colores
          </h2>
          <ul aria-label='Color tokens' className='mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3'>
            {COLOR_TOKENS.map((token) => (
              <li key={token.name} className='flex flex-col gap-2'>
                <div
                  data-testid={`swatch-${token.name}`}
                  className={`h-20 w-full rounded-lg border border-border-subtle ${token.swatchClass}`}
                />
                <span className='font-caption text-sm text-text-secondary'>{token.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby='radius-heading' className='mt-12'>
          <h2 id='radius-heading' className='font-heading text-2xl text-text-primary'>
            Radios
          </h2>
          <ul aria-label='Radius tokens' className='mt-6 flex flex-wrap gap-6'>
            {RADIUS_TOKENS.map((token) => (
              <li key={token.name} className='flex flex-col items-center gap-2'>
                <div
                  className={`h-20 w-20 border border-border-subtle bg-surface-card ${token.sampleClass}`}
                />
                <span className='font-caption text-sm text-text-secondary'>{token.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby='fonts-heading' className='mt-12'>
          <h2 id='fonts-heading' className='font-heading text-2xl text-text-primary'>
            Tipografías
          </h2>
          <ul aria-label='Font tokens' className='mt-6 flex flex-col gap-6'>
            {FONT_TOKENS.map((token) => (
              <li key={token.name} className='flex flex-col gap-1'>
                <span className='font-caption text-sm text-text-muted'>
                  {token.name} — {token.family}
                </span>
                <p className={`text-2xl text-text-primary ${token.sampleClass}`}>{SAMPLE_TEXT}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby='components-heading' className='mt-12'>
          <h2 id='components-heading' className='font-heading text-2xl text-text-primary'>
            Componentes
          </h2>
          <ul aria-label='Core components' className='mt-6 flex flex-col gap-8'>
            <li className='flex flex-col gap-3'>
              <span className='font-caption text-sm text-text-muted'>Button — primary | secondary</span>
              <div className='flex flex-wrap items-center gap-6'>
                <Button>Start writing</Button>
                <Button variant='secondary'>Read more</Button>
              </div>
            </li>
            <li className='flex flex-col gap-3'>
              <span className='font-caption text-sm text-text-muted'>Tag Pill — default | featured</span>
              <div className='flex flex-wrap items-center gap-4'>
                <TagPill>Design</TagPill>
                <TagPill>Field Notes</TagPill>
                <TagPill tone='featured'>Featured</TagPill>
              </div>
            </li>
            <li className='flex flex-col gap-3'>
              <span className='font-caption text-sm text-text-muted'>Avatar — 36 | 28 | outlined</span>
              <div className='flex flex-wrap items-center gap-4'>
                <Avatar src={AVATAR_SRC} alt='Avatar 36px' />
                <Avatar src={AVATAR_SRC} alt='Avatar 28px' size={28} />
                <Avatar src={AVATAR_SRC} alt='Avatar con stroke crayon' outlined />
              </div>
            </li>
            <li className='flex flex-col gap-3'>
              <span className='font-caption text-sm text-text-muted'>Nav Link — activo | inactivo</span>
              <div className='flex flex-wrap items-center gap-8'>
                <NavLink href='/' active>Stories</NavLink>
                <NavLink href='/topics'>Topics</NavLink>
              </div>
            </li>
          </ul>
        </section>
      </div>

      {/*
        Showcases de layout (feature 3) a ancho completo para la verificación
        visual contra wcsxw.png y lrZTn.png (el diseño es de 1440px).
        currentPath='/' fuerza Stories activo como en el diseño,
        independientemente de que esta página sea /styleguide.
      */}
      <section aria-labelledby='topnav-heading' className='mt-12'>
        <h2 id='topnav-heading' className='mx-auto max-w-5xl px-8 font-heading text-2xl text-text-primary'>
          Top Nav
        </h2>
        <div className='mt-6 flex flex-col gap-8'>
          <div className='flex flex-col gap-3'>
            <span className='mx-auto w-full max-w-5xl px-8 font-caption text-sm text-text-muted'>
              Sin sesión — Sign in / Get started (default del layout raíz)
            </span>
            <div data-testid='topnav-signed-out' className='border-y border-border-subtle'>
              <TopNav currentPath='/' />
            </div>
          </div>
          <div className='flex flex-col gap-3'>
            <span className='mx-auto w-full max-w-5xl px-8 font-caption text-sm text-text-muted'>
              Con sesión — Write + Avatar (fiel a wcsxw; la sesión llega en la f8)
            </span>
            <div data-testid='topnav-signed-in' className='border-y border-border-subtle'>
              <TopNav currentPath='/' user={{ name: 'Margaret Finch', avatarUrl: AVATAR_SRC }} />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby='footer-heading' className='mt-12'>
        <h2 id='footer-heading' className='mx-auto max-w-5xl px-8 font-heading text-2xl text-text-primary'>
          Footer
        </h2>
        <div data-testid='footer-showcase' className='mt-6 border-y border-border-subtle pt-6'>
          <Footer />
        </div>
      </section>
    </main>
  )
}
