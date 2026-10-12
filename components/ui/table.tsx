import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * EGAN DS §5.5 — Tabla de datos.
 * Uso: envolver en `<div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">`.
 */
export function Table({ className, ...props }: React.HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full border-collapse text-left text-sm", className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn("bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200", className)}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn("divide-y divide-slate-100", className)} {...props} />;
}

export function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("transition-colors hover:bg-slate-50", className)}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-3 text-sm text-slate-600", className)} {...props} />;
}

/** Nombre principal de una fila: nombre + identificador secundario debajo. */
export function CellIdentity({
  principal,
  secundario,
  mono = false,
}: {
  principal: string;
  secundario?: string;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <span className="block font-medium text-slate-800">{principal}</span>
      {secundario && (
        <span className={cn("block text-xs text-slate-400", mono && "font-mono")}>
          {secundario}
        </span>
      )}
    </div>
  );
}
