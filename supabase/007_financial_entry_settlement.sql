alter table public.financial_entries
add column if not exists valor_baixado numeric(12, 2),
add column if not exists observacoes_baixa text;
