import type { LucideIcon } from "lucide-react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Landmark,
  Plus,
  Search,
  WalletCards,
} from "lucide-react";

import { EmptyState } from "@/components/admin/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const summaryCards = [
  {
    label: "Saldo do periodo",
    value: "R$ 0,00",
    icon: WalletCards,
    tone: "text-primary",
  },
  {
    label: "Entradas",
    value: "R$ 0,00",
    icon: ArrowUpRight,
    tone: "text-emerald-700",
  },
  {
    label: "Saidas",
    value: "R$ 0,00",
    icon: ArrowDownLeft,
    tone: "text-destructive",
  },
  {
    label: "Vencidos",
    value: "0 contas",
    icon: CalendarClock,
    tone: "text-amber-700",
  },
];

export function FinanceSummaryCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {summaryCards.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.label} className="shadow-sm">
            <CardContent className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <strong className="mt-1 block text-xl text-card-foreground">
                  {item.value}
                </strong>
              </div>
              <div className="flex size-11 items-center justify-center rounded-md bg-muted">
                <Icon className={item.tone} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function FinanceListPanel({
  title,
  emptyTitle,
  emptyDescription,
  icon: Icon,
  hasTypeFilter = false,
  statusLabel = "Todos os tipos",
}: {
  title: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: LucideIcon;
  hasTypeFilter?: boolean;
  statusLabel?: string;
}) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-0">
        <div className="grid grid-cols-2 gap-2 border-b p-2 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_1fr_220px_220px] xl:gap-3 xl:p-4">
          <Badge variant="outline" className="col-span-2 h-9 justify-center px-2 text-xs md:col-span-1 xl:px-3">
            0 registros
          </Badge>
          <div className="relative col-span-2 md:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={`Buscar em ${title.toLowerCase()}`} className="pl-10" />
          </div>
          <Select defaultValue="all">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{statusLabel}</SelectItem>
              {hasTypeFilter ? (
                <>
                  <SelectItem value="income">Receitas</SelectItem>
                  <SelectItem value="expense">Despesas</SelectItem>
                </>
              ) : (
                <>
                  <SelectItem value="pending">Pendentes</SelectItem>
                  <SelectItem value="paid">Pagos</SelectItem>
                  <SelectItem value="overdue">Vencidos</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
          <Select defaultValue="newest">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Mais recentes</SelectItem>
              <SelectItem value="oldest">Mais antigos</SelectItem>
              <SelectItem value="amount">Maior valor</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="p-3 sm:p-5">
          <EmptyState
            icon={Icon}
            title={emptyTitle}
            description={emptyDescription}
            action={
              <Button>
                <Plus />
                Novo lancamento
              </Button>
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function FinancePanel({
  title,
  description,
  icon: Icon,
  actionLabel,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  actionLabel?: string;
}) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-3 sm:p-5">
        <EmptyState
          icon={Icon}
          title={title}
          description={description}
          action={
            actionLabel ? (
              <Button>
                <Plus />
                {actionLabel}
              </Button>
            ) : undefined
          }
        />
      </CardContent>
    </Card>
  );
}

export { Landmark, WalletCards };
