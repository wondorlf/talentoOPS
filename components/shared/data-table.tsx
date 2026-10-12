"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SkeletonRows } from "@/components/ui/skeleton";
import { EmptyState } from "./empty-state";

export interface Columna<T> {
  key: string;
  header: string;
  render: (fila: T) => React.ReactNode;
  align?: "left" | "right" | "center";
  /** Ancho mínimo en px (útil para forzar scroll en pantallas pequeñas) */
  minWidth?: number;
  className?: string;
}

interface DataTableProps<T> {
  columnas: Columna<T>[];
  filas: T[];
  clave: (fila: T) => string;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => void;
  /** Estado vacío */
  vacioTitulo?: string;
  vacioDescripcion?: string;
  vacioIcono?: React.ComponentType<{ className?: string }>;
  vacioAccion?: React.ReactNode;
  filasSkeleton?: number;
  /** Página de tabla dentro de la tarjeta (quitado el padding extra) */
  sinPadding?: boolean;
  className?: string;
}

/**
 * Tabla con los cuatro estados obligatorios (EGAN DS §6.7/§6.8):
 * `cargando` → skeleton · `error` → reintento · `filas vacías` → empty state · `ok` → datos.
 */
export function DataTable<T>({
  columnas,
  filas,
  clave,
  cargando = false,
  error = null,
  onReintentar,
  vacioTitulo = "Sin registros",
  vacioDescripcion,
  vacioIcono,
  vacioAccion,
  filasSkeleton = 6,
  className,
}: DataTableProps<T>) {
  if (error) {
    return (
      <div className="px-6 py-10">
        <div className="mx-auto max-w-md rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">No se pudo cargar la información</p>
          <p className="mt-1 text-xs text-red-700">{error}</p>
          {onReintentar && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={onReintentar}>
              <RotateCcw className="h-3.5 w-3.5" /> Reintentar
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
            <tr>
              {columnas.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500",
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <SkeletonRows filas={filasSkeleton} columnas={columnas.length} />
          </tbody>
        </table>
      </div>
    );
  }

  if (filas.length === 0) {
    return (
      <EmptyState
        icon={vacioIcono}
        title={vacioTitulo}
        description={vacioDescripcion}
        action={vacioAccion}
      />
    );
  }

  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
          <tr>
            {columnas.map((c) => (
              <th
                key={c.key}
                scope="col"
                style={c.minWidth ? { minWidth: c.minWidth } : undefined}
                className={cn(
                  "px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500",
                  c.align === "right" && "text-right",
                  c.align === "center" && "text-center",
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((fila) => (
            <tr key={clave(fila)} className="transition-colors hover:bg-slate-50">
              {columnas.map((c) => (
                <td
                  key={c.key}
                  className={cn(
                    "px-4 py-3 text-sm text-slate-600",
                    c.align === "right" && "text-right tabular-nums",
                    c.align === "center" && "text-center",
                    c.className,
                  )}
                >
                  {c.render(fila)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
