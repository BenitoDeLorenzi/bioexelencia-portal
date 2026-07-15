"use client";

import { useState } from "react";
import { useTransition } from "react";
import {
  Ban,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  cancelFinancialRecurringEntries,
  deleteFinancialRecurringEntries,
  deleteFinancialEntry,
  markFinancialEntryPending,
  updateFinancialEntryStatus,
} from "./actions";
import {
  EntryFormDialog,
  type FinancialCategoryOption,
  type FinancialEntryFormRecord,
} from "./entry-form-dialog";
import { SettleEntryDialog } from "./settle-entry-dialog";

export function EntryActions({
  entry,
  categories,
}: {
  entry: FinancialEntryFormRecord;
  categories: FinancialCategoryOption[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelScopeOpen, setCancelScopeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteScopeOpen, setDeleteScopeOpen] = useState(false);
  const [isStatusPending, startStatusTransition] = useTransition();
  const [isScopePending, startScopeTransition] = useTransition();
  const isSettled = entry.status === "pago" || entry.status === "recebido";
  const canSettle =
    entry.status === "pendente" || entry.status === "vencido";
  const canCancel = !isSettled && entry.status !== "cancelado";
  const canDelete = entry.status === "cancelado";
  const isRecurring = !!entry.recorrencia_id;

  function handleStatusAction(
    action: "pendente" | "vencido" | "cancelado",
  ) {
    setMenuOpen(false);

    startStatusTransition(async () => {
      const result = await getStatusActionResult(action);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.success) {
        toast.success(result.success);
      }
    });
  }

  function getStatusActionResult(
    action: "pendente" | "vencido" | "cancelado",
  ) {
    if (action === "pendente") {
      return markFinancialEntryPending(entry.id);
    }

    return updateFinancialEntryStatus({
      entryId: entry.id,
      status: action,
    });
  }

  return (
    <div className="flex justify-end">
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Abrir acoes do lancamento"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={2} className="w-60">
          <DropdownMenuItem
            onClick={() => {
              setMenuOpen(false);
              setEditOpen(true);
            }}
          >
            <Pencil />
            Editar
          </DropdownMenuItem>
          {canSettle ? (
            <DropdownMenuItem
              onClick={() => {
                setMenuOpen(false);
                setSettleOpen(true);
              }}
            >
              <CheckCircle2 />
              {entry.tipo === "receita" ? "Marcar como recebido" : "Marcar como pago"}
            </DropdownMenuItem>
          ) : null}
          {isSettled ? (
            <DropdownMenuItem
              disabled={isStatusPending}
              onClick={() => handleStatusAction("pendente")}
            >
              <RotateCcw />
              Marcar como pendente
            </DropdownMenuItem>
          ) : null}
          {entry.status !== "cancelado" ? (
            <DropdownMenuItem
              disabled={isStatusPending || !canCancel}
              onClick={() => {
                setMenuOpen(false);
                if (isRecurring) {
                  setCancelScopeOpen(true);
                  return;
                }

                setCancelOpen(true);
              }}
            >
              <Ban />
              Cancelar lancamento
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          {canDelete ? (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                setMenuOpen(false);
                if (isRecurring) {
                  setDeleteScopeOpen(true);
                  return;
                }

                setDeleteOpen(true);
              }}
            >
              <Trash2 />
              Excluir lancamento
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled>
              <Trash2 />
              Excluir somente cancelado
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <EntryFormDialog
        categories={categories}
        entry={entry}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <SettleEntryDialog
        entryId={entry.id}
        entryType={entry.tipo}
        entryDescription={entry.descricao}
        entryValue={entry.valor}
        open={settleOpen}
        onOpenChange={setSettleOpen}
      />
      <DeleteConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancelar lancamento"
        description={`O lancamento "${entry.descricao}" sera cancelado e deixara de contar como pendente.`}
        confirmLabel="Cancelar lancamento"
        pendingLabel="Cancelando..."
        onConfirm={() =>
          updateFinancialEntryStatus({
            entryId: entry.id,
            status: "cancelado",
          })
        }
      />
      <ScopeActionDialog
        open={cancelScopeOpen}
        onOpenChange={setCancelScopeOpen}
        title="Cancelar lancamento recorrente"
        description={`Escolha como deseja cancelar "${entry.descricao}". Lancamentos pagos ou recebidos permanecem no historico.`}
        pending={isScopePending}
        options={[
          {
            label: "Cancelar somente este",
            description: "Cancela apenas a parcela selecionada.",
            action: () =>
              cancelFinancialRecurringEntries({
                entryId: entry.id,
                scope: "current",
              }),
          },
          {
            label: "Cancelar este e proximos",
            description: "Cancela a parcela atual e as futuras pendentes.",
            action: () =>
              cancelFinancialRecurringEntries({
                entryId: entry.id,
                scope: "current_and_next",
              }),
          },
          {
            label: "Cancelar toda recorrencia",
            description: "Cancela todas as parcelas pendentes/vencidas da serie.",
            action: () =>
              cancelFinancialRecurringEntries({
                entryId: entry.id,
                scope: "all",
              }),
          },
        ]}
        startTransition={startScopeTransition}
      />
      <ScopeActionDialog
        open={deleteScopeOpen}
        onOpenChange={setDeleteScopeOpen}
        title="Excluir lancamento recorrente"
        description={`Escolha quais dados cancelados de "${entry.descricao}" deseja remover. Lancamentos pagos ou recebidos nunca sao excluidos em lote.`}
        pending={isScopePending}
        destructive
        options={[
          {
            label: "Excluir somente este",
            description: "Remove apenas a parcela cancelada selecionada.",
            action: () =>
              deleteFinancialRecurringEntries({
                entryId: entry.id,
                scope: "current",
              }),
          },
          {
            label: "Excluir este e proximos cancelados",
            description: "Remove esta parcela e futuras parcelas canceladas.",
            action: () =>
              deleteFinancialRecurringEntries({
                entryId: entry.id,
                scope: "current_and_next_canceled",
              }),
          },
          {
            label: "Excluir todos cancelados da recorrencia",
            description: "Remove apenas parcelas canceladas desta recorrencia.",
            action: () =>
              deleteFinancialRecurringEntries({
                entryId: entry.id,
                scope: "all_canceled",
              }),
          },
        ]}
        startTransition={startScopeTransition}
      />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir lancamento"
        description={`O lancamento "${entry.descricao}" sera removido definitivamente.`}
        confirmLabel="Excluir lancamento"
        onConfirm={() => deleteFinancialEntry(entry.id)}
      />
    </div>
  );
}

function ScopeActionDialog({
  open,
  onOpenChange,
  title,
  description,
  options,
  pending,
  destructive = false,
  startTransition,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  options: Array<{
    label: string;
    description: string;
    action: () => Promise<{ error?: string; success?: string }>;
  }>;
  pending: boolean;
  destructive?: boolean;
  startTransition: ReturnType<typeof useTransition>[1];
}) {
  function handleAction(action: () => Promise<{ error?: string; success?: string }>) {
    startTransition(async () => {
      const result = await action();

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.success) {
        toast.success(result.success);
      }

      onOpenChange(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid gap-2">
          {options.map((option) => (
            <Button
              key={option.label}
              type="button"
              variant={destructive ? "destructive" : "outline"}
              className="h-auto justify-start gap-3 whitespace-normal py-3 text-left"
              disabled={pending}
              onClick={() => handleAction(option.action)}
            >
              <span className="grid gap-1">
                <span className="font-medium">{option.label}</span>
                <span className="text-xs font-normal opacity-80">
                  {option.description}
                </span>
              </span>
            </Button>
          ))}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Voltar</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
