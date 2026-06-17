import { afterEach, expect } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import * as axeMatchers from 'vitest-axe/matchers'

// Matcher toHaveNoViolations (axe-core vía vitest-axe). Añadido para la f45
// (acceptance: "sin violaciones axe serias/críticas"): el date picker custom
// (popover con role dialog/grid y foco gestionado) lo justifica. El resto del
// repo valida a11y por roles/atributos y no necesita axe. Solo afecta a tests.
expect.extend(axeMatchers)

// Con globals: false, RTL no registra su auto-cleanup: se hace explícito aquí
// para que cada `it` parta de un DOM limpio.
afterEach(() => {
  cleanup()
})
