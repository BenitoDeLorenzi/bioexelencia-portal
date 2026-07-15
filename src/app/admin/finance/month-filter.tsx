"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MONTHS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function MonthFilter({
  month,
  extraParams,
}: {
  month: string;
  extraParams?: Record<string, string>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const currentDate = parseMonth(month);
  const [selectedMonth, setSelectedMonth] = useState(
    String(currentDate.getMonth() + 1),
  );
  const [selectedYear, setSelectedYear] = useState(
    String(currentDate.getFullYear()),
  );
  const previousMonth = getMonthValue(
    new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1),
  );
  const nextMonth = getMonthValue(
    new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
  );

  function navigateToMonth(value: string) {
    const params = new URLSearchParams();
    Object.entries(extraParams ?? {}).forEach(([key, paramValue]) => {
      params.set(key, paramValue);
    });
    params.set("month", value);
    router.push(`${pathname}?${params.toString()}`);
  }

  function applySelectedMonth() {
    navigateToMonth(
      `${selectedYear}-${String(Number(selectedMonth)).padStart(2, "0")}`,
    );
    setOpen(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setSelectedMonth(String(currentDate.getMonth() + 1));
      setSelectedYear(String(currentDate.getFullYear()));
    }

    setOpen(nextOpen);
  }

  return (
    <div className="flex h-9 w-full min-w-0 items-center justify-between rounded-md border bg-background">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-full w-9 shrink-0 rounded-r-none xl:w-10"
        aria-label="Mes anterior"
        onClick={() => navigateToMonth(previousMonth)}
      >
        <ChevronLeft />
      </Button>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="h-full min-w-0 flex-1 rounded-none px-2 text-sm font-medium text-card-foreground hover:bg-muted/60"
          >
            {formatMonth(currentDate)}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="center" className="w-72 p-3">
          <div className="grid gap-3">
            <div className="grid grid-cols-[1fr_92px] gap-2">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((label, index) => (
                    <SelectItem key={label} value={String(index + 1)}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {getYearOptions(currentDate.getFullYear()).map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button type="button" size="sm" onClick={applySelectedMonth}>
              Aplicar
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-full w-9 shrink-0 rounded-l-none xl:w-10"
        aria-label="Proximo mes"
        onClick={() => navigateToMonth(nextMonth)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}

function parseMonth(value: string) {
  const [year, month] = value.split("-").map(Number);

  return new Date(year, month - 1, 1);
}

function getMonthValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(date: Date) {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function getYearOptions(currentYear: number) {
  return Array.from({ length: 11 }, (_, index) => currentYear - 5 + index);
}
