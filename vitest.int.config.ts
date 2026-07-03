import path from 'node:path'
import process from 'node:process'
import { defineConfig } from 'vitest/config'

// Los tests de integración leen SUPABASE_SECRET_KEY (y las demás) del entorno.
// Next autocarga .env para dev/build, pero el runner de vitest no: lo cargamos
// aquí desde .env (gitignoreado) para que los *.int.test.ts vean el secret sin
// hardcodearlo. process.loadEnvFile existe en Node >= 20.6; el catch evita
// romper si el archivo no está (el helper lanzará un error claro entonces).
try {
  process.loadEnvFile(path.resolve(__dirname, '.env'))
} catch {
  // .env ausente: los tests fallarán con el mensaje accionable del helper.
}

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
