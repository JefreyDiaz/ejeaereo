-- Eje Aéreo · tours 360 de lotes
-- Crea tablas, seguridad (RLS) y el almacenamiento de fotos 360.
-- Se puede correr con `supabase db push` o pegándolo en Supabase → SQL Editor.

create extension if not exists pgcrypto;

-- ---------- Administradores ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Proyectos ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  description text not null default '',
  whatsapp text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Fotos 360 (escenas) ----------
create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null default 'Foto 360',
  image_path text not null,
  haov real not null default 360,
  vaov real not null default 180,
  view_pitch real not null default -35,
  view_yaw real not null default 0,
  view_hfov real not null default 100,
  links jsonb not null default '[]'::jsonb,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists scenes_project_idx on public.scenes (project_id);

-- ---------- Lotes ----------
create table if not exists public.lots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  scene_id uuid not null references public.scenes (id) on delete cascade,
  num text not null default '',
  status text not null default 'disponible' check (status in ('disponible', 'reservado', 'vendido')),
  area numeric,
  price numeric,
  note text not null default '',
  poly jsonb not null default '[]'::jsonb,
  label jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lots_project_idx on public.lots (project_id);
create index if not exists lots_scene_idx on public.lots (scene_id);

-- updated_at automático
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects
  for each row execute function public.touch_updated_at();
drop trigger if exists lots_touch on public.lots;
create trigger lots_touch before update on public.lots
  for each row execute function public.touch_updated_at();

-- ---------- Seguridad (RLS) ----------
alter table public.admins enable row level security;
alter table public.projects enable row level security;
alter table public.scenes enable row level security;
alter table public.lots enable row level security;

drop policy if exists "admins ven su fila" on public.admins;
create policy "admins ven su fila" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- Proyectos: el público ve solo los publicados; el admin hace todo.
drop policy if exists "proyectos publicos" on public.projects;
create policy "proyectos publicos" on public.projects
  for select using (published or public.is_admin());
drop policy if exists "proyectos admin" on public.projects;
create policy "proyectos admin" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Escenas
drop policy if exists "escenas publicas" on public.scenes;
create policy "escenas publicas" on public.scenes
  for select using (
    public.is_admin()
    or exists (select 1 from public.projects p where p.id = project_id and p.published)
  );
drop policy if exists "escenas admin" on public.scenes;
create policy "escenas admin" on public.scenes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Lotes
drop policy if exists "lotes publicos" on public.lots;
create policy "lotes publicos" on public.lots
  for select using (
    public.is_admin()
    or exists (select 1 from public.projects p where p.id = project_id and p.published)
  );
drop policy if exists "lotes admin" on public.lots;
create policy "lotes admin" on public.lots
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Almacenamiento de fotos 360 ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('panoramas', 'panoramas', true, 52428800, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "panoramas admin insert" on storage.objects;
create policy "panoramas admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'panoramas' and public.is_admin());
drop policy if exists "panoramas admin update" on storage.objects;
create policy "panoramas admin update" on storage.objects
  for update to authenticated using (bucket_id = 'panoramas' and public.is_admin());
drop policy if exists "panoramas admin delete" on storage.objects;
create policy "panoramas admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'panoramas' and public.is_admin());
drop policy if exists "panoramas admin select" on storage.objects;
create policy "panoramas admin select" on storage.objects
  for select to authenticated using (bucket_id = 'panoramas' and public.is_admin());

-- ---------- Después de correr esto ----------
-- 1) Crea tu usuario en Authentication → Users → Add user (correo + contraseña).
-- 2) Hazlo administrador (cambia el correo):
--    insert into public.admins (user_id)
--    select id from auth.users where email = 'tu-correo@ejemplo.com';
