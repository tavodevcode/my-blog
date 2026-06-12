import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Tests de integración contra Supabase local (Docker arriba).
// Gated: solo corren via `pnpm test:int` (init.sh --full), nunca en el default.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.int.test.ts'],
    passWithNoTests: true,
    testTimeout: 30000,
    // Los archivos int comparten la misma DB seedada y algunos la mutan
    // (p. ej. get-post-engagement aplaude un post mientras get-featured-posts
    // lee el ranking de claps en dos queries no atómicas). Secuenciar los
    // archivos elimina esa carrera y cualquier futura entre archivos int.
    // Solo afecta a esta config: los unit tests siguen en paralelo.
    fileParallelism: false,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
