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
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
