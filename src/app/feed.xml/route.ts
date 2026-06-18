import { redirect } from 'next/navigation'

import { routing } from '@/i18n/routing'

// /feed.xml raíz (feature 57): el feed real vive por locale en
// /[locale]/feed.xml. Esta ruta sin prefijo redirige al feed del locale por
// defecto (/es/feed.xml) — back-compat del <link rel="alternate"> que la f55
// emitía hacia /feed.xml. El proxy excluye las rutas con punto del matcher, así
// que este handler se ejecuta directamente (no hay rewrite de next-intl).
export function GET (): never {
  redirect(`/${routing.defaultLocale}/feed.xml`)
}
