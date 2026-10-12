import * as React from "react";
import { cn } from "@/lib/utils";

/** EGAN DS §5.6 — Tarjeta. Elevación máxima: `shadow-sm`. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        "rounded-xl border border-slate-200 bg-white shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({
  eyebrow,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement> & { eyebrow?: string }) {
  return (
    <div className="min-w-0">
      {eyebrow && <p className="micro-label">{eyebrow}</p>}
      <h2 className={cn("text-sm font-semibold text-slate-800", className)} {...props}>
        {children}
      </h2>
    </div>
  );
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-xs text-slate-500", className)} {...props} />
  );
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <footer
      className={cn("flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4", className)}
      {...props}
    />
  );
}
