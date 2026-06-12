// Secciones de /settings (feature 19), patrón searchParam de los tabs del
// dashboard (f18): Profile es la default y Account vive en ?section=account.
// Notifications y Newsletter del menú son presentacionales (sin feature
// detrás), así que cualquier otro valor cae honestamente en 'profile'.

export type SettingsSection = 'profile' | 'account'

export function parseSettingsSection (raw: string | string[] | undefined): SettingsSection {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value === 'account' ? 'account' : 'profile'
}
