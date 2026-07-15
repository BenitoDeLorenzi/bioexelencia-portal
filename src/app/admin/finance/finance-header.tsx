"use client";

import { Landmark, Plus } from "lucide-react";
import { usePathname } from "next/navigation";

import { ModuleHeader } from "@/components/admin/module-header";
import { Button } from "@/components/ui/button";

import { CategoryFormDialog } from "./category-form-dialog";
import { EntryFormDialog, type FinancialCategoryOption } from "./entry-form-dialog";

const actionsByPath: Record<string, string> = {
  "/admin/finance/entries": "Novo lancamento",
  "/admin/finance/categories": "Nova categoria",
};

export function FinanceHeader({
  categories,
}: {
  categories: FinancialCategoryOption[];
}) {
  const pathname = usePathname();
  const actionLabel = actionsByPath[pathname];
  const actionButton = actionLabel ? (
    <Button className="size-10 px-0 sm:w-auto sm:px-4" aria-label={actionLabel}>
      <Plus />
      <span className="sr-only sm:not-sr-only">{actionLabel}</span>
    </Button>
  ) : undefined;

  return (
    <ModuleHeader
      title="Financeiro"
      icon={Landmark}
      action={
        pathname === "/admin/finance/categories" && actionButton ? (
          <CategoryFormDialog trigger={actionButton} />
        ) : pathname === "/admin/finance/entries" && actionButton ? (
          <EntryFormDialog categories={categories} trigger={actionButton} />
        ) : (
          actionButton
        )
      }
    />
  );
}
