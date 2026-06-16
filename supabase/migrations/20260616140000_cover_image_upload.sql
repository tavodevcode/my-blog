-- Feature 42 (cover_image_upload): bucket de Supabase Storage para covers.
--
-- El editor /write podía elegir cover SOLO de las ilustraciones de
-- public/images. Esta migración añade el bucket 'covers' para que un autor suba
-- su propia imagen de portada. El cover sigue persistiéndose en posts.cover_image
-- como string (ruta /images/… de la galería O URL pública de Storage); por eso
-- esta migración NO toca public.posts.
--
-- Modelo de seguridad (mismo espíritu que la RLS de public.*):
--   * bucket public=true  → lectura pública del objeto (servir el cover a
--     cualquiera, igual que las cards/artículos lo necesitan sin sesión).
--   * escritura (insert/update/delete) solo para 'authenticated' y SOLO dentro
--     de su carpeta covers/<uid>/…  →  un usuario no puede escribir, sobrescribir
--     ni borrar en la carpeta de otro. La barrera dura es esta RLS, no el cliente.
--
-- auth.uid() envuelto en (select …) por consistencia con las policies de
-- public.* (mejor plan de query, ver migración inicial). storage.foldername(name)
-- devuelve el array de segmentos del path; [1] es el primer segmento = <uid>.
--
-- Migración aditiva (archivo nuevo). config.toml ya trae [storage] enabled con
-- file_size_limit 50MiB; el límite por-cover (5MB) se valida en el cliente.

insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

-- Lectura pública del objeto: cualquiera (anon o authenticated) puede leer un
-- cover del bucket 'covers' para renderizarlo en cards y artículos.
create policy "covers_read_public" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'covers');

-- Subir: solo un usuario autenticado, y solo a su propia carpeta covers/<uid>/.
create policy "covers_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Sobrescribir (upsert): mismo dueño y misma carpeta.
create policy "covers_update_own_folder" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Borrar: solo en la carpeta propia.
create policy "covers_delete_own_folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
