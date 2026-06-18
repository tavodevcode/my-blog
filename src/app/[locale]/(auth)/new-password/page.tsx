import { getLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@/i18n/server-redirect'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { NewPasswordForm } from '@/components/ui/new-password-form'
import { RecoveryLinkExpired } from '@/components/ui/recovery-link-expired'
import { createClient } from '@/lib/supabase/server'

// Pantalla New Password, fiel al frame r4RbTx (1440×900). El link del correo
// llega con ?code= (PKCE de @supabase/ssr): se delega a /auth/recovery, que
// SÍ puede escribir las cookies del exchangeCodeForSession, y vuelve aquí
// con la URL limpia. Sin sesión (visita directa, link caducado o ya usado)
// se muestra el estado honesto con CTA a /reset-password; el legal cambia
// porque "You'll stay signed in…" solo tiene sentido con el formulario.
// En <768px sigue el frame B4FXp: plate 230×200 rot 2°, heading 26 y legal
// visible. Referencias: progress/design-refs/r4RbTx.jpeg y B4FXp.jpeg.

export const metadata: Metadata = {
  title: 'Choose a new password — gusblog',
  description: 'Almost there — choose a new password for your gusblog account.',
}

interface NewPasswordPageProps {
  searchParams: Promise<{ code?: string }>
}

export default async function NewPasswordPage ({ searchParams }: NewPasswordPageProps) {
  const params = await searchParams

  if (typeof params.code === 'string' && params.code !== '') {
    redirect(localizedPath(await getLocale(), `/auth/recovery?code=${encodeURIComponent(params.code)}`))
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const hasSession = user !== null

  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“A fresh key for an old door.”'
        caption='— The gusblog field guide, page four'
      />
      <AuthFormPanel
        heading='Choose a new password'
        subheading='Almost there — make this one memorable.'
        legal={hasSession
          ? 'You\'ll stay signed in on this device after saving.'
          : 'Reset links work once and expire after 24 hours.'}
        mobileHeadingSize={26}
        legalOnMobile
        badge={<AuthPlate width={230} height={200} rotate={2} />}
      >
        {hasSession ? <NewPasswordForm /> : <RecoveryLinkExpired />}
      </AuthFormPanel>
    </main>
  )
}
