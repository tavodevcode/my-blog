import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePrefersReducedMotion } from './use-prefers-reduced-motion'

type Listener = (event: MediaQueryListEvent) => void

function mockMatchMedia (initialMatches: boolean) {
  const listeners = new Set<Listener>()
  const mql = {
    matches: initialMatches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
  }
  const matchMedia = vi.fn(() => mql as unknown as MediaQueryList)
  vi.stubGlobal('matchMedia', matchMedia)
  return {
    matchMedia,
    emit: (matches: boolean) => {
      mql.matches = matches
      listeners.forEach(listener => listener({ matches } as MediaQueryListEvent))
    },
    listenerCount: () => listeners.size,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('usePrefersReducedMotion', () => {
  it('refleja matches=true cuando el usuario pide reduce', () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(true)
  })

  it('refleja matches=false por defecto', () => {
    mockMatchMedia(false)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)
  })

  it('reacciona a cambios de la media query', () => {
    const { emit } = mockMatchMedia(false)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)
    act(() => emit(true))
    expect(result.current).toBe(true)
  })

  it('se desuscribe del listener al desmontar', () => {
    const harness = mockMatchMedia(false)
    const { unmount } = renderHook(() => usePrefersReducedMotion())
    expect(harness.listenerCount()).toBe(1)
    unmount()
    expect(harness.listenerCount()).toBe(0)
  })

  describe('sin matchMedia (SSR-safe)', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', undefined)
    })

    it('devuelve false sin lanzar cuando matchMedia no existe', () => {
      const { result } = renderHook(() => usePrefersReducedMotion())
      expect(result.current).toBe(false)
    })
  })
})
