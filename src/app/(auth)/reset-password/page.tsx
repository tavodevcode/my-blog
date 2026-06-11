import type { Metadata } from 'next'
import { AuthBackLink } from '@/components/ui/auth-back-link'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { ResetPasswordForm } from '@/components/ui/reset-password-form'

// Pantalla Reset Password, fiel al frame BBocL (1440×900, sin nav ni footer
// por el route group (auth)): panel ilustración 620 + panel formulario sin
// toggle, divider ni Google (nodos enabled:false en el .pen).
// Referencia visual: progress/design-refs/BBocL.jpeg.

export const metadata: Metadata = {
  title: 'Reset your password — gusblog',
  description: 'Enter your email and we\'ll send you a link to choose a new password.',
}

export default function ResetPasswordPage () {
  return (
    <main className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“Even the best stories lose their keys sometimes.”'
        caption='— The gusblog field guide, page three'
      />
      <AuthFormPanel
        heading='Reset your password'
        subheading={'Enter your email and we\'ll send you a link to choose a new one.'}
        legal='No email after a few minutes? Check your spam folder, or write to hello@gusblog.com.'
      >
        <ResetPasswordForm />
        <AuthBackLink />
      </AuthFormPanel>
    </main>
  )
}
