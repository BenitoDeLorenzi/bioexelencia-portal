"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function FinanceFilterSelect({
  param,
  value,
  options,
  placeholder,
}: {
  param: string;
  value: string;
  options: Array<{
    value: string;
    label: string;
  }>;
  placeholder?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleValueChange(nextValue: string) {
    const params = new URLSearchParams(searchParams.toString());

    if (nextValue === "all") {
      params.delete(param);
    } else {
      params.set(param, nextValue);
    }

    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <Select value={value} onValueChange={handleValueChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
