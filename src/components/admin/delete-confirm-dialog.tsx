"use client";

import { type ReactNode, useState, useTransition } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type DeleteResult = {
  error?: string;
  success?: string;
};

export function DeleteConfirmDialog({
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  title = "Confirmar exclusao",
  description = "Esta acao nao pode ser desfeita.",
  confirmLabel = "Excluir",
  pendingLabel = "Excluindo...",
  onConfirm,
}: {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  pendingLabel?: string;
  onConfirm: () => Promise<DeleteResult>;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await onConfirm();

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.success) {
        toast.success(result.success);
      }

      setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(nextOpen) => !isPending && setOpen(nextOpen)}>
      {trigger ? <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger> : null}
      <AlertDialogContent className="overflow-hidden p-0">
        <div className="h-1 bg-destructive" />
        <AlertDialogHeader className="px-5 pb-2 pt-5 text-left sm:px-6 sm:pt-6">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive shadow-xs">
              <Trash2 className="size-5" />
            </div>
            <div className="min-w-0">
              <AlertDialogTitle className="text-xl text-card-foreground">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 leading-6">
                {description}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        <div className="mx-5 rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground sm:mx-6">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <p>
              Confira antes de continuar. Esta acao pode remover dados
              importantes do sistema.
            </p>
          </div>
        </div>

        <AlertDialogFooter className="border-t bg-muted/20 px-5 py-4 sm:px-6">
          <AlertDialogCancel disabled={isPending}>
            Cancelar
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
