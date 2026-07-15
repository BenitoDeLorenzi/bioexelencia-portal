"use client";

import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SummaryDateFilter({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    const start = String(formData.get("start") ?? "");
    const end = String(formData.get("end") ?? "");
    const params = new URLSearchParams();

    params.set("start", start);
    params.set("end", end);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <form
      action={handleSubmit}
      className="grid w-full min-w-0 grid-cols-2 gap-1.5 sm:w-auto sm:grid-cols-[1fr_1fr_auto]"
    >
      <Input
        type="date"
        name="start"
        defaultValue={startDate}
        className="w-full min-w-0 text-xs sm:w-36 sm:text-sm"
      />
      <Input
        type="date"
        name="end"
        defaultValue={endDate}
        className="w-full min-w-0 text-xs sm:w-36 sm:text-sm"
      />
      <Button type="submit" className="col-span-2 sm:col-span-1">
        Aplicar
      </Button>
    </form>
  );
}
