import type { Metadata } from 'next'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { SignInForm } from '@/components/ui/signin-form'

// Pantalla Sign In, fiel al frame WLzu1 (1440×900, sin nav ni footer por el
// route group (auth)): panel ilustración 620 + panel formulario.
// Referencia visual: progress/design-refs/WLzu1.jpeg.

export const metadata: Metadata = {
  title: 'Sign in — gusblog',
  description: 'Sign in to keep reading and writing stories on gusblog.',
}

export default function SignInPage () {
  return (
    <main className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“Every story begins with someone opening the book.”'
        caption='— The gusblog field guide, page one'
      />
      <AuthFormPanel
        heading='Welcome back'
        subheading='Sign in to keep reading and writing stories.'
        active='signin'
        googleLabel='Continue with Google'
      >
        <SignInForm />
      </AuthFormPanel>
    </main>
  )
}
