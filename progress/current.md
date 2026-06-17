# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** (ninguna)
- **Inicio:** —
- **Agente:** —

## Estado del backlog

**45/45 features en `done`.** El último cierre fue la feature 45
(`publish_date_picker`), resumida en `progress/history.md`
(2026-06-17). No hay features `pending` ni `in_progress`.

## Pendiente de decisión del usuario

- **Higiene de commits:** las features 44 y 45 quedan en el working tree **sin
  commit propio** (el repo está committeado hasta la f43). Hay que decidir cómo
  separarlas/commitearlas.
- **Deuda técnica (follow-up):** estabilizar el flaky `e2e/a11y-seo.spec.ts:21`
  (foco/timing del rAF del `transition-router-provider` al navegar a `/authors`;
  deuda de la f28, ajena a la f45) y fijar `--workers` en `playwright.config.ts`.
