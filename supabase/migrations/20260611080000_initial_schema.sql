-- gusblog — esquema inicial
-- Tablas: profiles, topics, posts, post_topics, claps, bookmarks.
-- Trigger handle_new_user (crea profile al registrarse) + RLS completa.
--
-- Convenciones:
--   * PKs uuid (gen_random_uuid) salvo profiles, que comparte id con auth.users.
--   * RLS: lectura pública solo de posts published; escrituras solo del dueño.
--   * auth.uid() envuelto en (select ...) en las policies (mejor plan de query).

-- ─────────────────────────────────────────────────────────────────────────────
-- Tipos
-- ─────────────────────────────────────────────────────────────────────────────

create type public.post_status as enum ('draft', 'published');

-- ─────────────────────────────────────────────────────────────────────────────
-- Tablas
-- ─────────────────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 39),
  name text not null,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Perfil público 1:1 con auth.users; lo crea el trigger handle_new_user.';

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null,
  cover_image text,
  status public.post_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- un post published siempre tiene fecha de publicación
  constraint posts_published_requires_date check (status <> 'published' or published_at is not null)
);

create index posts_author_id_idx on public.posts (author_id);
create index posts_status_published_at_idx on public.posts (status, published_at desc);

create table public.post_topics (
  post_id uuid not null references public.posts (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete cascade,
  primary key (post_id, topic_id)
);

create index post_topics_topic_id_idx on public.post_topics (topic_id);

create table public.claps (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  count integer not null default 1 check (count between 1 and 50),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index claps_post_id_idx on public.claps (post_id);

create table public.bookmarks (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index bookmarks_user_id_idx on public.bookmarks (user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- Triggers
-- ─────────────────────────────────────────────────────────────────────────────

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- Crea el profile al registrarse un usuario.
-- security definer: corre como owner (postgres) porque el rol del signup
-- (supabase_auth_admin) no tiene permisos sobre public.profiles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(new.email, '@', 1)
  );
  final_username := base_username;
  -- si el username ya existe, sufija con parte del id en vez de abortar el signup
  if exists (select 1 from public.profiles where username = final_username) then
    final_username := base_username || '-' || left(replace(new.id::text, '-', ''), 6);
  end if;
  insert into public.profiles (id, username, name, avatar_url)
  values (
    new.id,
    final_username,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), base_username),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- Grants (capa gruesa; el grano fino lo pone RLS)
-- ─────────────────────────────────────────────────────────────────────────────

grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.topics, public.posts,
  public.post_topics, public.claps, public.bookmarks to anon, authenticated;

grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.post_topics to authenticated;
grant insert, update, delete on public.claps to authenticated;
grant insert, delete on public.bookmarks to authenticated;
-- topics: sin grants de escritura — solo se gestionan vía seed/service_role.

-- ─────────────────────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.topics enable row level security;
alter table public.posts enable row level security;
alter table public.post_topics enable row level security;
alter table public.claps enable row level security;
alter table public.bookmarks enable row level security;

-- profiles: lectura pública (directorio de autores); escritura solo del dueño
create policy "profiles_select_all" on public.profiles
  for select to anon, authenticated using (true);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- topics: lectura pública; sin policies de escritura (solo seed/service_role)
create policy "topics_select_all" on public.topics
  for select to anon, authenticated using (true);

-- posts: anon solo ve published; el autor ve y gestiona los suyos
create policy "posts_select_published_or_own" on public.posts
  for select to anon, authenticated
  using (status = 'published' or (select auth.uid()) = author_id);

create policy "posts_insert_own" on public.posts
  for insert to authenticated with check ((select auth.uid()) = author_id);

create policy "posts_update_own" on public.posts
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

create policy "posts_delete_own" on public.posts
  for delete to authenticated using ((select auth.uid()) = author_id);

-- post_topics: visibles si el post lo es; los gestiona el dueño del post
create policy "post_topics_select_visible" on public.post_topics
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id
        and (p.status = 'published' or p.author_id = (select auth.uid()))
    )
  );

create policy "post_topics_insert_post_owner" on public.post_topics
  for insert to authenticated
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = (select auth.uid())
    )
  );

create policy "post_topics_delete_post_owner" on public.post_topics
  for delete to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = (select auth.uid())
    )
  );

-- claps: contadores públicos; cada usuario gestiona solo los suyos
create policy "claps_select_all" on public.claps
  for select to anon, authenticated using (true);

create policy "claps_insert_own" on public.claps
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "claps_update_own" on public.claps
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "claps_delete_own" on public.claps
  for delete to authenticated using ((select auth.uid()) = user_id);

-- bookmarks: privados — solo el dueño los ve y los gestiona
create policy "bookmarks_select_own" on public.bookmarks
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "bookmarks_insert_own" on public.bookmarks
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "bookmarks_delete_own" on public.bookmarks
  for delete to authenticated using ((select auth.uid()) = user_id);
