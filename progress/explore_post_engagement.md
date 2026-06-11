# Explore — Claps y Bookmarks (feature 11: post_engagement)

> Verificado por el leader el 2026-06-11 contra `my-blog.ui.lib.pen` y la
> migración de la f4. Subagentes sin MCP pencil: este archivo es la fuente
> de verdad. Refs visuales ya existentes: `progress/design-refs/b7LwnQ.jpeg`
> (Article Reader, byline) y `W4saxa.png` (Post Card).

## Hallazgo clave del diseño

El `.pen` NO tiene UI de claps en ningún frame (búsqueda exhaustiva: solo
existen 3 iconos `bookmark` — byline del artículo `KRU6g`, hint de Library,
tab bar mobile — y el dashboard usa views/reads/followers). El único
engagement diseñado es el **bookmark del byline** del Article Reader
(lucide `bookmark` 20px `$text-secondary`, fila gap 18 con share y
ellipsis, hoy aria-hidden por la f7).

## Esquema real (migración f4 — verificado)

- `claps`: fila única por `(post_id, user_id)` con `count integer 1..50`
  (estilo Medium: claps múltiples con tope 50; constraint CHECK en DB).
- `bookmarks`: PK `(post_id, user_id)`.
- RLS f4: lectura pública; insert/update/delete solo del dueño.

## Decisiones de UI (extensión mínima en el lenguaje del diseño)

1. **Article Reader — byline actions** (fila existente gap 18):
   - **Clap** (extensión documentada, no existe en el .pen): control a la
     IZQUIERDA del bookmark — botón con lucide `hand-heart` 20px +
     contador (total de claps del post) Geist 13 `$text-muted` al lado.
     Estado: `$text-secondary` sin clap propio; `$accent-primary` cuando el
     usuario ya aplaudió. Click = +1 clap (tope 50 por usuario, el del
     CHECK); `aria-pressed` + label accesible con el conteo. Optimista o
     con revalidate — sin pantalla rota.
   - **Bookmark**: el icono del diseño se vuelve botón real toggle —
     `$text-secondary` sin guardar, `$accent-primary` (y fill) guardado,
     `aria-pressed`. Persiste entre sesiones (tabla bookmarks).
   - **Share y ellipsis siguen decorativos aria-hidden** (sin feature).
   - Anónimo que pulsa clap o bookmark → redirect `/signin`.
2. **Post Card**: el diseño W4saxa no trae engagement → SOLO bookmark,
   discreto: botón 16-18px alineado a la derecha de la fila Meta (client
   island; la card sigue siendo server). Sin claps en la card (sin diseño
   y sin acceptance que lo pida).

## Server Actions y datos

- `lib/actions/engagement.ts`: `clapPost(postId)` (upsert incrementando
  `count` con tope 50 — clampa, no explotes con el CHECK) y
  `toggleBookmark(postId)`. Ambas: sin sesión → `redirect('/signin')`;
  con éxito → `revalidatePath` de las rutas afectadas.
- Contadores REALES desde la DB: total de claps del post (suma de
  `count`), estado propio (mi count / mi bookmark). Query nueva si hace
  falta (patrón f5: archivo por query + int test) o extensión de
  `getPostBySlug` — decide leyendo lo existente; los PostCard necesitan el
  estado de bookmark del usuario para pintar el toggle (query batch por
  lista de post ids, no N+1).

## Tests (acceptance)

- **Integración** de ambas acciones: clap incrementa y respeta el tope 50;
  bookmark guarda/quita y persiste; RLS impide escribir como anon o sobre
  filas ajenas. ⚠️ Revisa si `seed.int.test.ts` asserta conteos de
  claps/bookmarks del seed: las filas creadas por E2E NO deben romperlo —
  acota como en f8/f10 (las cuentas e2e usan emails `e2e+...`).
- **E2E `e2e/engagement.spec.ts`**: signin → abrir artículo del seed →
  clap (el contador visible incrementa) → bookmark → reload (persiste) →
  signout → como anónimo, clap/bookmark redirige a /signin. Re-ejecutable
  (mismo usuario e2e puede re-clapear hasta el tope: usa usuario e2e nuevo
  por run, patrón f8).
- RTL de los componentes nuevos (ClapButton, BookmarkButton): estados,
  aria-pressed, colocados al lado.

## Protocolo de fidelidad visual

1. Implementer: el byline debe seguir CALCANDO `b7LwnQ.jpeg` (los iconos
   20px gap 18; el clap+contador se integra a la izquierda con el mismo
   lenguaje); la card sigue calcando `W4saxa.png` con el bookmark discreto.
   Registra capturas en `progress/impl_post_engagement.md`.
2. Reviewer: captura el byline real con sesión (estado normal y con
   clap/bookmark activos) y compara; `./init.sh` verde (el acceptance de
   la f11 no exige --full en review, pero el E2E nuevo debe correr verde).
3. Leader: comparación final vía pencil contra b7LwnQ (byline).
