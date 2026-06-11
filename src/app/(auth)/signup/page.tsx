import type { Metadata } from 'next'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { SignUpForm } from '@/components/ui/signup-form'

// Pantalla Create Account, fiel al frame c5vZ7X (1440×900, sin nav ni footer
// por el route group (auth)): panel ilustración 620 + panel formulario.
// Referencia visual: progress/design-refs/c5vZ7X.jpeg.

export const metadata: Metadata = {
  title: 'Create account — gusblog',
  description: 'Create your gusblog account. It takes a minute — your first draft can wait.',
}

export default function SignUpPage () {
  return (
    <main className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“Blank pages are just stories waiting politely.”'
        caption='— The gusblog field guide, page two'
      />
      <AuthFormPanel
        heading='Begin your story'
        subheading='It takes a minute. Your first draft can wait.'
        active='signup'
        googleLabel='Sign up with Google'
      >
        <SignUpForm />
      </AuthFormPanel>
    </main>
  )
}
