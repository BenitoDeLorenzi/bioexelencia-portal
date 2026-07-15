export type FinancialEntryRecord = {
  id: string;
  tipo: "receita" | "despesa";
  categoria_id: string | null;
  recorrencia_id: string | null;
  descricao: string;
  valor: number;
  data_competencia: string;
  data_vencimento: string | null;
  data_pagamento: string | null;
  valor_baixado: number | null;
  status: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
  forma_pagamento:
    | "dinheiro"
    | "pix"
    | "cartao_credito"
    | "cartao_debito"
    | "boleto"
    | "transferencia"
    | "outro"
    | null;
  observacoes: string | null;
  observacoes_baixa: string | null;
  competencia_recorrencia: string | null;
  financial_categories: {
    nome: string;
    cor: string;
  } | null;
};
