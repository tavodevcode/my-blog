'use server'

import { getLocale, getTranslations } from 'next-intl/server'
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
// corta el flujo limpiamente.
// i18n (feature 57): los mensajes de error visibles salen del namespace
// `errors.auth` vía getTranslations (resuelve el locale del request — la action
// es un POST a /<locale>/...). El fallback `error.message` de Supabase (caso
// inesperado, no parte del flujo modelado) se deja tal cual (inglés).

export interface AuthFormState {
  error: string | null
}

// Coherente con el hint del diseño: "At least 8 characters…".
const MIN_PASSWORD_LENGTH = 8

export async function signIn (
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const t = await getTranslations('errors.auth')
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (email === '' || password === '') {
    return { error: t('missingCredentials') }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error !== null) {
    // Mensaje único para credenciales malas: no filtrar si el email existe.
    return { error: t('badCredentials') }
  }

  revalidatePath('/', 'layout')
  redirect(localizedPath(await getLocale(), '/'))
}

export async function signUp (
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const t = await getTranslations('errors.auth')
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (name === '') {
    return { error: t('missingName') }
  }
  if (email === '') {
    return { error: t('missingEmail') }
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: t('passwordTooShort') }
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
      return { error: t('emailTaken') }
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
  const t = await getTranslations('errors.auth')
  const email = String(formData.get('email') ?? '').trim()

  if (email === '') {
    return { error: t('resetEmailRequired') }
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
      return { error: t('resetRateLimit') }
    }
    return { error: t('resetFailed') }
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
  const t = await getTranslations('errors.auth')
  const password = String(formData.get('password') ?? '')
  const repeat = String(formData.get('repeat') ?? '')

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: t('passwordTooShort') }
  }
  if (password !== repeat) {
    return { error: t('passwordsDontMatch') }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error !== null) {
    if (error.code === 'same_password') {
      return { error: t('samePassword') }
    }
    // Sin sesión de recovery (link caducado o ya usado) updateUser falla:
    // mensaje honesto que apunta de vuelta al inicio del flujo.
    return { error: t('resetLinkExpired') }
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
