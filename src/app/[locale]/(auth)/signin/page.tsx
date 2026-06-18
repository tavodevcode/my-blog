import type { Metadata } from 'next'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { SignInForm } from '@/components/ui/signin-form'

// Pantalla Sign In, fiel al frame WLzu1 (1440×900, sin nav ni footer por el
// route group (auth)): panel ilustración 620 + panel formulario. En <768px
// sigue el frame ksJo2: plate 230×200 rot 2° entre logo y heading 28.
// Referencias visuales: progress/design-refs/WLzu1.jpeg y ksJo2.jpeg.

export const metadata: Metadata = {
  title: 'Sign in — gusblog',
  description: 'Sign in to keep reading and writing stories on gusblog.',
}

export default function SignInPage () {
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“Every story begins with someone opening the book.”'
        caption='— The gusblog field guide, page one'
      />
      <AuthFormPanel
        heading='Welcome back'
        subheading='Sign in to keep reading and writing stories.'
        active='signin'
        googleLabel='Continue with Google'
        badge={<AuthPlate width={230} height={200} rotate={2} />}
      >
        <SignInForm />
      </AuthFormPanel>
    </main>
  )
}
