"use client";

import { Area, AreaChart, CartesianGrid, Pie, PieChart, XAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { ChartConfig } from "@/components/ui/chart";

export type SummaryAreaPoint = {
  date: string;
  receita: number;
  despesa: number;
};

export type SummaryCategoryPoint = {
  category: string;
  total: number;
  fill: string;
};

const areaChartConfig = {
  receita: {
    label: "Receitas",
    color: "#2f6b3f",
  },
  despesa: {
    label: "Despesas",
    color: "#dc2626",
  },
} satisfies ChartConfig;

export function SummaryAreaChart({ data }: { data: SummaryAreaPoint[] }) {
  return (
    <ChartContainer
      config={areaChartConfig}
      initialDimension={{ width: 220, height: 200 }}
      className="h-[200px] w-full min-w-0 max-w-full overflow-hidden sm:h-[260px]"
    >
      <AreaChart accessibilityLayer data={data} margin={{ left: 0, right: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="dot" />}
        />
        <Area
          dataKey="despesa"
          type="natural"
          fill="var(--color-despesa)"
          fillOpacity={0.18}
          stroke="var(--color-despesa)"
        />
        <Area
          dataKey="receita"
          type="natural"
          fill="var(--color-receita)"
          fillOpacity={0.22}
          stroke="var(--color-receita)"
        />
      </AreaChart>
    </ChartContainer>
  );
}

export function SummaryPieChart({ data }: { data: SummaryCategoryPoint[] }) {
  const config = data.reduce<ChartConfig>((acc, item) => {
    acc[item.category] = {
      label: item.category,
      color: item.fill,
    };

    return acc;
  }, {});

  return (
    <ChartContainer
      config={config}
      initialDimension={{ width: 220, height: 210 }}
      className="mx-auto h-[210px] w-full min-w-0 max-w-full overflow-hidden sm:h-[260px]"
    >
      <PieChart accessibilityLayer>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel nameKey="category" />}
        />
        <Pie
          data={data}
          dataKey="total"
          nameKey="category"
          innerRadius={54}
          strokeWidth={5}
        />
        <ChartLegend
          content={<ChartLegendContent nameKey="category" />}
          className="-translate-y-2 hidden flex-wrap gap-2 sm:flex"
        />
      </PieChart>
    </ChartContainer>
  );
}
