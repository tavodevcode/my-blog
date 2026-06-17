-- Feature 48 (follow_system): seguir autores.
--
-- No existía sistema de follows (los botones Follow/Message del perfil eran
-- decorativos). Tabla de relación follower→following entre profiles, mismo
-- estilo que claps/bookmarks (PK compuesta, RLS user↔fila): cada fila es "el
-- usuario follower_id sigue a following_id".
--
-- Migración aditiva (archivo nuevo, no toca migraciones previas): tabla nueva,
-- ninguna columna ni policy existente cambia.

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  -- nadie se sigue a sí mismo (barrera dura; la action también lo rechaza antes)
  constraint follows_no_self check (follower_id <> following_id)
);

comment on table public.follows is
  'Relación de follow entre profiles: follower_id sigue a following_id. PK compuesta = un follow único por par; CHECK impide auto-follow.';

-- Conteos por autor seguido (getFollowerCount) y "¿a quién sigo?"
-- (getFollowingAuthorIds, feed Following de la f49): ambas direcciones indexadas.
create index follows_following_id_idx on public.follows (following_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- Grants (capa gruesa; el grano fino lo pone RLS)
-- ─────────────────────────────────────────────────────────────────────────────

grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.follows enable row level security;

-- follows: conteos públicos (followers de un autor son públicos, como los claps);
-- cada usuario solo crea/borra follows en los que él es el follower.
create policy "follows_select_all" on public.follows
  for select to anon, authenticated using (true);

create policy "follows_insert_own" on public.follows
  for insert to authenticated with check ((select auth.uid()) = follower_id);

create policy "follows_delete_own" on public.follows
  for delete to authenticated using ((select auth.uid()) = follower_id);
