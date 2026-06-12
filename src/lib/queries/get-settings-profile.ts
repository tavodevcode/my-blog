import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Datos de /settings (feature 19): el perfil editable completo (incluye bio,
// que getSessionProfile no trae) + el email de auth.users para el campo
// EMAIL read-only (el email no vive en profiles y cambiarlo exige
// confirmación por correo — fuera del scope, decisión 3 del explore).
export async function getSettingsProfile (supabase: TypedSupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, name, bio, avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  if (error) throw new Error(`getSettingsProfile: ${error.message}`)
  if (data === null) return null

  return { ...data, email: user.email ?? '' }
}

export type SettingsProfile = NonNullable<Awaited<ReturnType<typeof getSettingsProfile>>>
