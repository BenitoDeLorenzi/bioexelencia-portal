create table if not exists public.financial_recurrences (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('receita', 'despesa')),
  categoria_id uuid references public.financial_categories(id) on delete restrict,
  descricao text not null,
  valor numeric(12, 2) not null check (valor > 0),
  dia_vencimento integer not null check (dia_vencimento between 1 and 31),
  data_inicio date not null,
  data_fim date,
  quantidade_meses integer check (quantidade_meses is null or quantidade_meses > 0),
  recorrente_ate_cancelar boolean not null default false,
  status text not null default 'ativa' check (status in ('ativa', 'cancelada', 'finalizada')),
  forma_pagamento text
    check (
      forma_pagamento is null
      or forma_pagamento in (
        'dinheiro',
        'pix',
        'cartao_credito',
        'cartao_debito',
        'boleto',
        'transferencia',
        'outro'
      )
    ),
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.financial_entries
add column if not exists recorrencia_id uuid references public.financial_recurrences(id) on delete set null,
add column if not exists competencia_recorrencia date;

create index if not exists financial_recurrences_status_idx
on public.financial_recurrences (status);

create index if not exists financial_entries_recorrencia_id_idx
on public.financial_entries (recorrencia_id);

alter table public.financial_recurrences enable row level security;

drop policy if exists "Authenticated staff can manage financial recurrences"
on public.financial_recurrences;

create policy "Authenticated staff can manage financial recurrences"
on public.financial_recurrences for all
to authenticated
using (true)
with check (true);
