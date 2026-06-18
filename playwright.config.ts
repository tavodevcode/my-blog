import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Estabilidad del gate (deuda de flakes de paralelismo, ver progress/current.md):
  // cap de workers (verificado 0 flakes a 3) + 1 retry para absorber flakes
  // transitorios sin enmascarar fallos reales (un fallo real falla ambos intentos).
  // `trace: 'on-first-retry'` ya captura la traza del reintento para depurar.
  workers: 3,
  retries: 1,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120000,
  },
  projects: [
    {
      name: 'desktop-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      // Pixel 7 (Chromium) en vez de iPhone (WebKit) para depender de un solo browser.
      name: 'mobile-390',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
  ],
})
