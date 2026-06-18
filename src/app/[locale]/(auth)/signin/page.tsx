import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { SignInForm } from '@/components/ui/signin-form'
import { localizedAlternates } from '@/lib/seo/alternates'

// Pantalla Sign In, fiel al frame WLzu1 (1440×900, sin nav ni footer por el
// route group (auth)): panel ilustración 620 + panel formulario. En <768px
// sigue el frame ksJo2: plate 230×200 rot 2° entre logo y heading 28.
// Referencias visuales: progress/design-refs/WLzu1.jpeg y ksJo2.jpeg.
// i18n (f57): copy y metadata localizados (pages.auth.signin + metadata.signin).

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.signin' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/signin'),
  }
}

export default async function SignInPage () {
  const t = await getTranslations('pages.auth')
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote={t('signin.quote')}
        caption={t('signin.caption')}
      />
      <AuthFormPanel
        heading={t('signin.heading')}
        subheading={t('signin.subheading')}
        active='signin'
        googleLabel={t('signin.google')}
        badge={<AuthPlate width={230} height={200} rotate={2} />}
      >
        <SignInForm />
      </AuthFormPanel>
    </main>
  )
}
