alter table public.clients
add column if not exists birth_date date,
add column if not exists zip_code text,
add column if not exists street text,
add column if not exists address_number text,
add column if not exists complement text,
add column if not exists neighborhood text,
add column if not exists city text,
add column if not exists state text;

create unique index if not exists clients_document_unique
on public.clients (document)
where document is not null;
