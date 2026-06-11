# Arquitectura — Qué significa "hacer un buen trabajo" en gusblog

> Los revisores evalúan el código contra este archivo. Si tu cambio no encaja
> en estas capas, está mal aunque funcione.

## El proyecto

**gusblog** es un blog literario estilo Medium. La UI es **idéntica** al diseño
de `my-blog.ui.lib.pen` (ver `docs/design-map.md`). Stack: Next.js (App Router)
+ TypeScript estricto + Tailwind CSS 4 + Supabase (Postgres + Auth).

## Las 4 capas (y solo 4)

```
src/
├── app/                  # 4. Rutas: composición pura
├── components/
│   ├── ui/               # 1. Componentes puros de presentación
│   └── layout/           # 2. Composición de layout (TopNav, Footer, TabBar)
└── lib/
    ├── supabase/         # 3a. Clientes @supabase/ssr (server, client, middleware)
    ├── queries/          # 3b. Lecturas server-side tipadas
    └── actions/          # 3c. Server Actions para mutaciones
```

1. **`components/ui/`** — componentes puros: reciben props, no hacen fetching,
   no conocen Supabase. `"use client"` solo si hay interactividad real
   (estado, eventos). Ejemplos: `Button`, `TagPill`, `Avatar`, `NavLink`,
   `PostCard`.
2. **`components/layout/`** — composición de layout: `TopNav`, `Footer`,
   `TabBar` mobile. Pueden recibir datos (p. ej. el usuario de la sesión)
   pero no los buscan ellos.
3. **`lib/`** — todo el acceso a datos:
   - `lib/supabase/{server.ts,client.ts,middleware.ts}` según el patrón
     `@supabase/ssr`. **Ningún componente importa `@supabase/supabase-js`
     directamente.**
   - `lib/queries/*.ts` — funciones de lectura server-side, tipadas con
     `lib/supabase/database.types.ts` (generado con
     `pnpm exec supabase gen types typescript --local`).
   - `lib/actions/*.ts` — Server Actions para mutaciones (auth, publish,
     clap, bookmark, settings).
4. **`app/`** — composición pura: un `page.tsx` llama queries y compone
   componentes. **Server Components por defecto.**

## Design tokens

- Los tokens viven en **un solo lugar**: `src/app/globals.css`, como bloque
  `@theme` de Tailwind 4, con los 16 valores exactos del `.pen`
  (ver tabla en `docs/design-map.md`).
- **Prohibido cualquier literal hex de color fuera de `globals.css`**
  (`./init.sh` lo verifica con grep y falla si encuentra alguno).
- Las fuentes se cargan con `next/font` y se exponen como
  `--font-heading` / `--font-body` / `--font-caption`.

## Auth y datos

- Supabase Auth email/password. La sesión se refresca en `middleware.ts`.
- Rutas protegidas: `/write`, `/library`, `/dashboard`, `/settings` →
  redirigen a `/signin` si no hay sesión.
- El esquema de DB vive en `supabase/migrations/` (SQL versionado) +
  `supabase/seed.sql`. **Toda tabla lleva RLS**: lectura pública solo de
  posts `published`; escrituras solo del dueño.
- `pnpm exec supabase db reset` debe reconstruir la DB completa desde cero
  en cualquier momento.

## Qué NO hacer

- ❌ Gestores de estado globales (Redux, Zustand…). El estado del servidor
  vive en el servidor.
- ❌ API routes cuando un Server Action basta.
- ❌ Fetching en componentes de `ui/`.
- ❌ Estilos inline con colores o valores mágicos fuera de los tokens.
- ❌ Dependencias nuevas sin justificarlas en `progress/current.md`.
- ❌ npm o yarn. Solo pnpm.
