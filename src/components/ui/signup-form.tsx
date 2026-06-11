'use client'

import { Mail, Sparkles, UserRound } from 'lucide-react'
import { useActionState } from 'react'
import { AuthPasswordField } from '@/components/ui/auth-password-field'
import { AuthTextField } from '@/components/ui/auth-text-field'
import { Button } from '@/components/ui/button'
import { signUp, type AuthFormState } from '@/lib/actions/auth'

// Formulario de Create Account (c5vZ7X): name + email + password (eye
// toggle), Password Hint Row (sparkles 12 + Geist 12 muted) y submit primary
// 360×42. Mismo tratamiento de error inline que SignInForm.

const INITIAL_STATE: AuthFormState = { error: null }

export function SignUpForm () {
  const [state, formAction, pending] = useActionState(signUp, INITIAL_STATE)

  return (
    <form action={formAction} aria-label='Create account' className='flex flex-col items-center gap-3.5'>
      {state.error !== null && (
        <p
          role='alert'
          className='w-[360px] rounded-full bg-accent-secondary px-[18px] py-2 text-center font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}
      <AuthTextField
        id='signup-name'
        name='name'
        label='Name'
        placeholder='What should we call you?'
        icon={UserRound}
        autoComplete='name'
        required
      />
      <AuthTextField
        id='signup-email'
        name='email'
        label='Email'
        type='email'
        placeholder='you@example.com'
        icon={Mail}
        autoComplete='email'
        required
      />
      <AuthPasswordField
        id='signup-password'
        label='Password'
        placeholder='Create a password'
        autoComplete='new-password'
      />
      <div className='flex w-[360px] items-center gap-1.5'>
        <Sparkles aria-hidden='true' className='h-3 w-3 shrink-0 text-accent-primary' />
        <p className='font-caption text-xs text-text-muted'>
          At least 8 characters — make it something you&apos;d write home about
        </p>
      </div>
      <Button type='submit' disabled={pending} className='h-[42px] w-[360px]'>
        Create account
      </Button>
    </form>
  )
}
