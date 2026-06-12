import type { TypedSupabaseClient } from '@/lib/supabase/server'
import type { ProfileFieldValues } from '@/lib/profile-fields'

// Núcleo del update de perfil de /settings (feature 19). Sin 'use server':
// la Server Action updateProfile (settings.ts) lo envuelve y los tests de
// integración lo ejercitan directo con clientes reales (patrón posts-core).
//
// Seguridad: el id viene SIEMPRE de la sesión (auth.uid()), nunca del
// cliente, y la RLS profiles_update_own es el segundo cinturón — si la fila
// no es del usuario el update afecta 0 filas y devolvemos 'not_found'.

export type UpdateProfileRowResult =
  | { ok: true }
  | { ok: false, reason: 'duplicate_username' | 'not_found' | 'unknown' }

// SQLSTATE de unique_violation: otro perfil ya tiene ese username. La
// pre-validación no puede verlo venir (carrera) así que se mapea aquí.
const UNIQUE_VIOLATION = '23505'

export async function updateProfileRow (
  supabase: TypedSupabaseClient,
  userId: string,
  fields: ProfileFieldValues
): Promise<UpdateProfileRowResult> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      name: fields.name,
      username: fields.username,
      bio: fields.bio,
      avatar_url: fields.avatar,
    })
    .eq('id', userId)
    .select('id')
    .maybeSingle()

  if (error !== null) {
    if (error.code === UNIQUE_VIOLATION) return { ok: false, reason: 'duplicate_username' }
    return { ok: false, reason: 'unknown' }
  }
  if (data === null) return { ok: false, reason: 'not_found' }
  return { ok: true }
}
