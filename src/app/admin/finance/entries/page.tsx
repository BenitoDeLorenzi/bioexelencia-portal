import { CalendarDays, ReceiptText } from "lucide-react";

import { EmptyState } from "@/components/admin/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";

import { EntryActions } from "../entry-actions";
import { FinanceFilterSelect } from "../finance-filter-select";
import { FinanceSearchInput } from "../finance-search-input";
import type { FinancialCategoryOption } from "../entry-form-dialog";
import { MonthFilter } from "../month-filter";

type FinancialEntry = {
  id: string;
  tipo: "receita" | "despesa";
  categoria_id: string | null;
  recorrencia_id: string | null;
  descricao: string;
  valor: number;
  data_competencia: string;
  data_vencimento: string | null;
  competencia_recorrencia: string | null;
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
  financial_categories: {
    nome: string;
    cor: string;
  } | null;
};

export default async function FinanceEntriesPage({
  searchParams,
}: {
  searchParams?: Promise<{
    month?: string;
    tipo?: string;
    status?: string;
    sort?: string;
    q?: string;
  }>;
}) {
  const params = await searchParams;
  const selectedMonth = getValidMonth(params?.month);
  const selectedType = getValidType(params?.tipo);
  const selectedStatus = getValidStatus(params?.status);
  const selectedSort = getValidSort(params?.sort);
  const selectedQuery = getValidQuery(params?.q);
  const { startDate, endDate } = getMonthRange(selectedMonth);
  const supabase = await createClient();
  let entriesQuery = supabase
    .from("financial_entries")
    .select(
      `
        id,
        tipo,
        categoria_id,
        recorrencia_id,
        descricao,
        valor,
        data_competencia,
        data_vencimento,
        competencia_recorrencia,
        data_pagamento,
        valor_baixado,
        status,
        forma_pagamento,
        observacoes,
        observacoes_baixa,
        financial_categories (
          nome,
          cor
        )
      `,
    )
    .gte("data_competencia", startDate)
    .lte("data_competencia", endDate);

  if (selectedType !== "all") {
    entriesQuery = entriesQuery.eq("tipo", selectedType);
  }

  if (selectedStatus !== "all") {
    entriesQuery = entriesQuery.eq("status", selectedStatus);
  }

  if (selectedQuery) {
    entriesQuery = entriesQuery.or(
      `descricao.ilike.%${escapeIlikeValue(selectedQuery)}%,observacoes.ilike.%${escapeIlikeValue(selectedQuery)}%`,
    );
  }

  if (selectedSort === "oldest") {
    entriesQuery = entriesQuery.order("data_competencia", { ascending: true });
  } else if (selectedSort === "amount") {
    entriesQuery = entriesQuery.order("valor", { ascending: false });
  } else {
    entriesQuery = entriesQuery.order("data_competencia", { ascending: false });
  }

  const { data } = await entriesQuery.limit(100);
  const { data: categoriesData } = await supabase
    .from("financial_categories")
    .select("id, nome, tipo, cor")
    .eq("ativo", true)
    .order("tipo", { ascending: false })
    .order("nome", { ascending: true });

  const entries = (data ?? []) as FinancialEntry[];
  const categories = (categoriesData ?? []) as FinancialCategoryOption[];

  return (
    <Card className="gap-0 py-0 shadow-sm">
      <CardContent className="p-0">
        <div className="grid grid-cols-2 gap-2 border-b p-2 md:grid-cols-[auto_minmax(220px,1fr)_190px_160px_170px_170px] md:items-center xl:gap-3 xl:p-4">
          <Badge variant="outline" className="col-span-2 h-9 justify-center px-2 text-xs md:col-span-1 xl:px-3">
            {entries.length} registros
          </Badge>
          <FinanceSearchInput key={selectedQuery} value={selectedQuery} />
          <MonthFilter month={selectedMonth} />
          <FinanceFilterSelect
            param="tipo"
            value={selectedType}
            options={[
              { value: "all", label: "Todos os tipos" },
              { value: "receita", label: "Receitas" },
              { value: "despesa", label: "Despesas" },
            ]}
          />
          <FinanceFilterSelect
            param="status"
            value={selectedStatus}
            options={[
              { value: "all", label: "Todos os status" },
              { value: "pendente", label: "Pendente" },
              { value: "pago", label: "Pago" },
              { value: "recebido", label: "Recebido" },
              { value: "vencido", label: "Vencido" },
              { value: "cancelado", label: "Cancelado" },
            ]}
          />
          <FinanceFilterSelect
            param="sort"
            value={selectedSort}
            options={[
              { value: "newest", label: "Mais recentes" },
              { value: "oldest", label: "Mais antigos" },
              { value: "amount", label: "Maior valor" },
            ]}
          />
        </div>

        {entries.length ? (
          <>
            <div className="grid gap-2 p-2 md:hidden">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border bg-background p-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-card-foreground">
                        {entry.descricao}
                      </h3>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {entry.financial_categories?.nome ?? "Sem categoria"}
                      </p>
                    </div>
                    <strong
                      className={
                        entry.tipo === "receita"
                          ? "shrink-0 text-emerald-700"
                          : "shrink-0 text-red-700"
                      }
                    >
                      {formatCurrency(entry.valor)}
                    </strong>
                    <EntryActions entry={entry} categories={categories} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <EntryTypeBadge type={entry.tipo} />
                    <EntryStatusBadge status={entry.status} />
                    {entry.recorrencia_id ? <RecurringBadge /> : null}
                  </div>
                  <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="size-4" />
                      Competencia: {formatCompetence(entry.data_competencia)}
                    </span>
                    <span>
                      Vencimento:{" "}
                      {entry.data_vencimento ? formatDate(entry.data_vencimento) : "-"}
                    </span>
                  </div>
                  {entry.valor_baixado && entry.data_pagamento ? (
                    <div className="mt-2 text-sm text-muted-foreground">
                      Baixado:{" "}
                      <span className="font-medium text-card-foreground">
                        {formatCurrency(entry.valor_baixado)}
                      </span>{" "}
                      em {formatDate(entry.data_pagamento)}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Descricao</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Competencia</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Pagamento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="text-right">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span>{entry.descricao}</span>
                          {entry.recorrencia_id ? <RecurringBadge /> : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        {entry.financial_categories ? (
                          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: entry.financial_categories.cor }}
                            />
                            {entry.financial_categories.nome}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Sem categoria
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <EntryTypeBadge type={entry.tipo} />
                      </TableCell>
                      <TableCell>
                        <EntryStatusBadge status={entry.status} />
                      </TableCell>
                      <TableCell>{formatCompetence(entry.data_competencia)}</TableCell>
                      <TableCell>
                        {entry.data_vencimento ? formatDate(entry.data_vencimento) : "-"}
                      </TableCell>
                      <TableCell>
                        {entry.valor_baixado && entry.data_pagamento ? (
                          <div className="inline-flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">
                              {formatDate(entry.data_pagamento)}
                            </span>
                            <span className="font-medium text-card-foreground">
                              {formatCurrency(entry.valor_baixado)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(entry.valor)}
                      </TableCell>
                      <TableCell className="text-right">
                        <EntryActions entry={entry} categories={categories} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        ) : (
          <div className="p-3 sm:p-5">
            <EmptyState
              icon={ReceiptText}
              title="Nenhum lancamento cadastrado"
              description="Entradas e saidas financeiras aparecerao aqui."
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EntryTypeBadge({ type }: { type: FinancialEntry["tipo"] }) {
  return (
    <Badge
      variant="outline"
      className={
        type === "receita"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-red-200 bg-red-50 text-red-700"
      }
    >
      {type === "receita" ? "Receita" : "Despesa"}
    </Badge>
  );
}

function EntryStatusBadge({ status }: { status: FinancialEntry["status"] }) {
  const labels = {
    pendente: "Pendente",
    pago: "Pago",
    recebido: "Recebido",
    vencido: "Vencido",
    cancelado: "Cancelado",
  };
  const classes = {
    pendente: "border-amber-200 bg-amber-50 text-amber-700",
    pago: "border-emerald-200 bg-emerald-50 text-emerald-700",
    recebido: "border-emerald-200 bg-emerald-50 text-emerald-700",
    vencido: "border-red-200 bg-red-50 text-red-700",
    cancelado: "border-neutral-200 bg-neutral-100 text-neutral-600",
  };

  return (
    <Badge variant="outline" className={classes[status]}>
      {labels[status]}
    </Badge>
  );
}

function RecurringBadge() {
  return (
    <Badge variant="outline" className="border-sky-200 bg-sky-50 text-sky-700">
      Recorrente
    </Badge>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(new Date(`${value}T00:00:00`));
}

function formatCompetence(value: string) {
  const date = new Date(`${value}T00:00:00`);
  const months = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];

  return `${months[date.getMonth()]}/${date.getFullYear()}`;
}

function getValidMonth(value?: string) {
  if (value && /^\d{4}-\d{2}$/.test(value)) {
    return value;
  }

  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getValidType(value?: string) {
  if (value === "receita" || value === "despesa") {
    return value;
  }

  return "all";
}

function getValidStatus(value?: string) {
  if (
    value === "pendente" ||
    value === "pago" ||
    value === "recebido" ||
    value === "vencido" ||
    value === "cancelado"
  ) {
    return value;
  }

  return "all";
}

function getValidSort(value?: string) {
  if (value === "oldest" || value === "amount") {
    return value;
  }

  return "newest";
}

function getValidQuery(value?: string) {
  return String(value ?? "").trim().slice(0, 80);
}

function escapeIlikeValue(value: string) {
  return value.replace(/[%_,]/g, "");
}

function getMonthRange(month: string) {
  const [year, monthIndex] = month.split("-").map(Number);
  const start = new Date(year, monthIndex - 1, 1);
  const end = new Date(year, monthIndex, 0);

  return {
    startDate: toDateInputValue(start),
    endDate: toDateInputValue(end),
  };
}

function toDateInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
