import { ArrowDownLeft, ArrowUpRight, Tags } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { CategoryActions } from "../category-actions";

type FinancialCategory = {
  id: string;
  nome: string;
  tipo: "receita" | "despesa";
  cor: string;
  padrao: boolean;
  ativo: boolean;
};

export default async function FinanceCategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("financial_categories")
    .select("id, nome, tipo, cor, padrao, ativo")
    .order("tipo", { ascending: false })
    .order("nome", { ascending: true });

  const categories = (data ?? []) as FinancialCategory[];
  const incomeCategories = categories.filter((category) => category.tipo === "receita");
  const expenseCategories = categories.filter((category) => category.tipo === "despesa");

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <CategoryGroup
        title="Categorias de receita"
        icon={ArrowUpRight}
        categories={incomeCategories}
        badge="Receita"
      />
      <CategoryGroup
        title="Categorias de despesa"
        icon={ArrowDownLeft}
        categories={expenseCategories}
        badge="Despesa"
      />
    </div>
  );
}

function CategoryGroup({
  title,
  icon: Icon,
  categories,
  badge,
}: {
  title: string;
  icon: typeof Tags;
  categories: FinancialCategory[];
  badge: string;
}) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="border-b px-4 py-4">
        <CardTitle className="flex items-center gap-3 text-base">
          <span className="flex size-9 items-center justify-center rounded-md bg-muted text-primary">
            <Icon className="size-4" />
          </span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 p-3">
        {categories.map((category) => (
          <div
            key={category.id}
            className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: category.cor }}
              />
              <span className="truncate text-sm font-medium text-card-foreground">
                {category.nome}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {category.padrao ? (
                <Badge variant="outline" className="hidden sm:inline-flex">
                  Padrão
                </Badge>
              ) : null}
              <Badge
                variant="outline"
                className={
                  category.ativo
                    ? category.tipo === "receita"
                      ? "shrink-0 border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "shrink-0 border-red-200 bg-red-50 text-red-700"
                    : "shrink-0"
                }
              >
                {category.ativo ? badge : "Inativa"}
              </Badge>
              {!category.padrao ? (
                <CategoryActions
                  categoryId={category.id}
                  categoryName={category.nome}
                />
              ) : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
