create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  document text,
  email text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  protocol text not null unique,
  access_password_hash text not null,
  exam_name text not null,
  status text not null default 'pending' check (status in ('pending', 'released', 'archived')),
  collected_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.result_files (
  id uuid primary key default gen_random_uuid(),
  exam_result_id uuid not null references public.exam_results(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.exam_results enable row level security;
alter table public.result_files enable row level security;

create policy "Authenticated staff can read profiles"
on public.profiles for select
to authenticated
using (true);

create policy "Authenticated staff can manage clients"
on public.clients for all
to authenticated
using (true)
with check (true);

create policy "Authenticated staff can manage exam results"
on public.exam_results for all
to authenticated
using (true)
with check (true);

create policy "Authenticated staff can manage result files"
on public.result_files for all
to authenticated
using (true)
with check (true);

insert into storage.buckets (id, name, public)
values ('result-files', 'result-files', false)
on conflict (id) do nothing;

create policy "Authenticated staff can manage result file storage"
on storage.objects for all
to authenticated
using (bucket_id = 'result-files')
with check (bucket_id = 'result-files');
