import type { Metadata } from 'next'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthPlate } from '@/components/ui/auth-plate'
import { SignUpForm } from '@/components/ui/signup-form'

// Pantalla Create Account, fiel al frame c5vZ7X (1440×900, sin nav ni footer
// por el route group (auth)): panel ilustración 620 + panel formulario. En
// <768px sigue el frame K06an: plate 200×170 rot −2° entre logo y heading 28.
// Referencias visuales: progress/design-refs/c5vZ7X.jpeg y K06an.jpeg.

export const metadata: Metadata = {
  title: 'Create account — gusblog',
  description: 'Create your gusblog account. It takes a minute — your first draft can wait.',
}

export default function SignUpPage () {
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“Blank pages are just stories waiting politely.”'
        caption='— The gusblog field guide, page two'
      />
      <AuthFormPanel
        heading='Begin your story'
        subheading='It takes a minute. Your first draft can wait.'
        active='signup'
        googleLabel='Sign up with Google'
        badge={<AuthPlate width={200} height={170} rotate={-2} />}
        mobileDivider={false}
      >
        <SignUpForm />
      </AuthFormPanel>
    </main>
  )
}
