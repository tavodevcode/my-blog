-- Feature 46 (dashboard_archive): archivar/desarchivar stories.
--
-- "Archivar" saca un post de la circulación pública SIN borrarlo y SIN perder si
-- era draft o published: es reversible. Por eso la columna es ortogonal a status
-- (mismo patrón que visibility de la f40): archived_at NULL = activo, no-NULL =
-- archivado. Un post archivado se comporta como un programado (f41): fuera de
-- listados y NO legible por slug para anon/otros; el dueño SÍ lo ve (dashboard).
--
-- Migración aditiva (archivo nuevo, no toca migraciones previas): columna nullable
-- sin default-truthy, así todos los posts existentes (seed, E2E, publicados)
-- quedan activos sin backfill.

alter table public.posts
  add column archived_at timestamptz;

comment on column public.posts.archived_at is
  'NULL = activo; timestamp = archivado (reversible). Un archivado sale de listados y no es legible por slug para anon — el dueño sí lo ve.';

-- Barrera dura en RLS: reescribe la policy de select (f4 → f41 → aquí) sumando
-- "and archived_at is null" a la rama pública. Antes (f41) bastaba
-- status='published' and published_at <= now(); ahora se exige además que NO
-- esté archivado. El dueño (auth.uid() = author_id) sigue viendo TODO lo suyo:
-- drafts, programados y archivados. Así un archivado tampoco se lee por slug
-- directo para terceros (mismo trato que un programado).
--
-- El ocultamiento en listados vive además en las queries (defensa en
-- profundidad y correcto para el dueño en listados públicos); esta policy es la
-- barrera dura.

drop policy "posts_select_published_or_own" on public.posts;

create policy "posts_select_published_or_own" on public.posts
  for select to anon, authenticated
  using (
    (select auth.uid()) = author_id
    or (status = 'published' and published_at <= now() and archived_at is null)
  );
