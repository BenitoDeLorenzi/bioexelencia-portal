import { BarChart3 } from "lucide-react";

import { FinancePanel } from "../finance-components";

export default function FinanceReportsPage() {
  return (
    <FinancePanel
      title="Relatorios"
      description="Fluxo de caixa, receitas por categoria e despesas por periodo."
      icon={BarChart3}
    />
  );
}
