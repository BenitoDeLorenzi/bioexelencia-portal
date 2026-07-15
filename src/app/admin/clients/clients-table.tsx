"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ContactRound,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Search,
  Trash2,
} from "lucide-react";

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

import { ClientFormDialog } from "./client-form-dialog";
import { deleteClientRecord } from "./actions";

export type ClientRecord = {
  id: string;
  full_name: string;
  document: string | null;
  email: string | null;
  phone: string | null;
  birth_date: string | null;
  zip_code: string | null;
  street: string | null;
  address_number: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  created_at: string;
};

type SortOption = "newest" | "oldest" | "name";

export function ClientsTable({ clients }: { clients: ClientRecord[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");

  const filteredClients = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return clients
      .filter((client) => {
        const searchable = [
          client.full_name,
          client.document,
          client.email,
          client.phone,
          client.city,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      })
      .sort((first, second) => {
        if (sort === "oldest") {
          return new Date(first.created_at).getTime() - new Date(second.created_at).getTime();
        }

        if (sort === "name") {
          return first.full_name.localeCompare(second.full_name);
        }

        return new Date(second.created_at).getTime() - new Date(first.created_at).getTime();
      });
  }, [clients, query, sort]);

  if (!clients.length) {
    return (
      <div className="p-5">
        <EmptyState
          icon={ContactRound}
          title="Nenhum cliente cadastrado"
          description="Quando os clientes forem cadastrados, eles aparecerao nesta tabela para consulta e gestao."
          action={<ClientFormDialog />}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 border-b p-2 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_1fr_220px] xl:gap-3 xl:p-4">
        <Badge variant="outline" className="col-span-2 h-9 justify-center px-2 text-xs md:col-span-1 xl:px-3">
          {filteredClients.length} de {clients.length}
        </Badge>
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome, CPF, telefone ou cidade"
            className="pl-10"
          />
        </div>
        <Select value={sort} onValueChange={(value) => setSort(value as SortOption)}>
          <SelectTrigger className="col-span-2 md:col-span-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Mais recentes</SelectItem>
            <SelectItem value="oldest">Mais antigos</SelectItem>
            <SelectItem value="name">Nome A-Z</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredClients.length ? (
        <>
          <div className="grid gap-2 p-2 md:hidden">
            {filteredClients.map((client) => (
              <div
                key={client.id}
                className="rounded-lg border bg-background p-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ContactRound className="size-4 shrink-0 text-primary" />
                      <h3 className="truncate font-semibold text-card-foreground">
                        {client.full_name}
                      </h3>
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {formatCpf(client.document)}
                    </p>
                  </div>
                  <ClientActions client={client} />
                </div>

                <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Phone className="size-4" />
                    {formatPhone(client.phone)}
                  </span>
                  <span className="flex items-center gap-2">
                    <Mail className="size-4" />
                    {client.email ?? "Sem e-mail"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-md bg-muted/60 p-3 text-sm">
                  <div>
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Cidade
                    </span>
                    <p className="mt-1 font-medium text-card-foreground">
                      {client.city && client.state
                        ? `${client.city} - ${client.state}`
                        : "Nao informado"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Nascimento
                    </span>
                    <p className="mt-1 font-medium text-card-foreground">
                      {formatDateOnly(client.birth_date)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" />
                  Criado em {formatDate(client.created_at)}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block">
            <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Contato</TableHead>
              <TableHead>Endereco</TableHead>
              <TableHead>Nascimento</TableHead>
              <TableHead>Criado em</TableHead>
              <TableHead className="text-right">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredClients.map((client) => (
              <TableRow key={client.id}>
                <TableCell>
                  <div className="font-semibold text-card-foreground">
                    {client.full_name}
                  </div>
                  <div className="mt-1 font-mono text-xs text-muted-foreground">
                    {formatCpf(client.document)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="grid gap-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <Phone className="size-4" />
                      {formatPhone(client.phone)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Mail className="size-4" />
                      {client.email ?? "Sem e-mail"}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {client.city && client.state
                      ? `${client.city} - ${client.state}`
                      : "Nao informado"}
                  </span>
                </TableCell>
                <TableCell>{formatDateOnly(client.birth_date)}</TableCell>
                <TableCell>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="size-4" />
                    {formatDate(client.created_at)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <ClientActions client={client} />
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
            title="Nenhum cliente encontrado"
            description="Ajuste a busca para visualizar outros clientes cadastrados."
          />
        </div>
      )}
    </div>
  );
}

function ClientActions({ client }: { client: ClientRecord }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex justify-end">
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Abrir acoes do cliente"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={2} className="w-44">
          <DropdownMenuItem
            onClick={() => {
              setMenuOpen(false);
              setEditOpen(true);
            }}
          >
            <Pencil />
            Editar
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
            Excluir cliente
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ClientFormDialog client={client} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir cliente"
        description="O cliente so sera excluido se nao possuir resultados vinculados."
        confirmLabel="Excluir cliente"
        onConfirm={() => deleteClientRecord(client.id)}
      />
    </div>
  );
}

function formatCpf(value: string | null) {
  if (!value) {
    return "CPF nao informado";
  }

  return value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatPhone(value: string | null) {
  if (!value) {
    return "Telefone nao informado";
  }

  if (value.length <= 10) {
    return value.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  }

  return value.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
}

function formatDateOnly(value: string | null) {
  if (!value) {
    return "Nao informado";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(new Date(`${value}T00:00:00`));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(new Date(value));
}
