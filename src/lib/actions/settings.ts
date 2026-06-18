'use server'

import { getLocale, getTranslations } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { localizedPath } from '@/i18n/server-redirect'
import { updateProfileRow } from '@/lib/actions/settings-core'
import {
  readProfileFields,
  validateProfileFields,
} from '@/lib/profile-fields'
import { createClient } from '@/lib/supabase/server'

// Server Actions de /settings (feature 19). Mismo patrón que auth (f8) y
// editor (f10): errores tipados que el formulario muestra inline vía
// useActionState; nunca pantalla rota ni error crudo de Postgres.
//
// i18n (feature 57): los mensajes visibles salen de `errors.settings` vía
// getTranslations (locale del request). El núcleo `validateProfileFields`
// (profile-fields, puro) devuelve CÓDIGOS de error; aquí se traducen a las
// keys homónimas antes de poblar `fieldErrors` (strings ya localizadas que el
// form pinta inline).

export interface ProfileFormState {
  /** Error general (DB caída, RLS…), mostrado como pill sobre el form. */
  error: string | null
  /** Errores por campo (ya traducidos), mostrados inline bajo cada uno. */
  fieldErrors: { name?: string, username?: string }
  /** ISO del último guardado OK: alimenta el caption "Last saved …" real. */
  savedAt: string | null
}

export async function updateProfile (
  _prevState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const t = await getTranslations('errors.settings')
  const fields = readProfileFields(formData)
  const codes = validateProfileFields(fields)
  if (Object.keys(codes).length > 0) {
    const fieldErrors: ProfileFormState['fieldErrors'] = {}
    if (codes.name !== undefined) fieldErrors.name = t(codes.name)
    if (codes.username !== undefined) fieldErrors.username = t(codes.username)
    return { error: null, fieldErrors, savedAt: null }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  const result = await updateProfileRow(supabase, user.id, fields)
  if (!result.ok) {
    if (result.reason === 'duplicate_username') {
      return {
        error: null,
        fieldErrors: { username: t('usernameTaken') },
        savedAt: null,
      }
    }
    return {
      error: t('saveFailed'),
      fieldErrors: {},
      savedAt: null,
    }
  }

  // El nav (avatar + nombre) y el perfil público leen de la DB en el layout:
  // revalidar el layout entero para que reflejen el cambio sin recargar.
  revalidatePath('/', 'layout')
  return { error: null, fieldErrors: {}, savedAt: new Date().toISOString() }
}

export interface PasswordFormState {
  error: string | null
  /** ISO del último cambio OK: el form muestra la confirmación inline. */
  updatedAt: string | null
}

// Coherente con f8/f9 ("At least 8 characters…").
const MIN_PASSWORD_LENGTH = 8

// Cambia la password con la sesión activa (auth.updateUser no exige la
// actual — documentado en el informe). A diferencia de updatePassword (f9,
// flujo de recovery que redirige a /), aquí el usuario se queda en
// /settings con confirmación inline honesta.
export async function changePassword (
  _prevState: PasswordFormState,
  formData: FormData
): Promise<PasswordFormState> {
  const t = await getTranslations('errors.settings')
  const password = String(formData.get('password') ?? '')
  const repeat = String(formData.get('repeat') ?? '')

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: t('passwordTooShort'), updatedAt: null }
  }
  if (password !== repeat) {
    return { error: t('passwordsDontMatch'), updatedAt: null }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  const { error } = await supabase.auth.updateUser({ password })
  if (error !== null) {
    if (error.code === 'same_password') {
      return { error: t('samePassword'), updatedAt: null }
    }
    return { error: t('passwordFailed'), updatedAt: null }
  }

  return { error: null, updatedAt: new Date().toISOString() }
}
