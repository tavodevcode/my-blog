-- Feature 40 (post_visibility_unlisted): visibilidad Unlisted.
--
-- Un post puede ser 'public' (aparece en listados) o 'unlisted' (legible solo
-- por link directo a /post/[slug]). Un unlisted SIGUE siendo status='published':
-- por eso NO se toca la policy de select (posts_select_published_or_own ya lo
-- deja legible por slug). El ocultamiento vive en las queries de listado, que
-- filtran visibility='public' — no en RLS.
--
-- Migración aditiva: enum nuevo + columna con default 'public' not null, así los
-- posts existentes (seed y los publicados por E2E) quedan públicos sin backfill.

create type public.post_visibility as enum ('public', 'unlisted');

alter table public.posts
  add column visibility public.post_visibility not null default 'public';

comment on column public.posts.visibility is
  'public: aparece en listados; unlisted: solo accesible por link directo (sigue siendo published).';
