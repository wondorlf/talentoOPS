"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

/** EGAN DS §6.3 — Label de formulario. Siempre visible arriba del control. */
export function Label({
  className,
  required,
  ...props
}: React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> & { required?: boolean }) {
  return (
    <LabelPrimitive.Root
      className={cn(
        "block text-xs font-semibold text-slate-700",
        className,
      )}
      {...props}
    >
      {props.children}
      {required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
    </LabelPrimitive.Root>
  );
}

/** Texto de ayuda bajo el control. */
export function FormHint({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 text-xs text-slate-400", className)} {...props} />;
}

/** Error inline: icono + texto + color (nunca sólo color — EGAN DS §9). */
export function FieldError({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn(
        "mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600",
        className,
      )}
      {...props}
    >
      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
