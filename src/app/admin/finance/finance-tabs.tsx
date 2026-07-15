"use client";

import {
  BarChart3,
  ReceiptText,
  Tags,
  WalletCards,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const tabs = [
  {
    value: "summary",
    href: "/admin/finance",
    label: "Resumo",
    icon: WalletCards,
  },
  {
    value: "entries",
    href: "/admin/finance/entries",
    label: "Lancamentos",
    icon: ReceiptText,
  },
  {
    value: "categories",
    href: "/admin/finance/categories",
    label: "Categorias",
    icon: Tags,
  },
  {
    value: "reports",
    href: "/admin/finance/reports",
    label: "Relatorios",
    icon: BarChart3,
  },
];

export function FinanceTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const activeTab =
    tabs.find((tab) =>
      tab.href === "/admin/finance"
        ? pathname === tab.href
        : pathname.startsWith(tab.href),
    )?.value ?? "summary";

  return (
    <div className="w-full min-w-0 max-w-[calc(100vw-1.5rem)] overflow-x-auto overscroll-x-contain sm:max-w-full">
      <Tabs value={activeTab} className="w-max min-w-full">
        <TabsList className="w-max min-w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="min-w-32 shrink-0 sm:min-w-0 sm:flex-1"
                onClick={() => router.push(tab.href)}
              >
                <Icon className="size-4" />
                {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
    </div>
  );
}
