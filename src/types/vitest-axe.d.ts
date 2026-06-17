import 'vitest'
import type { NoViolationsMatcherResult } from 'vitest-axe/matchers'

// Augmenta el `expect` de Vitest con el matcher toHaveNoViolations (axe-core vía
// vitest-axe), registrado en vitest.setup.ts. El paquete trae su propia
// declaración para `namespace Vi` (Vitest <4); Vitest 4 expone el tipo en
// `declare module 'vitest'` → se replica aquí el mismo patrón que usa jest-dom.
// Se declara el método directamente (no `extends AxeMatchers`) para no dejar una
// interface vacía que ESLint rechaza con no-empty-object-type.
declare module 'vitest' {
  interface Assertion {
    toHaveNoViolations: () => NoViolationsMatcherResult
  }
  interface AsymmetricMatchersContaining {
    toHaveNoViolations: () => NoViolationsMatcherResult
  }
}
