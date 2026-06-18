import path from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['src/**/*.int.test.ts', 'node_modules/**'],
    // next-intl (feature 56) resuelve su variante react-client, que importa
    // `next/navigation`. Con pnpm, `next` no está hoisteado dentro del dir de
    // next-intl, así que vitest falla al resolverlo. Inline-transformamos
    // next-intl (y use-intl) para que la importación de `next/navigation` se
    // resuelva desde el contexto del proyecto, donde `next` sí existe.
    server: {
      deps: {
        inline: [/next-intl/, /use-intl/],
      },
    },
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
