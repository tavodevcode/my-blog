'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

// Server Actions de autenticación (feature 8). Devuelven errores tipados que
// el formulario muestra inline vía useActionState; nunca lanzan al usuario.
// En éxito revalidan el layout (el TopNav lee la sesión server-side) y
// redirigen a /.

export interface AuthFormState {
  error: string | null
}

// Coherente con el hint del diseño: "At least 8 characters…".
const MIN_PASSWORD_LENGTH = 8

export async function signIn (
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (email === '' || password === '') {
    return { error: 'Both email and password are required.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error !== null) {
    // Mensaje único para credenciales malas: no filtrar si el email existe.
    return { error: 'That email and password don\'t match our records. Check them and try again.' }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signUp (
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (name === '') {
    return { error: 'Tell us what we should call you.' }
  }
  if (email === '') {
    return { error: 'An email address is required.' }
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: 'Your password needs at least 8 characters.' }
  }

  const supabase = await createClient()
  // options.data.name: el trigger handle_new_user construye el profile con
  // raw_user_meta_data->>'name' (username = parte local del email).
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  })

  if (error !== null) {
    if (error.code === 'user_already_exists') {
      return { error: 'That email already has an account — try signing in instead.' }
    }
    return { error: error.message }
  }

  // Con el autoconfirm local (enable_confirmations = false) el signUp deja
  // la sesión iniciada: el redirect aterriza en / ya con avatar en el nav.
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signOut (): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
