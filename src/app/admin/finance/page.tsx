import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  PieChart,
  WalletCards,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { SummaryDateFilter } from "./summary-date-filter";
import {
  SummaryAreaChart,
  SummaryPieChart,
  type SummaryAreaPoint,
  type SummaryCategoryPoint,
} from "./summary-charts";

type SummaryEntry = {
  id: string;
  tipo: "receita" | "despesa";
  descricao: string;
  valor: number;
  data_competencia: string;
  data_vencimento: string | null;
  data_pagamento: string | null;
  valor_baixado: number | null;
  status: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
  financial_categories: {
    nome: string;
    cor: string;
  } | null;
};

export default async function FinanceSummaryPage({
  searchParams,
}: {
  searchParams?: Promise<{
    start?: string;
    end?: string;
  }>;
}) {
  const params = await searchParams;
  const { startDate, endDate, label } = getDateRange(params?.start, params?.end);
  const supabase = await createClient();
  const { data } = await supabase
    .from("financial_entries")
    .select(
      `
        id,
        tipo,
        descricao,
        valor,
        data_competencia,
        data_vencimento,
        data_pagamento,
        valor_baixado,
        status,
        financial_categories (
          nome,
          cor
        )
      `,
    )
    .gte("data_competencia", startDate)
    .lte("data_competencia", endDate)
    .order("data_vencimento", { ascending: true });
  const entries = (data ?? []) as SummaryEntry[];
  const activeEntries = entries.filter((entry) => entry.status !== "cancelado");
  const income = sumEntries(
    activeEntries.filter((entry) => entry.tipo === "receita"),
    "valor",
  );
  const expense = sumEntries(
    activeEntries.filter((entry) => entry.tipo === "despesa"),
    "valor",
  );
  const paid = sumEntries(
    activeEntries.filter((entry) => entry.status === "pago" || entry.status === "recebido"),
    "valor_baixado",
  );
  const pending = sumEntries(
    activeEntries.filter((entry) => entry.status === "pendente" || entry.status === "vencido"),
    "valor",
  );
  const overdueEntries = activeEntries.filter((entry) => entry.status === "vencido");
  const nextDueEntries = activeEntries
    .filter((entry) => entry.status === "pendente" || entry.status === "vencido")
    .slice(0, 6);
  const topEntries = [...activeEntries]
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5);
  const areaData = buildAreaChartData(activeEntries, startDate, endDate);
  const categoryData = buildCategoryChartData(activeEntries);

  return (
    <div className="grid w-full min-w-0 max-w-full gap-2 lg:gap-3">
      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="grid gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between lg:flex">
          <div className="min-w-0">
            <Badge variant="outline" className="h-6 px-2 text-xs">
              Resumo
            </Badge>
            <h2 className="mt-0.5 truncate text-sm font-semibold text-card-foreground">
              {label}
            </h2>
          </div>
          <SummaryDateFilter startDate={startDate} endDate={endDate} />
        </CardContent>
      </Card>

      <div className="grid w-full min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Receitas previstas"
          value={formatCurrency(income)}
          icon={ArrowUpRight}
          className="text-emerald-700"
        />
        <SummaryCard
          label="Despesas previstas"
          value={formatCurrency(expense)}
          icon={ArrowDownLeft}
          className="text-red-700"
        />
        <SummaryCard
          label="Saldo previsto"
          value={formatCurrency(income - expense)}
          icon={WalletCards}
          className={income - expense >= 0 ? "text-primary" : "text-red-700"}
        />
        <SummaryCard
          label="Vencidos"
          value={`${overdueEntries.length} lancamentos`}
          icon={AlertTriangle}
          className="text-amber-700"
        />
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="min-w-0 overflow-hidden shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Acompanhamento</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 px-4">
            <MetricRow
              icon={CheckCircle2}
              label="Pago/recebido"
              value={formatCurrency(paid)}
              tone="text-emerald-700"
            />
            <MetricRow
              icon={CalendarClock}
              label="Pendente"
              value={formatCurrency(pending)}
              tone="text-amber-700"
            />
            <MetricRow
              icon={WalletCards}
              label="Saldo realizado"
              value={formatCurrency(
                sumEntries(
                  activeEntries.filter((entry) => entry.tipo === "receita"),
                  "valor_baixado",
                ) -
                  sumEntries(
                    activeEntries.filter((entry) => entry.tipo === "despesa"),
                    "valor_baixado",
                  ),
              )}
              tone="text-primary"
            />
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Receitas e despesas</CardTitle>
          </CardHeader>
          <CardContent className="min-w-0 overflow-hidden px-4">
            {hasChartData(areaData) ? (
              <SummaryAreaChart data={areaData} />
            ) : (
              <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nenhum lancamento no periodo.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="size-4" />
              Categorias
            </CardTitle>
          </CardHeader>
          <CardContent className="min-w-0 overflow-hidden px-4">
            {categoryData.length ? (
              <SummaryPieChart data={categoryData} />
            ) : (
              <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nenhuma categoria movimentada.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="min-w-0 shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Proximos vencimentos</CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            {nextDueEntries.length ? (
              <div className="grid gap-2 md:grid-cols-2">
                {nextDueEntries.map((entry) => (
                  <MovementItem
                    key={entry.id}
                    entry={entry}
                    meta={
                      entry.data_vencimento
                        ? formatDate(entry.data_vencimento)
                        : "Sem vencimento"
                    }
                    badge={entry.status === "vencido" ? "Vencido" : "Pendente"}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nenhum vencimento pendente no periodo.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Maiores movimentacoes</CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            {topEntries.length ? (
              <div className="grid gap-2">
                {topEntries.map((entry) => (
                  <MovementItem
                    key={entry.id}
                    entry={entry}
                    meta={entry.financial_categories?.nome ?? "Sem categoria"}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nenhuma movimentacao no periodo.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MovementItem({
  entry,
  meta,
  badge,
}: {
  entry: SummaryEntry;
  meta: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-2.5 sm:p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-card-foreground">
          {entry.descricao}
        </p>
        <p className="truncate text-xs text-muted-foreground">{meta}</p>
      </div>
      <div className="shrink-0 text-right">
        <p
          className={
            entry.tipo === "receita"
              ? "text-sm font-semibold text-emerald-700"
              : "text-sm font-semibold text-red-700"
          }
        >
          {formatCurrency(entry.valor)}
        </p>
        {badge ? (
          <Badge variant="outline" className="mt-1">
            {badge}
          </Badge>
        ) : null}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  className,
}: {
  label: string;
  value: string;
  icon: typeof WalletCards;
  className: string;
}) {
  return (
    <Card className="gap-0 py-0 shadow-sm">
      <CardContent className="flex min-w-0 items-center justify-between gap-3 px-3 py-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <strong className="block truncate text-base text-card-foreground">
            {value}
          </strong>
        </div>
        <div className="flex size-8 items-center justify-center rounded-md bg-muted">
          <Icon className={className} size={16} />
        </div>
      </CardContent>
    </Card>
  );
}

function MetricRow({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof WalletCards;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-2.5 sm:p-3">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-md bg-muted">
          <Icon className={tone} />
        </span>
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <strong className="text-sm text-card-foreground">{value}</strong>
    </div>
  );
}

function sumEntries(entries: SummaryEntry[], field: "valor" | "valor_baixado") {
  return entries.reduce((total, entry) => total + (entry[field] ?? 0), 0);
}

function buildAreaChartData(
  entries: SummaryEntry[],
  startDate: string,
  endDate: string,
): SummaryAreaPoint[] {
  const points = new Map<string, SummaryAreaPoint>();
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  for (
    const date = new Date(start);
    date <= end;
    date.setDate(date.getDate() + 1)
  ) {
    const key = toDateInputValue(date);
    points.set(key, {
      date: formatShortDate(key),
      receita: 0,
      despesa: 0,
    });
  }

  entries.forEach((entry) => {
    const point = points.get(entry.data_competencia);

    if (!point) {
      return;
    }

    if (entry.tipo === "receita") {
      point.receita += entry.valor;
      return;
    }

    point.despesa += entry.valor;
  });

  return Array.from(points.values());
}

function buildCategoryChartData(entries: SummaryEntry[]): SummaryCategoryPoint[] {
  const categoryTotals = new Map<
    string,
    {
      total: number;
      fill: string;
    }
  >();
  const fallbackColors = [
    "#3f5838",
    "#d8b96f",
    "#2563eb",
    "#dc2626",
    "#7c3aed",
    "#0891b2",
  ];

  entries.forEach((entry, index) => {
    const category = entry.financial_categories?.nome ?? "Sem categoria";
    const current = categoryTotals.get(category);

    categoryTotals.set(category, {
      total: (current?.total ?? 0) + entry.valor,
      fill:
        current?.fill ??
        entry.financial_categories?.cor ??
        fallbackColors[index % fallbackColors.length],
    });
  });

  return Array.from(categoryTotals.entries())
    .map(([category, item]) => ({
      category,
      total: item.total,
      fill: item.fill,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);
}

function hasChartData(data: SummaryAreaPoint[]) {
  return data.some((item) => item.receita > 0 || item.despesa > 0);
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

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${value}T00:00:00`));
}

function getDateRange(startValue?: string, endValue?: string) {
  const fallback = getCurrentMonthRange();
  const startDate = isValidDateInput(startValue) ? startValue : fallback.startDate;
  const endDate = isValidDateInput(endValue) ? endValue : fallback.endDate;
  const normalizedStartDate = startDate <= endDate ? startDate : endDate;
  const normalizedEndDate = startDate <= endDate ? endDate : startDate;

  return {
    startDate: normalizedStartDate,
    endDate: normalizedEndDate,
    label: `${formatDate(normalizedStartDate)} ate ${formatDate(normalizedEndDate)}`,
  };
}

function getCurrentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    startDate: toDateInputValue(start),
    endDate: toDateInputValue(end),
  };
}

function toDateInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function isValidDateInput(value?: string): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
