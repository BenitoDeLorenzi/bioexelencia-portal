import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ContactRound,
  FileText,
  LayoutDashboard,
  ReceiptText,
  UsersRound,
  WalletCards,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

type RecentResult = {
  id: string;
  protocol: string;
  exam_name: string;
  status: "pending" | "released" | "archived";
  created_at: string;
  clients: {
    full_name: string;
  } | null;
};

type DueEntry = {
  id: string;
  tipo: "receita" | "despesa";
  descricao: string;
  valor: number;
  data_vencimento: string | null;
  status: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
};

export default async function AdminPage() {
  const supabase = await createClient();
  const { startDate, endDate } = getCurrentMonthRange();
  const [
    { count: clientsCount },
    { count: resultsCount },
    { count: pendingResultsCount },
    { count: releasedResultsCount },
    { count: usersCount },
    { data: financeData },
    { data: recentResultsData },
    { data: dueEntriesData },
  ] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("exam_results").select("id", { count: "exact", head: true }),
    supabase
      .from("exam_results")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("exam_results")
      .select("id", { count: "exact", head: true })
      .eq("status", "released"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("financial_entries")
      .select("tipo, valor, status")
      .gte("data_competencia", startDate)
      .lte("data_competencia", endDate)
      .neq("status", "cancelado"),
    supabase
      .from("exam_results")
      .select(
        `
          id,
          protocol,
          exam_name,
          status,
          created_at,
          clients (
            full_name
          )
        `,
      )
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("financial_entries")
      .select("id, tipo, descricao, valor, data_vencimento, status")
      .in("status", ["pendente", "vencido"])
      .order("data_vencimento", { ascending: true })
      .limit(5),
  ]);
  const financeEntries = financeData ?? [];
  const income = financeEntries
    .filter((entry) => entry.tipo === "receita")
    .reduce((total, entry) => total + entry.valor, 0);
  const expense = financeEntries
    .filter((entry) => entry.tipo === "despesa")
    .reduce((total, entry) => total + entry.valor, 0);
  const recentResults = (recentResultsData ?? []) as RecentResult[];
  const dueEntries = (dueEntriesData ?? []) as DueEntry[];

  return (
    <div className="grid gap-4 p-3 sm:p-5 lg:gap-6 lg:p-8">
      <section className="relative overflow-hidden rounded-lg border bg-card px-3 py-3 shadow-sm sm:px-5 sm:py-4">
        <div className="absolute inset-x-0 top-0 h-1 bg-primary" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted text-primary shadow-xs">
                <LayoutDashboard className="size-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Painel
                </p>
                <h1 className="mt-1 text-xl font-bold text-card-foreground">
                  Dashboard BioExcelencia
                </h1>
              </div>
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Acompanhe a operacao do laboratorio, resultados liberados, clientes
              cadastrados e movimentacoes financeiras do mes.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="outline">
              <Link href="/admin/clients">
                <ContactRound />
                Clientes
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/results">
                <FileText />
                Novo resultado
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Clientes"
          value={String(clientsCount ?? 0)}
          detail="Cadastrados no portal"
          icon={ContactRound}
        />
        <MetricCard
          title="Resultados"
          value={String(resultsCount ?? 0)}
          detail={`${pendingResultsCount ?? 0} pendentes`}
          icon={FileText}
        />
        <MetricCard
          title="Financeiro do mes"
          value={formatCurrency(income - expense)}
          detail={`${formatCurrency(income)} entradas`}
          icon={WalletCards}
        />
        <MetricCard
          title="Usuarios"
          value={String(usersCount ?? 0)}
          detail="Com acesso ao sistema"
          icon={UsersRound}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="shadow-sm">
          <CardHeader className="px-4">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-base">Ultimos resultados</CardTitle>
              <Button asChild variant="ghost" className="px-2">
                <Link href="/admin/results">
                  Ver todos
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2 px-4">
            {recentResults.length ? (
              recentResults.map((result) => (
                <div
                  key={result.id}
                  className="grid gap-3 rounded-md border p-3 sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-card-foreground">
                      {result.exam_name}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {result.clients?.full_name ?? "Cliente removido"} - {result.protocol}
                    </p>
                  </div>
                  <ResultStatusBadge status={result.status} />
                </div>
              ))
            ) : (
              <EmptyPanel text="Nenhum resultado cadastrado ainda." />
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Resumo financeiro</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 px-4">
            <FinanceLine
              label="Receitas previstas"
              value={formatCurrency(income)}
              icon={ArrowUpRight}
              tone="text-emerald-700"
            />
            <FinanceLine
              label="Despesas previstas"
              value={formatCurrency(expense)}
              icon={ArrowDownLeft}
              tone="text-red-700"
            />
            <FinanceLine
              label="Saldo previsto"
              value={formatCurrency(income - expense)}
              icon={WalletCards}
              tone={income - expense >= 0 ? "text-primary" : "text-red-700"}
            />
            <Button asChild variant="outline" className="mt-2">
              <Link href="/admin/finance">
                Abrir financeiro
                <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card className="shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Proximos vencimentos</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 px-4">
            {dueEntries.length ? (
              dueEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-md border p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-card-foreground">
                      {entry.descricao}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarClock className="size-3.5" />
                      {entry.data_vencimento ? formatDate(entry.data_vencimento) : "Sem vencimento"}
                    </p>
                  </div>
                  <p
                    className={
                      entry.tipo === "receita"
                        ? "shrink-0 text-sm font-semibold text-emerald-700"
                        : "shrink-0 text-sm font-semibold text-red-700"
                    }
                  >
                    {formatCurrency(entry.valor)}
                  </p>
                </div>
              ))
            ) : (
              <EmptyPanel text="Nenhum vencimento pendente." />
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Atalhos</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 px-4 sm:grid-cols-2">
            <ShortcutCard href="/admin/results" title="Resultados" icon={FileText} />
            <ShortcutCard href="/admin/clients" title="Clientes" icon={ContactRound} />
            <ShortcutCard href="/admin/finance" title="Financeiro" icon={ReceiptText} />
            <ShortcutCard href="/admin/users" title="Usuarios" icon={UsersRound} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <StatusCard
          label="Resultados liberados"
          value={releasedResultsCount ?? 0}
          tone="border-emerald-200 bg-emerald-50 text-emerald-700"
        />
        <StatusCard
          label="Resultados pendentes"
          value={pendingResultsCount ?? 0}
          tone="border-amber-200 bg-amber-50 text-amber-700"
        />
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  detail,
  icon: Icon,
}: {
  title: string;
  value: string;
  detail: string;
  icon: typeof FileText;
}) {
  return (
    <Card className="gap-0 py-0 shadow-sm">
      <CardContent className="flex items-center justify-between gap-3 px-3 py-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <strong className="block truncate text-base text-card-foreground">
            {value}
          </strong>
          <span className="text-xs text-muted-foreground">{detail}</span>
        </div>
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-primary">
          <Icon className="size-4" />
        </div>
      </CardContent>
    </Card>
  );
}

function FinanceLine({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof WalletCards;
  tone: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-3">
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

function ShortcutCard({
  href,
  title,
  icon: Icon,
}: {
  href: string;
  title: string;
  icon: typeof FileText;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm font-medium text-card-foreground transition-colors hover:bg-muted"
    >
      <span className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-md bg-muted text-primary">
          <Icon className="size-4" />
        </span>
        {title}
      </span>
      <ArrowRight className="size-4 text-muted-foreground" />
    </Link>
  );
}

function ResultStatusBadge({ status }: { status: RecentResult["status"] }) {
  const labels = {
    pending: "Pendente",
    released: "Liberado",
    archived: "Arquivado",
  };
  const classes = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    released: "border-emerald-200 bg-emerald-50 text-emerald-700",
    archived: "border-neutral-200 bg-neutral-100 text-neutral-600",
  };

  return (
    <Badge variant="outline" className={classes[status]}>
      {labels[status]}
    </Badge>
  );
}

function StatusCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className={`rounded-md border px-4 py-3 text-sm font-semibold ${tone}`}>
      {label}: {value}
    </div>
  );
}

function EmptyPanel({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
      {text}
    </div>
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
