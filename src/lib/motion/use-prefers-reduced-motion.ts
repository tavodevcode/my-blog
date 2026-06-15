'use client'

import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe (onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }
  const mediaQuery = window.matchMedia(QUERY)
  mediaQuery.addEventListener('change', onChange)
  return () => mediaQuery.removeEventListener('change', onChange)
}

function getSnapshot (): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(QUERY).matches
}

// SSR-safe vía useSyncExternalStore: en el servidor (getServerSnapshot)
// devuelve `false` para no asumir preferencias, y el cliente se sincroniza
// con la media query sin setState dentro de un efecto.
export function usePrefersReducedMotion (): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
