// Helper de tema compartido server+client (feature 30). Sin librerías de
// estado: el tema vive en una cookie `theme` legible por el server (SSR sin
// flash) y por el client (toggle). El default es null = "seguir al sistema"
// (no se pinta data-theme y manda el @media prefers-color-scheme).

export type Theme = 'light' | 'dark'

/** Nombre de la cookie que persiste la preferencia explícita del usuario. */
export const THEME_COOKIE = 'theme'

/** ~1 año en segundos (max-age de la cookie de preferencia). */
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/**
 * Normaliza un valor crudo (de cookie, cabecera, etc.) a un Theme válido o
 * null cuando no hay preferencia explícita (→ seguir al sistema).
 */
export function normalizeTheme (value: string | null | undefined): Theme | null {
  return value === 'light' || value === 'dark' ? value : null
}

/** Cadena `Set-Cookie`/`document.cookie` para persistir la preferencia. */
export function serializeThemeCookie (theme: Theme): string {
  return `${THEME_COOKIE}=${theme}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax`
}
