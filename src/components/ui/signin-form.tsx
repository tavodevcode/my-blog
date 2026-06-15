'use client'

import { Mail } from 'lucide-react'
import { useActionState } from 'react'
import { AuthPasswordField } from '@/components/ui/auth-password-field'
import { AuthTextField } from '@/components/ui/auth-text-field'
import { Button } from '@/components/ui/button'
import { TransitionLink } from '@/components/ui/transition-link'
import { signIn, type AuthFormState } from '@/lib/actions/auth'

// Formulario de Sign In (WLzu1): email + password (eye toggle), Forgot Row
// alineada a la derecha (→ /reset-password, ruta de la f9) y submit primary
// 360×42. El error de la action se muestra inline como pill sobria
// accent-secondary + texto text-primary (decisión documentada en
// progress/impl_auth_sign_in_up.md: no hay token de error en el .pen).

const INITIAL_STATE: AuthFormState = { error: null }

export function SignInForm () {
  const [state, formAction, pending] = useActionState(signIn, INITIAL_STATE)

  return (
    <form action={formAction} aria-label='Sign in' className='flex flex-col items-center gap-3.5 max-md:w-full'>
      {state.error !== null && (
        <p
          role='alert'
          className='w-[360px] rounded-full bg-accent-secondary max-md:w-full px-[18px] py-2 text-center font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}
      <AuthTextField
        id='signin-email'
        name='email'
        label='Email'
        type='email'
        placeholder='you@example.com'
        icon={Mail}
        autoComplete='email'
        required
      />
      <AuthPasswordField
        id='signin-password'
        label='Password'
        placeholder='Your password'
        autoComplete='current-password'
      />
      <div className='flex w-[360px] justify-end max-md:w-full'>
        <TransitionLink href='/reset-password' className='font-caption text-xs text-accent-text'>
          Forgot your password?
        </TransitionLink>
      </div>
      <Button type='submit' disabled={pending} className='h-[42px] w-[360px] max-md:w-full'>
        Sign in
      </Button>
    </form>
  )
}
