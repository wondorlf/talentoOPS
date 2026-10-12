import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark textual: sin dependencia de assets (evita el patrón `onError` de EGAN-RX). */
export function Logo({
  compact = false,
  invertido = false,
  className,
}: {
  compact?: boolean;
  invertido?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/dashboard"
      className={cn("flex min-w-0 items-center gap-2.5", className)}
      aria-label="TalentoOPS — ir al panel"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-black text-white shadow-sm",
        )}
      >
        TO
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span
            className={cn(
              "block text-sm font-extrabold tracking-tight",
              invertido ? "text-white" : "text-slate-900",
            )}
          >
            Talento<span className="text-brand">OPS</span>
          </span>
          <span
            className={cn(
              "block text-[10px] font-bold uppercase tracking-[0.18em]",
              invertido ? "text-white/60" : "text-slate-400",
            )}
          >
            Hospital de Tauramena
          </span>
        </span>
      )}
    </Link>
  );
}
