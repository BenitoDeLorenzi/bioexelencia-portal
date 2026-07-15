import { createClient } from "@/lib/supabase/server";

import { FinanceHeader } from "./finance-header";
import { FinanceTabs } from "./finance-tabs";
import type { FinancialCategoryOption } from "./entry-form-dialog";

export default async function FinanceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("financial_categories")
    .select("id, nome, tipo, cor")
    .eq("ativo", true)
    .order("tipo", { ascending: false })
    .order("nome", { ascending: true });
  const categories = (data ?? []) as FinancialCategoryOption[];

  return (
    <div className="grid w-full min-w-0 max-w-full gap-4 p-3 sm:p-5 lg:gap-6 lg:p-8">
      <FinanceHeader categories={categories} />

      <FinanceTabs />

      {children}
    </div>
  );
}
