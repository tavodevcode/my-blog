# Convenciones — Estilo, nombres y estructura

> La IA predice mejor cuando el repo se parece a sí mismo. Sigue estas reglas
> al pie de la letra; la homogeneidad vale más que tu preferencia personal.

## Lenguaje y herramientas

- **TypeScript estricto** (`strict: true`). Sin `any`; si es inevitable,
  justifícalo con un comentario en la línea.
- **Solo pnpm.** `pnpm add`, `pnpm run`, `pnpm exec`, `pnpm dlx`. npm y yarn
  están prohibidos (el `init.sh` falla si aparece otro lockfile).
- **Estilo de código = neostandard** (sin semicolons, comillas simples,
  2 espacios). No hay Prettier: el formato lo resuelve `pnpm lint --fix`.
  Lo que diga `pnpm lint` es la ley.

## Nombres

- Archivos: `kebab-case.tsx` / `kebab-case.ts` (`post-card.tsx`, `get-feed-posts.ts`).
- Componentes React: `PascalCase` (`PostCard`).
- Funciones y variables: `camelCase`. Constantes module-level: `UPPER_SNAKE`.
- Hooks: `use-*.ts` / `useNombre`.
- Server Actions: verbos (`publishPost`, `signIn`, `toggleBookmark`).
- Queries: `get*` / `search*` (`getFeedPosts`, `searchPosts`).

## React / Next.js

- **Server Components por defecto.** `"use client"` solo cuando hay
  interactividad real, y en la hoja del árbol (no en páginas enteras).
- Las páginas (`app/**/page.tsx`) componen; no contienen lógica de datos
  más allá de llamar a `lib/queries`.
- Estilos: solo clases Tailwind mapeadas a tokens (`bg-surface-card`,
  `text-text-primary`, `rounded-full`, `font-heading`). Cero hex fuera de
  `globals.css`.
- El efecto **crayon** de botones (sombra `#5B463652` offset 2,3 + stroke
  interior color text-primary) y el **squiggle underline** de nav activa se
  implementan **una sola vez** como componente/utilidad y se reutilizan.
  Nunca los copies ad hoc.
- Imágenes: usa `next/image` con los assets de `public/images/`.

## Imports

- Alias `@/` para imports internos (`@/components/ui/button`).
- Orden: externos primero, internos después. (ESLint lo verifica.)

## Tests

- **Colocados**: `post-card.test.tsx` junto a `post-card.tsx`.
- Integración contra Supabase local: `*.int.test.ts` (corren con
  `pnpm test:int`, requieren Docker arriba).
- E2E: `e2e/*.spec.ts` con Playwright.
- Nombres descriptivos en el `it()`: qué se espera y bajo qué condición.
- Unit tests de componentes: Testing Library, queries por rol/label
  (`getByRole` > `getByLabelText` > `getByTestId`).
- No mockees Supabase en tests de integración: usa la instancia local real.

## Manejo de errores

- Server Actions devuelven errores tipados que el formulario muestra al
  usuario (nunca stack traces ni pantallas rotas).
- Recursos inexistentes (slug, username): `notFound()` de Next.js.
- Errores inesperados: `error.tsx` boundary estilizado según el diseño.

## Comentarios

- Solo "porqués" no obvios. Nada de comentarios que repiten el código.
- En español o inglés, pero consistente dentro del archivo.
