export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string;
          role: "admin" | "staff";
          status: "active" | "inactive";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name: string;
          role?: "admin" | "staff";
          status?: "active" | "inactive";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string;
          role?: "admin" | "staff";
          status?: "active" | "inactive";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          full_name: string;
          document: string | null;
          email: string | null;
          phone: string | null;
          birth_date: string | null;
          zip_code: string | null;
          street: string | null;
          address_number: string | null;
          complement: string | null;
          neighborhood: string | null;
          city: string | null;
          state: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          document?: string | null;
          email?: string | null;
          phone?: string | null;
          birth_date?: string | null;
          zip_code?: string | null;
          street?: string | null;
          address_number?: string | null;
          complement?: string | null;
          neighborhood?: string | null;
          city?: string | null;
          state?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          document?: string | null;
          email?: string | null;
          phone?: string | null;
          birth_date?: string | null;
          zip_code?: string | null;
          street?: string | null;
          address_number?: string | null;
          complement?: string | null;
          neighborhood?: string | null;
          city?: string | null;
          state?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      exam_results: {
        Row: {
          id: string;
          client_id: string;
          protocol: string;
          access_password: string | null;
          access_password_hash: string;
          exam_name: string;
          status: "pending" | "released" | "archived";
          collected_at: string | null;
          released_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          protocol: string;
          access_password?: string | null;
          access_password_hash: string;
          exam_name: string;
          status?: "pending" | "released" | "archived";
          collected_at?: string | null;
          released_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          protocol?: string;
          access_password?: string | null;
          access_password_hash?: string;
          exam_name?: string;
          status?: "pending" | "released" | "archived";
          collected_at?: string | null;
          released_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exam_results_client_id_fkey";
            columns: ["client_id"];
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      result_files: {
        Row: {
          id: string;
          exam_result_id: string;
          file_path: string;
          file_name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          exam_result_id: string;
          file_path: string;
          file_name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          exam_result_id?: string;
          file_path?: string;
          file_name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "result_files_exam_result_id_fkey";
            columns: ["exam_result_id"];
            referencedRelation: "exam_results";
            referencedColumns: ["id"];
          },
        ];
      };
      financial_categories: {
        Row: {
          id: string;
          nome: string;
          tipo: "receita" | "despesa";
          cor: string;
          padrao: boolean;
          ativo: boolean;
          criado_em: string;
          atualizado_em: string;
        };
        Insert: {
          id?: string;
          nome: string;
          tipo: "receita" | "despesa";
          cor?: string;
          padrao?: boolean;
          ativo?: boolean;
          criado_em?: string;
          atualizado_em?: string;
        };
        Update: {
          id?: string;
          nome?: string;
          tipo?: "receita" | "despesa";
          cor?: string;
          padrao?: boolean;
          ativo?: boolean;
          criado_em?: string;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      financial_entries: {
        Row: {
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
          criado_em: string;
          atualizado_em: string;
        };
        Insert: {
          id?: string;
          tipo: "receita" | "despesa";
          categoria_id?: string | null;
          recorrencia_id?: string | null;
          descricao: string;
          valor: number;
          data_competencia: string;
          data_vencimento?: string | null;
          data_pagamento?: string | null;
          valor_baixado?: number | null;
          status?: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
          forma_pagamento?:
            | "dinheiro"
            | "pix"
            | "cartao_credito"
            | "cartao_debito"
            | "boleto"
            | "transferencia"
            | "outro"
            | null;
          observacoes?: string | null;
          observacoes_baixa?: string | null;
          competencia_recorrencia?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Update: {
          id?: string;
          tipo?: "receita" | "despesa";
          categoria_id?: string | null;
          recorrencia_id?: string | null;
          descricao?: string;
          valor?: number;
          data_competencia?: string;
          data_vencimento?: string | null;
          data_pagamento?: string | null;
          valor_baixado?: number | null;
          status?: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
          forma_pagamento?:
            | "dinheiro"
            | "pix"
            | "cartao_credito"
            | "cartao_debito"
            | "boleto"
            | "transferencia"
            | "outro"
            | null;
          observacoes?: string | null;
          observacoes_baixa?: string | null;
          competencia_recorrencia?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financial_entries_categoria_id_fkey";
            columns: ["categoria_id"];
            referencedRelation: "financial_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_entries_recorrencia_id_fkey";
            columns: ["recorrencia_id"];
            referencedRelation: "financial_recurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      financial_recurrences: {
        Row: {
          id: string;
          tipo: "receita" | "despesa";
          categoria_id: string | null;
          descricao: string;
          valor: number;
          dia_vencimento: number;
          data_inicio: string;
          data_fim: string | null;
          quantidade_meses: number | null;
          recorrente_ate_cancelar: boolean;
          status: "ativa" | "cancelada" | "finalizada";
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
          criado_em: string;
          atualizado_em: string;
        };
        Insert: {
          id?: string;
          tipo: "receita" | "despesa";
          categoria_id?: string | null;
          descricao: string;
          valor: number;
          dia_vencimento: number;
          data_inicio: string;
          data_fim?: string | null;
          quantidade_meses?: number | null;
          recorrente_ate_cancelar?: boolean;
          status?: "ativa" | "cancelada" | "finalizada";
          forma_pagamento?:
            | "dinheiro"
            | "pix"
            | "cartao_credito"
            | "cartao_debito"
            | "boleto"
            | "transferencia"
            | "outro"
            | null;
          observacoes?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Update: {
          id?: string;
          tipo?: "receita" | "despesa";
          categoria_id?: string | null;
          descricao?: string;
          valor?: number;
          dia_vencimento?: number;
          data_inicio?: string;
          data_fim?: string | null;
          quantidade_meses?: number | null;
          recorrente_ate_cancelar?: boolean;
          status?: "ativa" | "cancelada" | "finalizada";
          forma_pagamento?:
            | "dinheiro"
            | "pix"
            | "cartao_credito"
            | "cartao_debito"
            | "boleto"
            | "transferencia"
            | "outro"
            | null;
          observacoes?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financial_recurrences_categoria_id_fkey";
            columns: ["categoria_id"];
            referencedRelation: "financial_categories";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
