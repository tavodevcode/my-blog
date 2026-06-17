# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** (ninguna)
- **Inicio:** —
- **Agente:** —

## Estado del backlog

**52/52 features en `done`.** Sin features `pending` ni `in_progress`.

Último lote (bugfixes de las regresiones que reportó el usuario sobre las
mejoras 46–49), cerrado el 2026-06-17 — ver `progress/history.md`:

- **50** `fix_editor_nested_form` — error de hidratación `<form>` dentro de `<form>` en `/write` — commit `db748eb`.
- **51** `fix_feed_tab_scroll` — pestañas del home/dashboard saltaban al inicio — commit `4c2ad4a`.
- **52** `fix_follow_buttons_coverage` — botones Follow inertes en /authors, /search y la bio del post — **pendiente de commit**.

## Notas / deuda conocida (no bloquea)

- Flakes e2e de paralelismo/arranque ajenos a estas features: `mobile-extended.spec.ts:76`,
  `engagement.spec.ts:25`, `dashboard.spec.ts:105` (pasan aislados). El flaky de foco f28
  (`a11y-seo.spec.ts:21`) ya se estabilizó (commit `a76af6d`). Conviene fijar `--workers`
  en `playwright.config.ts` para reducir estos flakes de paralelismo.
- Los tests E2E publican posts que persisten en la DB local (se ven "E2E archive harbor…"
  en el feed): `pnpm db:reset` los limpia. Si molesta de forma recurrente, valorar que los
  e2e limpien lo que crean o usen una DB de test aislada.
