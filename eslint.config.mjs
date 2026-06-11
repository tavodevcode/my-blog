import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import neostandard from 'neostandard'

// Estilo de código: neostandard (sin Prettier). Reglas de framework: eslint-config-next.
// neostandard va al final para que su estilo tenga precedencia.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...neostandard({ ts: true }),
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'node_modules/**',
    'ejemplo-harness-subagentes-main/**',
    'public/**',
    'coverage/**',
    'test-results/**',
    'playwright-report/**',
    'supabase/.temp/**',
  ]),
])

export default eslintConfig
