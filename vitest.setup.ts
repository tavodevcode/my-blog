import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// Con globals: false, RTL no registra su auto-cleanup: se hace explícito aquí
// para que cada `it` parta de un DOM limpio.
afterEach(() => {
  cleanup()
})
