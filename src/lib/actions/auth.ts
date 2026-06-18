'use server'

import { getLocale } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { localizedPath } from '@/i18n/server-redirect'
import { createClient } from '@/lib/supabase/server'

// Server Actions de autenticación (features 8 y 9). Devuelven errores
// tipados que el formulario muestra inline vía useActionState; nunca lanzan
// al usuario. En éxito revalidan el layout (el TopNav lee la sesión
// server-side) y redirigen.
//
// i18n (feature 56): con rutas [locale] los redirects deben prefijarse. Resolvemos
// el locale del request (getLocale()) y redirigimos con el `redirect` NATIVO de Next
// sobre el path prefijado (localizedPath); el redirect nativo es `never`, así que
// corta el flujo limpiamente. (Los mensajes de error se traducen en la f57.)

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
  redirect(localizedPath(await getLocale(), '/'))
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
  redirect(localizedPath(await getLocale(), '/'))
}

// Pide a Supabase el correo de reset (feature 9). El link del correo vuelve
// a <origin>/new-password con ?code= (flujo PKCE de @supabase/ssr); el
// origin sale del request para que funcione igual en local y desplegado.
// Anti-enumeración: con un email desconocido Supabase responde OK sin enviar
// nada, así que navegamos a /check-email igual y no revelamos si existe.
export async function requestPasswordReset (
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '').trim()

  if (email === '') {
    return { error: 'Enter the email address you signed up with.' }
  }

  const locale = await getLocale()
  const headerList = await headers()
  const origin = headerList.get('origin') ?? 'http://localhost:3000'

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // El link del correo debe conservar el locale: aterriza en /<locale>/new-password.
    redirectTo: `${origin}/${locale}/new-password`,
  })

  if (error !== null) {
    // Único error esperable aquí: el rate limit de envío (max_frequency).
    if (error.code === 'over_email_send_rate_limit') {
      return { error: 'We just sent you an email — give it a minute before asking for another.' }
    }
    return { error: 'We couldn\'t send the email right now. Try again in a moment.' }
  }

  redirect(localizedPath(locale, `/check-email?email=${encodeURIComponent(email)}`))
}

// Guarda la nueva password con la sesión de recovery ya canjeada por
// /auth/recovery (o con una sesión normal). El usuario queda logueado en
// este dispositivo, tal como promete la pantalla ("You'll stay signed in…").
export async function updatePassword (
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const password = String(formData.get('password') ?? '')
  const repeat = String(formData.get('repeat') ?? '')

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: 'Your password needs at least 8 characters.' }
  }
  if (password !== repeat) {
    return { error: 'Those passwords don\'t match — type the same one twice.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error !== null) {
    if (error.code === 'same_password') {
      return { error: 'Choose a password different from the last one.' }
    }
    // Sin sesión de recovery (link caducado o ya usado) updateUser falla:
    // mensaje honesto que apunta de vuelta al inicio del flujo.
    return { error: 'Your reset link expired or was already used. Request a new one from the reset page.' }
  }

  revalidatePath('/', 'layout')
  redirect(localizedPath(await getLocale(), '/'))
}

export async function signOut (): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect(localizedPath(await getLocale(), '/'))
}
