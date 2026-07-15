create table if not exists public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('receita', 'despesa')),
  categoria_id uuid references public.financial_categories(id) on delete restrict,
  descricao text not null,
  valor numeric(12, 2) not null check (valor > 0),
  data_competencia date not null,
  data_vencimento date,
  data_pagamento date,
  status text not null default 'pendente'
    check (status in ('pendente', 'pago', 'recebido', 'vencido', 'cancelado')),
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

create index if not exists financial_entries_tipo_idx
on public.financial_entries (tipo);

create index if not exists financial_entries_status_idx
on public.financial_entries (status);

create index if not exists financial_entries_categoria_id_idx
on public.financial_entries (categoria_id);

create index if not exists financial_entries_data_competencia_idx
on public.financial_entries (data_competencia desc);

alter table public.financial_entries enable row level security;

drop policy if exists "Authenticated staff can manage financial entries"
on public.financial_entries;

create policy "Authenticated staff can manage financial entries"
on public.financial_entries for all
to authenticated
using (true)
with check (true);
