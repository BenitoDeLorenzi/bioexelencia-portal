"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Mail,
  MoreHorizontal,
  Pencil,
  Search,
  ShieldCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { updateSystemUserStatus } from "./actions";
import { UserFormDialog, type UserRecord } from "./user-form-dialog";

export function UsersTable({ users }: { users: UserRecord[] }) {
  const [query, setQuery] = useState("");
  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return users;
    }

    return users.filter((user) =>
      [user.full_name, user.email, user.role, user.status]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query, users]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 border-b p-2 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_1fr_220px] xl:gap-3 xl:p-4">
        <Badge variant="outline" className="col-span-2 h-9 justify-center px-2 text-xs md:col-span-1 xl:px-3">
          {filteredUsers.length} de {users.length}
        </Badge>
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar usuario"
            className="pl-10"
          />
        </div>
      </div>

      {filteredUsers.length ? (
        <>
          <div className="grid gap-2 p-2 md:hidden">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="rounded-lg border bg-background p-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-card-foreground">
                      {user.full_name}
                    </h3>
                    <p className="mt-1 flex items-center gap-2 truncate text-sm text-muted-foreground">
                      <Mail className="size-4" />
                      {user.email ?? "Sem e-mail"}
                    </p>
                  </div>
                  <UserActions user={user} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <RoleBadge role={user.role} />
                  <StatusBadge status={user.status} />
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Perfil</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email ?? "-"}
                    </TableCell>
                    <TableCell>
                      <RoleBadge role={user.role} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={user.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(user.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <UserActions user={user} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : (
        <div className="p-6 text-center text-sm text-muted-foreground">
          Nenhum usuario encontrado.
        </div>
      )}
    </div>
  );
}

function UserActions({ user }: { user: UserRecord }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const nextStatus = user.status === "active" ? "inactive" : "active";

  function handleStatusChange() {
    setMenuOpen(false);

    startTransition(async () => {
      const result = await updateSystemUserStatus({
        userId: user.id,
        status: nextStatus,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.success) {
        toast.success(result.success);
      }
    });
  }

  return (
    <div className="flex justify-end">
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Abrir acoes do usuario">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={2} className="w-52">
          <DropdownMenuItem
            onClick={() => {
              setMenuOpen(false);
              setEditOpen(true);
            }}
          >
            <Pencil />
            Editar usuario
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isPending} onClick={handleStatusChange}>
            {nextStatus === "active" ? <ShieldCheck /> : <UserX />}
            {nextStatus === "active" ? "Ativar usuario" : "Desativar usuario"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UserFormDialog user={user} open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}

function RoleBadge({ role }: { role: UserRecord["role"] }) {
  return (
    <Badge
      variant="outline"
      className={
        role === "admin"
          ? "border-primary/20 bg-primary/10 text-primary"
          : "border-sky-200 bg-sky-50 text-sky-700"
      }
    >
      {role === "admin" ? "Administrador" : "Atendimento"}
    </Badge>
  );
}

function StatusBadge({ status }: { status: UserRecord["status"] }) {
  return (
    <Badge
      variant="outline"
      className={
        status === "active"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-neutral-200 bg-neutral-100 text-neutral-600"
      }
    >
      {status === "active" ? "Ativo" : "Inativo"}
    </Badge>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(new Date(value));
}
