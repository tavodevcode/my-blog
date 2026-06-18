import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { SignUpForm } from '@/components/ui/signup-form'
import { localizedAlternates } from '@/lib/seo/alternates'

// Pantalla Create Account, fiel al frame c5vZ7X (1440×900, sin nav ni footer
// por el route group (auth)): panel ilustración 620 + panel formulario. En
// <768px sigue el frame K06an: plate 200×170 rot −2° entre logo y heading 28.
// Referencias visuales: progress/design-refs/c5vZ7X.jpeg y K06an.jpeg.
// i18n (f57): copy y metadata localizados (pages.auth.signup + metadata.signup).

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.signup' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/signup'),
  }
}

export default async function SignUpPage () {
  const t = await getTranslations('pages.auth')
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote={t('signup.quote')}
        caption={t('signup.caption')}
      />
      <AuthFormPanel
        heading={t('signup.heading')}
        subheading={t('signup.subheading')}
        active='signup'
        googleLabel={t('signup.google')}
        badge={<AuthPlate width={200} height={170} rotate={-2} />}
        mobileDivider={false}
      >
        <SignUpForm />
      </AuthFormPanel>
    </main>
  )
}
