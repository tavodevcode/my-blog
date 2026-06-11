// Configuración compartida por los tres clientes @supabase/ssr.
//
// Los fallbacks son los valores deterministas del stack LOCAL de Supabase
// (los imprime `pnpm exec supabase start` y están documentados en
// .env.example). Son seguros de committear: solo funcionan contra la
// instancia local. En despliegues reales, el entorno los sobreescribe.
//
// Las referencias a process.env.NEXT_PUBLIC_* deben quedar literales para
// que Next.js pueda inlinearlas en el bundle del navegador.

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321'

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'
