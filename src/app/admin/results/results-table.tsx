"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Archive,
  CalendarDays,
  Copy,
  FileText,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { ResultFormDialog, type ResultClientOption } from "./result-form-dialog";
import { archiveResult, deleteResult, reactivateResult } from "./actions";

export type ResultWithClient = {
  id: string;
  client_id: string;
  protocol: string;
  access_password: string | null;
  exam_name: string;
  status: "pending" | "released" | "archived";
  collected_at: string | null;
  released_at: string | null;
  created_at: string;
  clients: {
    full_name: string;
    document: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  result_files: {
    id: string;
    file_name: string;
    file_path: string;
    created_at: string;
  }[];
};

type StatusFilter = "all" | ResultWithClient["status"];
type SortOption = "newest" | "oldest" | "client" | "exam";

export function ResultsTable({
  results,
  clients,
}: {
  results: ResultWithClient[];
  clients: ResultClientOption[];
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("newest");

  const filteredResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return results
      .filter((result) => {
        const matchesStatus = status === "all" || result.status === status;
        const searchable = [
          result.clients?.full_name,
          result.clients?.email,
          result.clients?.phone,
          result.exam_name,
          result.protocol,
          result.access_password,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return matchesStatus && searchable.includes(normalizedQuery);
      })
      .sort((first, second) => {
        if (sort === "oldest") {
          return getDate(first).getTime() - getDate(second).getTime();
        }

        if (sort === "client") {
          return getClientName(first).localeCompare(getClientName(second));
        }

        if (sort === "exam") {
          return first.exam_name.localeCompare(second.exam_name);
        }

        return getDate(second).getTime() - getDate(first).getTime();
      });
  }, [query, results, sort, status]);

  if (!results.length) {
    return (
      <div className="p-5">
        <EmptyState
          icon={FileText}
          title="Nenhum resultado cadastrado"
          description="Quando os laudos forem cadastrados, eles aparecerao nesta tabela para acompanhamento e gestao."
          action={<ResultFormDialog clients={clients} />}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 border-b p-2 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_1fr_220px_220px] xl:gap-3 xl:p-4">
        <Badge variant="outline" className="col-span-2 h-9 justify-center px-2 text-xs md:col-span-1 xl:px-3">
          {filteredResults.length} de {results.length}
        </Badge>
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por cliente, exame, protocolo ou senha"
            className="pl-10"
          />
        </div>

        <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="released">Liberados</SelectItem>
            <SelectItem value="pending">Pendentes</SelectItem>
            <SelectItem value="archived">Arquivados</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={(value) => setSort(value as SortOption)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Mais recentes</SelectItem>
            <SelectItem value="oldest">Mais antigos</SelectItem>
            <SelectItem value="client">Cliente A-Z</SelectItem>
            <SelectItem value="exam">Exame A-Z</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredResults.length ? (
        <>
          <div className="grid gap-2 p-2 md:hidden">
            {filteredResults.map((result) => (
              <div
                key={result.id}
                className="rounded-lg border bg-background p-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 shrink-0 text-primary" />
                      <h3 className="truncate font-semibold text-card-foreground">
                        {result.exam_name}
                      </h3>
                    </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {getClientName(result)}
                    </p>
                  </div>
                  <ResultActions result={result} clients={clients} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <StatusBadge result={result} />
                  <PdfCount result={result} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-md bg-muted/60 p-3 text-sm">
                  <div>
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Protocolo
                    </span>
                    <p className="mt-1 font-mono font-semibold text-card-foreground">
                      {result.protocol}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Senha
                    </span>
                    <p className="mt-1 font-mono font-semibold text-card-foreground">
                      {result.access_password ?? "Nao definida"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" />
                  Liberacao: {formatDate(result.released_at ?? result.created_at)}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block">
            <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Exame</TableHead>
              <TableHead>Credenciais</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>PDFs</TableHead>
              <TableHead>Liberacao</TableHead>
              <TableHead className="text-right">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredResults.map((result) => (
              <TableRow key={result.id}>
                <TableCell>
                  <div className="font-semibold text-card-foreground">
                    {getClientName(result)}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {result.clients?.email ?? "Sem e-mail"}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <span className="font-medium">{result.exam_name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="grid gap-1 font-mono text-xs">
                    <span className="font-semibold text-card-foreground">
                      Protocolo: {result.protocol}
                    </span>
                    <span className="text-muted-foreground">
                      Senha: {result.access_password ?? "Nao definida"}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <StatusBadge result={result} />
                </TableCell>
                <TableCell>
                  <PdfCount result={result} />
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="size-4" />
                    {formatDate(result.released_at ?? result.created_at)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <ResultActions result={result} clients={clients} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
            </Table>
          </div>
        </>
      ) : (
        <div className="p-5">
          <EmptyState
            icon={Search}
            title="Nenhum resultado encontrado"
            description="Ajuste os filtros ou a busca para visualizar outros resultados cadastrados."
          />
        </div>
      )}
    </div>
  );
}

function ResultActions({
  result,
  clients,
}: {
  result: ResultWithClient;
  clients: ResultClientOption[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isStatusPending, startStatusTransition] = useTransition();

  function handleStatusAction() {
    setMenuOpen(false);

    startStatusTransition(async () => {
      const actionResult =
        result.status === "archived"
          ? await reactivateResult(result.id)
          : await archiveResult(result.id);

      if (actionResult.error) {
        toast.error(actionResult.error);
        return;
      }

      if (actionResult.success) {
        toast.success(actionResult.success);
      }
    });
  }

  function handleSendCredentials() {
    setMenuOpen(false);

    if (!result.access_password) {
      toast.error("Defina uma senha antes de enviar as credenciais.");
      return;
    }

    const phone = onlyDigits(result.clients?.phone ?? "");

    if (!phone) {
      toast.error("Este cliente nao possui telefone cadastrado.");
      return;
    }

    const message = [
      `Ola, ${getClientName(result)}.`,
      "Seu resultado esta disponivel para consulta.",
      `Protocolo: ${result.protocol}`,
      `Senha: ${result.access_password}`,
      `Acesse: ${window.location.origin}/results`,
    ].join("\n");
    const whatsappPhone = phone.startsWith("55") ? phone : `55${phone}`;

    window.open(
      `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function handleCopyCredentials() {
    setMenuOpen(false);

    if (!result.access_password) {
      toast.error("Defina uma senha antes de copiar as credenciais.");
      return;
    }

    const text = [
      `Resultado BioExcelencia`,
      `Cliente: ${getClientName(result)}`,
      `Exame: ${result.exam_name}`,
      `Protocolo: ${result.protocol}`,
      `Senha: ${result.access_password}`,
      `Acesse: ${window.location.origin}/results`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      toast.success("Credenciais copiadas.");
    } catch {
      toast.error("Nao foi possivel copiar as credenciais.");
    }
  }

  return (
    <div className="flex justify-end">
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Abrir acoes do resultado"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={2} className="w-48">
          <DropdownMenuItem
            onClick={() => {
              setMenuOpen(false);
              setEditOpen(true);
            }}
          >
            <Pencil />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleSendCredentials}>
            <MessageCircle className="text-green-600" />
            Enviar credenciais
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleCopyCredentials}>
            <Copy />
            Copiar credenciais
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isStatusPending} onClick={handleStatusAction}>
            {result.status === "archived" ? <RotateCcw /> : <Archive />}
            {result.status === "archived" ? "Reativar" : "Arquivar"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              setMenuOpen(false);
              setDeleteOpen(true);
            }}
          >
            <Trash2 />
            Excluir resultado
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {editOpen ? (
        <ResultFormDialog
          clients={clients}
          result={result}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      ) : null}
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir resultado"
        description="O resultado e os arquivos vinculados serao removidos definitivamente."
        confirmLabel="Excluir resultado"
        onConfirm={() => deleteResult(result.id)}
      />
    </div>
  );
}

function StatusBadge({ result }: { result: ResultWithClient }) {
  const { status } = result;
  const label = {
    pending: "Pendente",
    released: "Liberado",
    archived: "Arquivado",
  }[status];
  const isPendingWithoutPdf = status === "pending" && result.result_files.length === 0;

  return (
    <Badge
      variant={status === "released" ? "success" : "secondary"}
      className={isPendingWithoutPdf ? "w-fit bg-amber-100 text-amber-800" : "w-fit"}
    >
      {label}
    </Badge>
  );
}

function PdfCount({ result }: { result: ResultWithClient }) {
  const count = result.result_files.length;
  const isMissing = count === 0;

  return (
    <span
      className={
        isMissing
          ? "inline-flex items-center gap-2 text-sm font-medium text-amber-700"
          : "inline-flex items-center gap-2 text-sm text-muted-foreground"
      }
    >
      <FileText className="size-4" />
      {isMissing ? "Sem PDF" : `${count} PDF${count > 1 ? "s" : ""}`}
    </span>
  );
}

function getClientName(result: ResultWithClient) {
  return result.clients?.full_name ?? "Cliente sem nome";
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

function getDate(result: ResultWithClient) {
  return new Date(result.released_at ?? result.created_at);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
