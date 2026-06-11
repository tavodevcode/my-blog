import { expect, test } from '@playwright/test'

// Smoke del Home Feed (feature 6), contra pnpm dev + Supabase local seedeado.
// Sustituye al smoke del placeholder de bootstrap.
test('la home responde y muestra el hero con el feed real del seed', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Stories worth slowing down for' })
  ).toBeVisible()

  // Acceptance: al menos 3 posts visibles (cards del feed + featured, todos <article>)
  const articles = page.getByRole('article')
  await expect.poll(() => articles.count()).toBeGreaterThanOrEqual(3)

  // Las cards enlazan a /post/[slug] (la ruta llega en la f7; el link ya existe)
  const postLinks = page.locator('article a[href^="/post/"]')
  expect(await postLinks.count()).toBeGreaterThanOrEqual(3)
})
