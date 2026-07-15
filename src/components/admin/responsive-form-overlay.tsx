"use client";

import type { ReactNode } from "react";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export function ResponsiveFormOverlay({
  open,
  onOpenChange,
  trigger,
  fallbackTrigger,
  title,
  icon,
  formId,
  isPending,
  submitLabel,
  pendingLabel = "Salvando...",
  contentClassName,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  fallbackTrigger?: ReactNode;
  title: string;
  icon: ReactNode;
  formId: string;
  isPending: boolean;
  submitLabel: string;
  pendingLabel?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  const isMobile = useIsMobile();
  const triggerNode = trigger ?? fallbackTrigger;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        {triggerNode ? <DrawerTrigger asChild>{triggerNode}</DrawerTrigger> : null}
        <DrawerContent className="h-[92dvh] max-h-[92dvh] p-0">
          <DrawerHeader className="shrink-0 border-b px-5 py-4 text-left">
            <DrawerTitle className="flex items-center gap-3 text-lg">
              {icon}
              {title}
            </DrawerTitle>
          </DrawerHeader>

          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

          <DrawerFooter className="shrink-0 border-t bg-background p-4">
            <Button type="submit" form={formId} disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : <Save />}
              {isPending ? pendingLabel : submitLabel}
            </Button>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {triggerNode ? <DialogTrigger asChild>{triggerNode}</DialogTrigger> : null}
      <DialogContent className={cn("border-muted p-0", contentClassName)}>
        <DialogHeader>
          <div className="border-b px-7 py-5">
            <DialogTitle className="flex items-center gap-3 text-xl">
              {icon}
              {title}
            </DialogTitle>
          </div>
        </DialogHeader>

        {children}

        <DialogFooter className="border-t px-7 py-4">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" form={formId} disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : <Save />}
            {isPending ? pendingLabel : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
