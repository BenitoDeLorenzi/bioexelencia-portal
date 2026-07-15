drop policy if exists "Public can read released exam results" on public.exam_results;
drop policy if exists "Public can read released result files" on public.result_files;
drop policy if exists "Public can read released result storage files" on storage.objects;

create or replace function public.get_public_result(
  p_protocol text,
  p_password_hash text
)
returns table (
  result_id uuid,
  protocol text,
  exam_name text,
  released_at timestamptz,
  client_name text,
  file_id uuid,
  file_name text,
  file_path text
)
language sql
security definer
set search_path = public
as $$
  select
    exam_results.id as result_id,
    exam_results.protocol,
    exam_results.exam_name,
    exam_results.released_at,
    clients.full_name as client_name,
    result_files.id as file_id,
    result_files.file_name,
    result_files.file_path
  from public.exam_results
  join public.clients
    on clients.id = exam_results.client_id
  join public.result_files
    on result_files.exam_result_id = exam_results.id
  where exam_results.protocol = lower(trim(p_protocol))
    and exam_results.access_password_hash = p_password_hash
    and exam_results.status = 'released';
$$;

grant execute on function public.get_public_result(text, text) to anon;

create policy "Public can read released result storage files"
on storage.objects for select
to anon
using (
  bucket_id = 'result-files'
  and exists (
    select 1
    from public.result_files
    join public.exam_results
      on exam_results.id = result_files.exam_result_id
    where result_files.file_path = storage.objects.name
      and exam_results.status = 'released'
  )
);
