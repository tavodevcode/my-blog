import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@/i18n/server-redirect'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { NewPasswordForm } from '@/components/ui/new-password-form'
import { RecoveryLinkExpired } from '@/components/ui/recovery-link-expired'
import { localizedAlternates } from '@/lib/seo/alternates'
import { createClient } from '@/lib/supabase/server'

// Pantalla New Password, fiel al frame r4RbTx (1440×900). El link del correo
// llega con ?code= (PKCE de @supabase/ssr): se delega a /auth/recovery, que
// SÍ puede escribir las cookies del exchangeCodeForSession, y vuelve aquí
// con la URL limpia. Sin sesión (visita directa, link caducado o ya usado)
// se muestra el estado honesto con CTA a /reset-password; el legal cambia
// porque "You'll stay signed in…" solo tiene sentido con el formulario.
// En <768px sigue el frame B4FXp: plate 230×200 rot 2°, heading 26 y legal
// visible. Referencias: progress/design-refs/r4RbTx.jpeg y B4FXp.jpeg.
// i18n (f57): copy y metadata localizados (pages.auth.newPassword + metadata.newPassword).

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.newPassword' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/new-password'),
  }
}

interface NewPasswordPageProps {
  searchParams: Promise<{ code?: string }>
}

export default async function NewPasswordPage ({ searchParams }: NewPasswordPageProps) {
  const params = await searchParams
  const t = await getTranslations('pages.auth')

  if (typeof params.code === 'string' && params.code !== '') {
    redirect(localizedPath(await getLocale(), `/auth/recovery?code=${encodeURIComponent(params.code)}`))
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const hasSession = user !== null

  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote={t('newPassword.quote')}
        caption={t('newPassword.caption')}
      />
      <AuthFormPanel
        heading={t('newPassword.heading')}
        subheading={t('newPassword.subheading')}
        legal={hasSession ? t('newPassword.legalSignedIn') : t('newPassword.legalExpired')}
        mobileHeadingSize={26}
        legalOnMobile
        badge={<AuthPlate width={230} height={200} rotate={2} />}
      >
        {hasSession ? <NewPasswordForm /> : <RecoveryLinkExpired />}
      </AuthFormPanel>
    </main>
  )
}
