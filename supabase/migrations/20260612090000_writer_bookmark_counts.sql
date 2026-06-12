-- Feature 18 (writer_dashboard): bookmarks RECIBIDOS por el autor.
--
-- La RLS de bookmarks es deliberadamente "solo lo propio"
-- (bookmarks_select_own): qué guarda cada lector es privado. Eso impide al
-- autor contar los bookmarks sobre sus posts con un select normal, y el
-- dashboard necesita ese dato real (stat card + meta por fila).
--
-- Solución mínima sin debilitar la privacidad: función security definer que
-- devuelve SOLO counts agregados por post (nunca user_id ni filas) y SOLO
-- para los posts del usuario de la sesión (auth.uid()). Sin parámetros:
-- nadie puede consultar los counts de otro autor.

create or replace function public.get_my_bookmark_counts ()
returns table (post_id uuid, bookmark_count bigint)
language sql
security definer
set search_path = ''
stable
as $$
  select b.post_id, count(*)::bigint as bookmark_count
  from public.bookmarks b
  join public.posts p on p.id = b.post_id
  where p.author_id = (select auth.uid())
  group by b.post_id
$$;

-- Ejecutable solo con sesión (anon recibe permission denied; un anon con
-- auth.uid() null tampoco vería filas, pero el revoke lo hace explícito).
revoke execute on function public.get_my_bookmark_counts() from public, anon;
grant execute on function public.get_my_bookmark_counts() to authenticated;
