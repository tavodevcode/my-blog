import { createNavigation } from 'next-intl/navigation'

import { routing } from './routing'

// Wrappers de navegación locale-aware (feature 56): prefijan el locale activo
// automáticamente. `usePathname` aquí devuelve el path SIN prefijo (clave para
// el active-state del nav y para que los 24 call-sites pasen hrefs sin prefijo).
// `getPathname({locale, href})` se usa server-side (sitemap/hreflang en la f57).
// `TransitionLink` y `TransitionRouterProvider` usan estos por debajo: el prefijo
// lo añade next-intl, la View Transition la sigue gestionando el provider.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing)
