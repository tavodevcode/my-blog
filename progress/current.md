# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** 51 — `fix_feed_tab_scroll`
- **Inicio:** 2026-06-17
- **Agente:** implementer

## Plan

- Añadir `scroll={false}` al `<TransitionLink>` del `TabLink` de
  `src/components/ui/feed-tabs.tsx` (tabs Latest/Popular/Following del home).
- Lo mismo en `src/components/ui/dashboard-tabs.tsx` (tabs Published/Drafts/
  Archived, `?tab=`) por consistencia.
- NO tocar el provider: ya propaga `scroll` end-to-end
  (`transition-link.tsx:67` → `transition-router-provider.tsx:233,238`,
  rama same-pathname `:246-248` hace `push` directo con `{ scroll }`).
- Tests RTL: mockear `@/components/ui/transition-link` para exponer `scroll`
  en el DOM y asertar `scroll={false}` en las tabs de ambos componentes.
- `./init.sh` verde + e2e afectado (`home.spec.ts`, `dashboard.spec.ts`).

## Notas

- Diagnóstico/causa: `progress/explore_fix_feed_tab_nav.md`. El salto al tope
  lo causa el scroll-to-top por defecto de Next en `router.push` (las tabs
  navegan a same-pathname `/` o `/dashboard`, solo cambia el query, así que
  el foco-a-h1 de la f28 ni corre — usa `usePathname`).
