# Explore: estado del código para mobile_core (feature 21)

> Auditoría hecha por un explorer read-only; persistida por el leader.

## 1. Estado responsive actual

- **Cero breakpoints Tailwind** en uso (sm:/md:/lg:). Codebase 100% desktop-first (1440px).
- `src/app/layout.tsx`: minimalista (fonts + globals). OK.
- **TopNav** `src/components/layout/top-nav.tsx`: px-16, gap-8, SearchPill w-[170px], 4 links + 2 botones → **rompe a 390px**.
- **Footer** `src/components/layout/footer.tsx`: px-30, una fila space-between → **rompe**.
- **Home Hero** `src/app/(main)/(home)/page.tsx`: ilustraciones w-[220px]×2 + caja w-[620px] → **rompe**.
- **FeedGrid** `src/components/ui/feed-grid.tsx`: grid-cols-3 fija → **rompe**.
- **Auth** `src/components/ui/auth-form-panel.tsx`: campos w-[360px] → **funciona a 390px** (margen 15px).
- **WriteEditor** `src/components/ui/write-editor.tsx`: columnas 760px + 320px → **rompe**.
- **No existe** MobileNav ni TabBar.

## 2. Inventario de piezas

Layout: `top-nav.tsx`, `footer.tsx`, `user-menu.tsx` (dropdown absolute right-0).
UI: `button.tsx` (primary/secondary, href, SVG crayon), `avatar.tsx` (size, outlined), `tag-pill.tsx` (tone, href), `post-card.tsx` (cover h-[220px]), `featured-story-card.tsx` (560×414), `feed-grid.tsx` (grid-cols-3 + load more), `auth-text-field.tsx` / `auth-password-field.tsx` (360×46 crayon), `auth-form-panel.tsx` (toggle signin/signup, google btn).

Rutas:
- Home: `src/app/(main)/(home)/page.tsx`
- Article: `src/app/(main)/post/[slug]/page.tsx`
- Auth: `src/app/(auth)/signin|signup|reset-password|check-email|new-password/page.tsx` (+ forms; `auth-mail-mark.tsx` 64px)
- Write: `src/app/(editor)/write/page.tsx` → `write-editor.tsx`

Layouts de grupo: `(main)/layout.tsx` = TopNav + children + Footer; `(auth)/layout.tsx` = solo children; `(editor)/layout.tsx` = solo children.

## 3. Playwright

`playwright.config.ts` ya define **2 projects**: `desktop-1440` (Desktop Chrome 1440×900) y `mobile-390` (Pixel 7, 390×844). **Los e2e existentes corren en AMBOS projects** vía `./init.sh --full`. 14 specs en `e2e/` (home, article, auth, reset-password, engagement, authors, author, settings, library, dashboard, write, about, search, topic). Patrón: getByRole/getByText contra localhost:3000, sin fixtures especializados. No hay specs mobile-específicos aún.

## 4. Tests unitarios

RTL + Vitest, colocados `src/**/*.test.tsx`. Convención: describe/it en español, asserts de accesibilidad (getByRole) + toHaveClass de tokens. Ejemplo: `src/components/ui/button.test.tsx`.

## 5. Tokens / estilo hand-drawn

`globals.css` `@theme` (único lugar con hex):
- Colores: `--color-accent-primary #d4916e`, `--color-accent-secondary #c4cfde`, `--color-surface-primary #f3ebe2`, `--color-surface-card #fbf6ef`, `--color-surface-secondary #c5beb6`, `--color-text-primary/secondary/muted`, `--color-border-subtle`, **`--color-crayon #5b4636`**, **`--color-crayon-shadow #5b463652`**, `--color-text-inverse #fff`.
- Radius: md 6 / lg 8 / xl 12 / full.
- Sombras: **`--shadow-crayon: 2px 3px 0 var(--color-crayon-shadow)`**, `--shadow-featured: 0 2px 4px #00000008, 0 12px 32px #0000000f`.
- Fonts: `--font-heading` (Playfair), `--font-body` (Inter), `--font-caption` (Geist).
- Hand-drawn: SVG paths inline con stroke crayon (strokeWidth 1.2–2, preserveAspectRatio='none') + clase `shadow-crayon`.

## 6. Riesgos

1. Anchos fijos sin breakpoints por todos lados (px-16, px-[120px], w-[620px], grid-cols-3…).
2. Los e2e existentes YA corren en mobile-390: ocultar el TopNav en mobile puede romper specs que buscan links del nav → revisar asserts al adaptar (puede requerir `test.skip`/selectores por project o asegurar accesibilidad equivalente en MobileNav).
3. UserMenu absolute respecto al TopNav.
4. WriteEditor de 2 columnas necesita flip vertical / toolbar inferior.
5. Featured card overflow-hidden no responsive.
6. Auth es lo más seguro (360px cabe en 390px).

## Recomendación de descomposición (leader)

- **Sub-tarea A**: MobileNav (PvN67) + TabBar (ggg9M) + integración en `(main)/layout.tsx` + Home (rqTYe) + Article (k2AKJQ) responsive. Desktop intacto (breakpoint md:).
- **Sub-tarea B**: 5 pantallas auth (ksJo2/K06an/I9mwE/YPutl/B4FXp) + Write (P9L6xs) + spec e2e `mobile-core.spec.ts` (home → artículo → signin solo en project mobile-390) + reparar e2e que se rompan en mobile-390.
