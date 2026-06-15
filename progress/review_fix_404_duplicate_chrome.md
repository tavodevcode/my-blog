# Review — feature 32 `fix_404_duplicate_chrome`

**Veredicto:** APPROVED

## Acceptance (mapeo)
- A1 — UN solo TopNav/Footer (desktop) y UN solo MobileNav (mobile) en un
  `notFound()` dentro de `(main)`: **[x]**
  Verificado por estructura y por E2E live (`/author/este-username-no-existe`
  → status 404, `navigation[name=Main]` count 1, `contentinfo` count 1 en
  desktop; `navigation[name=Mobile]` count 1 en mobile).
- A2 — URL raíz sin match sigue mostrando el 404 con su chrome propio: **[x]**
  `src/app/not-found.tsx` conserva TopNav/MobileNav/Footer + lectura de sesión
  + `metadata`; E2E live de `/zzz-no-existe` (404 + chrome + CTA Back home → /).
- A3 — Contenido del 404 compartido (no duplicado) + tests del root y del
  `(main)/not-found`: **[x]**
  `src/components/ui/not-found-content.tsx` (puro) + 3 suites de test.
- A4 — Cero hex fuera de globals.css; `./init.sh` verde: **[x]**

## Estructura (foco de la review)
- `src/components/ui/not-found-content.tsx` — componente **ui puro**: solo el
  `<main id='main' tabIndex={-1}>` con sparkles + ilustración erizo + kicker
  ERROR 404 + título + texto + CTAs. Sin chrome, sin sesión, sin import de
  supabase-js. Markup/clases **byte-idénticos** al `<main>` inline anterior
  (comparado contra `git show HEAD:src/app/not-found.tsx`): fidelidad
  iDUxR/Q2IWC intacta; `#main`/tabIndex de la f28 conservados.
- `src/app/not-found.tsx` (root) — conserva `<div flex min-h-dvh flex-col>` +
  TopNav (desktop) + MobileNav + `<NotFoundContent />` + Footer (desktop);
  lee sesión server-side y exporta `metadata`. Sin TabBar (frame Q2IWC). OK.
- `src/app/(main)/not-found.tsx` (NUEVO) — Server Component síncrono y puro:
  `<div flex flex-1 flex-col><NotFoundContent /></div>`, `export const metadata`.
  Sin nav/footer/sesión. El `flex-1` resuelve el alto dentro del
  `<div className='flex-1'>` con que `(main)/layout.tsx` envuelve children
  (centrado vertical mobile). Correcto: el chrome lo aporta el layout una vez.
- Confirmado que el root layout NO monta chrome → justifica que el root
  not-found lo monte él mismo; `(main)/layout.tsx` monta chrome (incl. TabBar)
  una sola vez. La nota de diseño (404 dentro de (main) en mobile muestra
  TabBar; root not-found sin TabBar) es consistente y acordada en la spec.

## Tests
- `not-found-content.test.tsx` (puro: contenido, CTAs, sin navigation/
  contentinfo, ilustración decorativa).
- `(main)/not-found.test.tsx` (afirma NO navigation / NO contentinfo →
  guarda contra el regreso del bug; mantiene `#main` tabIndex -1).
- `not-found.test.tsx` (root: chrome completo, sesión → Write, CTA aislado
  en `<main>`, ilustración decorativa) actualizado al nuevo reparto.
- 4 capas respetadas; cero deps nuevas (`git diff --stat` package.json/lock
  vacío); cero hex fuera de globals.css; neostandard + TS estricto limpios.

## Comandos ejecutados (verde)
- `./init.sh` → todo [OK]; cero hex; lint; typecheck; **626 passed (119 files)**.
- `pnpm exec playwright test e2e/not-found.spec.ts --workers=2` →
  **4 passed** (desktop-1440 + mobile-390).
- `git diff --stat HEAD -- package.json pnpm-lock.yaml` → vacío (cero deps).
- `grep supabase-js` en los nuevos archivos → vacío (sin acceso directo).

## Fidelidad visual
No aplica comparación Pencil: fix estructural sin cambio de diseño. El markup
del contenido es idéntico al 404 previo (verificado contra HEAD), por lo que
la fidelidad iDUxR (desktop) / Q2IWC (mobile) se preserva por construcción.

## Cambios requeridos
Ninguno.
