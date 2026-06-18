import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { AuthBackLink } from '@/components/ui/auth-back-link'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { ResetPasswordForm } from '@/components/ui/reset-password-form'
import { localizedAlternates } from '@/lib/seo/alternates'

// Pantalla Reset Password, fiel al frame BBocL (1440×900, sin nav ni footer
// por el route group (auth)): panel ilustración 620 + panel formulario sin
// toggle, divider ni Google (nodos enabled:false en el .pen). En <768px
// sigue el frame I9mwE: plate 230×200 rot 2°, heading 26 y sin legal.
// Referencias visuales: progress/design-refs/BBocL.jpeg e I9mwE.jpeg.
// i18n (f57): copy y metadata localizados (pages.auth.reset + metadata.resetPassword).

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.resetPassword' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/reset-password'),
  }
}

export default async function ResetPasswordPage () {
  const t = await getTranslations('pages.auth')
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote={t('reset.quote')}
        caption={t('reset.caption')}
      />
      <AuthFormPanel
        heading={t('reset.heading')}
        subheading={t('reset.subheading')}
        legal={t('reset.legal')}
        mobileHeadingSize={26}
        badge={<AuthPlate width={230} height={200} rotate={2} />}
      >
        <ResetPasswordForm />
        <AuthBackLink />
      </AuthFormPanel>
    </main>
  )
}
