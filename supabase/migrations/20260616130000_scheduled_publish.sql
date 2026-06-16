-- Feature 41 (scheduled_publish): programar la fecha de publicación.
--
-- Un post published con published_at FUTURA es un post "programado": no debe
-- ser visible para anon/otros hasta su fecha, pero el dueño sí lo ve (en su
-- dashboard y por slug). El status sigue siendo 'published' (mantiene el
-- constraint posts_published_requires_date); lo que decide la visibilidad
-- temporal es published_at <= now().
--
-- Migración aditiva (archivo nuevo, no toca migraciones previas): reemplaza la
-- policy de select de posts. Antes (f4) bastaba status='published' para que
-- cualquiera leyese el post; ahora se exige además published_at <= now(). El
-- dueño (auth.uid() = author_id) sigue viendo TODO lo suyo: drafts y programados.
--
-- El ocultamiento en listados vive además en las queries (defensa en
-- profundidad y correcto para el dueño en listados públicos); esta policy es la
-- barrera dura: anon no puede leer un programado ni por slug directo.

drop policy "posts_select_published_or_own" on public.posts;

create policy "posts_select_published_or_own" on public.posts
  for select to anon, authenticated
  using (
    (select auth.uid()) = author_id
    or (status = 'published' and published_at <= now())
  );
