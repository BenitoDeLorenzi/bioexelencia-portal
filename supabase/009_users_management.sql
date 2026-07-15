alter table public.profiles
add column if not exists email text,
add column if not exists status text not null default 'active' check (status in ('active', 'inactive')),
add column if not exists updated_at timestamptz not null default now();

create unique index if not exists profiles_email_unique_idx
on public.profiles (lower(email))
where email is not null;

update public.profiles
set status = coalesce(status, 'active'),
    updated_at = coalesce(updated_at, created_at, now());

drop policy if exists "Authenticated staff can manage profiles"
on public.profiles;

create policy "Authenticated staff can manage profiles"
on public.profiles for all
to authenticated
using (true)
with check (true);
