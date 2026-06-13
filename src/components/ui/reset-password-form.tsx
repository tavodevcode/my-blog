'use client'

import { Mail } from 'lucide-react'
import { useActionState } from 'react'
import { AuthTextField } from '@/components/ui/auth-text-field'
import { Button } from '@/components/ui/button'
import { requestPasswordReset, type AuthFormState } from '@/lib/actions/auth'

// Formulario de /reset-password (BBocL): campo email (igual que en WLzu1) y
// submit primary 360×42 "Send reset link". El error de la action se muestra
// inline con la misma pill sobria de la f8 (accent-secondary + text-primary).

const INITIAL_STATE: AuthFormState = { error: null }

export function ResetPasswordForm () {
  const [state, formAction, pending] = useActionState(requestPasswordReset, INITIAL_STATE)

  return (
    <form action={formAction} aria-label='Reset your password' className='flex flex-col items-center gap-5 max-md:w-full'>
      {state.error !== null && (
        <p
          role='alert'
          className='w-[360px] rounded-full bg-accent-secondary max-md:w-full px-[18px] py-2 text-center font-caption text-xs text-text-primary'
        >
          {state.error}
        </p>
      )}
      <AuthTextField
        id='reset-email'
        name='email'
        label='Email'
        type='email'
        placeholder='you@example.com'
        icon={Mail}
        autoComplete='email'
        required
      />
      <Button type='submit' disabled={pending} className='h-[42px] w-[360px] max-md:w-full'>
        Send reset link
      </Button>
    </form>
  )
}
