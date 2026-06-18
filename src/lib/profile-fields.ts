// Lectura y validación de los campos editables del Public Profile de
// /settings (feature 19). Núcleo puro (sin 'use server') para poder
// testearlo unitario; la Server Action updateProfile lo envuelve.

export interface ProfileFieldValues {
  name: string
  username: string
  bio: string | null
  avatar: string | null
}

// Códigos de error de campo (feature 57): el núcleo es puro y NO conoce i18n,
// así que devuelve un código estable por error; la Server Action (settings.ts)
// lo traduce vía el namespace `errors.settings`. Cada código mapea 1:1 a una key.
export type ProfileFieldErrorCode =
  | 'nameEmpty'
  | 'usernameEmpty'
  | 'usernameLength'
  | 'usernameFormat'

export interface ProfileFieldErrors {
  name?: ProfileFieldErrorCode
  username?: ProfileFieldErrorCode
}

// Mismos límites que el CHECK de la DB (char_length between 3 and 39).
export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 39

// El repo no tenía regla de formato (el trigger de signup deriva el username
// del email): se fija aquí la del explore (decisión 2): minúsculas, dígitos
// y guiones. normalizeUsername baja a lowercase antes de validar para que
// "MayaLinde" no falle por mayúsculas accidentales.
export const USERNAME_PATTERN = /^[a-z0-9-]+$/

export function normalizeUsername (raw: string): string {
  return raw.trim().toLowerCase()
}

export function readProfileFields (formData: FormData): ProfileFieldValues {
  const bio = String(formData.get('bio') ?? '').trim()
  const avatar = String(formData.get('avatar') ?? '').trim()
  return {
    name: String(formData.get('name') ?? '').trim(),
    username: normalizeUsername(String(formData.get('username') ?? '')),
    // bio y avatar_url son nullables en la DB: vacío significa "sin valor".
    bio: bio === '' ? null : bio,
    avatar: avatar === '' ? null : avatar,
  }
}

export function validateProfileFields (fields: ProfileFieldValues): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {}

  if (fields.name === '') {
    errors.name = 'nameEmpty'
  }

  if (fields.username === '') {
    errors.username = 'usernameEmpty'
  } else if (
    fields.username.length < USERNAME_MIN_LENGTH ||
    fields.username.length > USERNAME_MAX_LENGTH
  ) {
    errors.username = 'usernameLength'
  } else if (!USERNAME_PATTERN.test(fields.username)) {
    errors.username = 'usernameFormat'
  }

  return errors
}
