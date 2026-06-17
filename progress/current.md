# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** (ninguna)
- **Inicio:** —
- **Agente:** —

## Estado del backlog

**49/49 features en `done`.** El lote de 4 mejoras pedidas por el usuario
(features 46–49) quedó cerrado el 2026-06-17 (ver `progress/history.md`):

- **47** `write_editor_chrome` — back al dashboard + UserMenu en `/write` — commit `4b4cc3e`.
- **46** `dashboard_archive` — pestaña Archived funcional (archivar/desarchivar) — commit `46ca361`.
- **48** `follow_system` — tabla follows + botón Follow funcional + Message quitado — commit `6fb7581`.
- **49** `home_feed_tabs` — Latest/Popular/Following funcionales + Audio quitado — **pendiente de commit**.

No hay features `pending` ni `in_progress`.

## Pendiente de decisión del usuario

- **Trabajo f28 sin commitear (no es de este lote):** otro esfuerzo dejó en el
  working tree el fix del flaky `e2e/a11y-seo.spec.ts:21` —
  `src/components/providers/transition-router-provider.tsx` (+ test),
  `e2e/a11y-seo.spec.ts`, e `impl_flaky_a11y_focus.md` / `review_flaky_a11y_focus.md`.
  El leader NO lo committeó (no es de las features 46–49). Queda para que el usuario
  decida cómo commitearlo.
- **Flakes e2e ajenos conocidos (no bloquean):** `a11y-seo.spec.ts:21` (deuda f28,
  el fix anterior lo aborda) y `mobile-extended.spec.ts:76` / `engagement.spec.ts:25`
  / `dashboard.spec.ts:105` (paralelismo/arranque; pasan aislados). Conviene fijar
  `--workers` en `playwright.config.ts`.
