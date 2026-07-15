create table if not exists public.financial_categories (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text not null check (tipo in ('receita', 'despesa')),
  cor text not null default '#3f5838',
  padrao boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (nome, tipo)
);

alter table public.financial_categories enable row level security;

drop policy if exists "Authenticated staff can manage financial categories"
on public.financial_categories;

create policy "Authenticated staff can manage financial categories"
on public.financial_categories for all
to authenticated
using (true)
with check (true);

insert into public.financial_categories (nome, tipo, cor, padrao)
values
  ('Exames particulares', 'receita', '#3f5838', true),
  ('Convenios', 'receita', '#4f6f46', true),
  ('Consultas', 'receita', '#627b57', true),
  ('Taxas administrativas', 'receita', '#8a7a3f', true),
  ('Outros recebimentos', 'receita', '#6f766b', true),
  ('Fornecedores', 'despesa', '#ba3d3d', true),
  ('Insumos laboratoriais', 'despesa', '#9f4b2f', true),
  ('Folha de pagamento', 'despesa', '#8f3d55', true),
  ('Impostos', 'despesa', '#7a3d7a', true),
  ('Aluguel', 'despesa', '#8a6f3f', true),
  ('Energia, agua e internet', 'despesa', '#6f5f3f', true),
  ('Sistemas e softwares', 'despesa', '#3f5f8a', true),
  ('Marketing', 'despesa', '#5f4f8a', true),
  ('Manutencao', 'despesa', '#6f766b', true),
  ('Outras despesas', 'despesa', '#737373', true)
on conflict (nome, tipo) do update
set
  cor = excluded.cor,
  padrao = true,
  ativo = true,
  atualizado_em = now();
