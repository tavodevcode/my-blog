import { routing } from './routing'

// Prefija un path interno con un locale (feature 56). El path se pasa SIN prefijo
// (`/signin`, `/post/x`, `/check-email?email=…`); el locale lo añade aquí. Para
// '/' produce '/<locale>'.
//
// Se usa en Server Components / Server Actions junto al `redirect` NATIVO de Next
// (síncrono, retorna `never`), p. ej.:
//   const locale = await getLocale()
//   redirect(localizedPath(locale, '/signin'))
// Importante: NO se usa el `redirect` de `next-intl/navigation`, porque al
// destructurarlo de `createNavigation` pierde su tipo de retorno `never` (overload
// condicional), y TS deja de narrowear el control flow tras él (exigiría un return
// y rompería el type-narrowing de `profile`/`user`). El `redirect` nativo síncrono
// con el path ya prefijado sí corta el flujo y narrowea correctamente.
export function localizedPath (locale: string, path: string): string {
  const safeLocale = routing.locales.includes(locale as typeof routing.locales[number])
    ? locale
    : routing.defaultLocale
  const normalized = path === '/' ? '' : path
  return `/${safeLocale}${normalized}`
}
