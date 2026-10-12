import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * EGAN DS §6.2 — Badges / pills.
 * Forma única: 100 de tinte + texto en peso 700. Sólo color no basta: siempre texto.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
  {
    variants: {
      variant: {
        success: "bg-emerald-100 text-emerald-700",
        warning: "bg-amber-100 text-amber-700",
        danger: "bg-red-100 text-red-700",
        info: "bg-blue-100 text-blue-700",
        neutral: "bg-slate-100 text-slate-600",
        violet: "bg-violet-100 text-violet-700",
        orange: "bg-orange-100 text-orange-700",
        solid: "bg-blue-600 text-white",
        outline: "border border-slate-200 bg-white text-slate-600",
      },
      size: {
        sm: "px-2 py-px text-[10px]",
        default: "px-2.5 py-0.5",
      },
    },
    defaultVariants: { variant: "neutral", size: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

/**
 * Punto de semáforo + etiqueta (EGAN DS §2.4).
 * El punto lleva `shadow-[0_0_8px]` para distinguirse sin depender sólo del tono.
 */
export type SemaforoColor = "verde" | "ambar" | "naranja" | "rojo" | "gris";

const PUNTO: Record<SemaforoColor, string> = {
  verde: "bg-emerald-500 shadow-emerald-500/40",
  ambar: "bg-amber-400 shadow-amber-400/40",
  naranja: "bg-orange-500 shadow-orange-500/40",
  rojo: "bg-red-500 shadow-red-500/40",
  gris: "bg-slate-300 shadow-slate-300/40",
};

export function Semaforo({
  color,
  children,
  pulse = false,
  className,
}: {
  color: SemaforoColor;
  children?: React.ReactNode;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs font-medium text-slate-600", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "h-2.5 w-2.5 shrink-0 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.15)]",
          PUNTO[color],
          pulse && "animate-pulse",
        )}
      />
      {children}
    </span>
  );
}
