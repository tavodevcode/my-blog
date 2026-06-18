import type { Metadata } from 'next'
import { AuthBackLink } from '@/components/ui/auth-back-link'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { ResetPasswordForm } from '@/components/ui/reset-password-form'

// Pantalla Reset Password, fiel al frame BBocL (1440×900, sin nav ni footer
// por el route group (auth)): panel ilustración 620 + panel formulario sin
// toggle, divider ni Google (nodos enabled:false en el .pen). En <768px
// sigue el frame I9mwE: plate 230×200 rot 2°, heading 26 y sin legal.
// Referencias visuales: progress/design-refs/BBocL.jpeg e I9mwE.jpeg.

export const metadata: Metadata = {
  title: 'Reset your password — gusblog',
  description: 'Enter your email and we\'ll send you a link to choose a new password.',
}

export default function ResetPasswordPage () {
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“Even the best stories lose their keys sometimes.”'
        caption='— The gusblog field guide, page three'
      />
      <AuthFormPanel
        heading='Reset your password'
        subheading={'Enter your email and we\'ll send you a link to choose a new one.'}
        legal='No email after a few minutes? Check your spam folder, or write to hello@gusblog.com.'
        mobileHeadingSize={26}
        badge={<AuthPlate width={230} height={200} rotate={2} />}
      >
        <ResetPasswordForm />
        <AuthBackLink />
      </AuthFormPanel>
    </main>
  )
}
