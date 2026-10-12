import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * EGAN DS §3.3 — Encabezado estándar de toda pantalla.
 * No reimplementar en las páginas: usar este componente.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
        {description && (
          <p className="mt-1 max-w-[70ch] text-xs text-slate-500 sm:text-sm">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
