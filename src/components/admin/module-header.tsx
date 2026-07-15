import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function ModuleHeader({
  title,
  icon: Icon,
  action,
  className,
}: {
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-lg border bg-card px-3 py-3 shadow-sm sm:px-5 sm:py-4",
        className,
      )}
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-primary" />
      <div className="absolute right-0 top-0 h-full w-40 bg-[radial-gradient(circle_at_top_right,rgba(234,223,190,0.55),transparent_68%)]" />

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted text-primary shadow-xs sm:size-11">
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Modulo
            </p>
            <h2 className="mt-1 truncate text-lg font-bold text-card-foreground sm:text-xl">
              {title}
            </h2>
          </div>
        </div>

        {action ? <div className="relative flex shrink-0">{action}</div> : null}
      </div>
    </section>
  );
}
