import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { AuthBackLink } from '@/components/ui/auth-back-link'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthMailMark } from '@/components/ui/auth-mail-mark'
import { AuthPlate } from '@/components/ui/auth-plate'
import { ResendEmailForm } from '@/components/ui/resend-email-form'
import { localizedAlternates } from '@/lib/seo/alternates'

// Pantalla Check Your Email, fiel al frame c7b1zI (1440×900): Mail Mark 64
// como badge entre el logo y el heading, subtítulo con el email REAL del
// solicitante (query param ?email=) y Resend email 145×42 que reenvía de
// verdad. Sin email en la URL (visita directa) el copy es genérico y no hay
// resend — no habría a quién reenviar (decisión en
// progress/impl_auth_reset_password.md). En <768px sigue el frame YPutl:
// mark 64, heading 26, plate 230×200 rot −2° entre el sub y el resend, y
// legal visible a 300w.
// Referencias visuales: progress/design-refs/c7b1zI.jpeg y YPutl.jpeg.
// i18n (f57): copy y metadata localizados (pages.auth.checkEmail + metadata.checkEmail).

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.checkEmail' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/check-email'),
  }
}

interface CheckEmailPageProps {
  searchParams: Promise<{ email?: string }>
}

export default async function CheckEmailPage ({ searchParams }: CheckEmailPageProps) {
  const params = await searchParams
  const t = await getTranslations('pages.auth')
  const email = typeof params.email === 'string' && params.email !== '' ? params.email : null

  const subheading = email !== null
    ? t('checkEmail.subheadingWithEmail', { email })
    : t('checkEmail.subheadingNoEmail')

  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote={t('checkEmail.quote')}
        caption={t('checkEmail.caption')}
      />
      <AuthFormPanel
        heading={t('checkEmail.heading')}
        subheading={subheading}
        badge={<AuthMailMark />}
        legal={t('checkEmail.legal')}
        mobileHeadingSize={26}
        legalOnMobile
      >
        <AuthPlate width={230} height={200} rotate={-2} />
        {email !== null && <ResendEmailForm email={email} />}
        <AuthBackLink />
      </AuthFormPanel>
    </main>
  )
}
