import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, BellRing, FileSignature, Handshake } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Kpi } from "@/lib/data/tipos";

const ICONOS: Record<Kpi["icono"], LucideIcon> = {
  contratos: Handshake,
  alertas: BellRing,
  actas: FileSignature,
  cobros: Activity,
};

const DELTA: Record<NonNullable<Kpi["deltaTipo"]>, string> = {
  positivo: "bg-emerald-50 text-emerald-700",
  negativo: "bg-red-50 text-red-700",
  neutro: "bg-slate-100 text-slate-600",
};

/** EGAN DS §5.7 — Tarjeta KPI. Sin degradados, sin emoji. */
export function KpiCard({ kpi, className }: { kpi: Kpi; className?: string }) {
  const Icon = ICONOS[kpi.icono];
  return (
    <div className={cn("rounded-2xl border border-slate-200 bg-white p-5 shadow-sm", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="micro-label">{kpi.label}</p>
        <Icon className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <span className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">
          {kpi.valor}
        </span>
        {kpi.delta && (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold",
              DELTA[kpi.deltaTipo ?? "neutro"],
            )}
          >
            {kpi.delta}
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-400">{kpi.detalle}</p>
    </div>
  );
}
