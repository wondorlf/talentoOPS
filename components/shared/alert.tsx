import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * EGAN DS §6.8 — Alerta inline.
 * Icono + título + detalle + color: el color nunca va solo.
 */
const ESTILOS = {
  info: {
    wrap: "border-blue-200 bg-blue-50",
    icon: "text-blue-600",
    titulo: "text-blue-800",
    detalle: "text-blue-700",
    Icon: Info as LucideIcon,
  },
  success: {
    wrap: "border-emerald-200 bg-emerald-50",
    icon: "text-emerald-600",
    titulo: "text-emerald-800",
    detalle: "text-emerald-700",
    Icon: CheckCircle2 as LucideIcon,
  },
  warning: {
    wrap: "border-amber-200 bg-amber-50",
    icon: "text-amber-600",
    titulo: "text-amber-800",
    detalle: "text-amber-700",
    Icon: AlertTriangle as LucideIcon,
  },
  danger: {
    wrap: "border-red-200 bg-red-50",
    icon: "text-red-600",
    titulo: "text-red-800",
    detalle: "text-red-700",
    Icon: XCircle as LucideIcon,
  },
} as const;

export type AlertaTipo = keyof typeof ESTILOS;

export function Alert({
  tipo = "info",
  title,
  children,
  action,
  className,
}: {
  tipo?: AlertaTipo;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const e = ESTILOS[tipo];
  const Icon = e.Icon;
  return (
    <div className={cn("flex gap-3 rounded-xl border p-4", e.wrap, className)}>
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", e.icon)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-semibold", e.titulo)}>{title}</p>
        {children && <div className={cn("mt-1 text-xs", e.detalle)}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

/** Barra de progreso — usada en procesos largos (IA, PDF). */
export function Progress({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <span className="micro-label">{label}</span>
          <span className="text-xs font-bold tabular-nums text-slate-600">{v} %</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="h-full rounded-full bg-blue-600 transition-all duration-500"
          style={{ width: `${v}%` }}
        />
      </div>
    </div>
  );
}
