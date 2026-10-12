import * as React from "react";
import { cn } from "@/lib/utils";

/** EGAN DS §6.3 — Campo de texto / número / fecha. */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Estado inválido: aplica borde rojo y marca `aria-invalid`. */
  invalid?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", invalid = false, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || undefined}
      className={cn(
        "flex h-10 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 outline-none transition",
        "placeholder:text-slate-400",
        "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
        "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400",
        invalid
          ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
          : "border-slate-300",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

/** Selector nativo con la misma spec que `Input` (menos mantenimiento que un combobox). */
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid = false, children, ...props }, ref) => (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "h-10 w-full appearance-none rounded-lg border bg-white px-3.5 pr-9 text-sm text-slate-900 outline-none transition",
        "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
        "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400",
        invalid ? "border-red-400" : "border-slate-300",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";

/** Recuadro de texto multipárrafo. */
const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(({ className, invalid = false, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={invalid || undefined}
    className={cn(
      "min-h-24 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition",
      "placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
      "disabled:cursor-not-allowed disabled:bg-slate-50",
      invalid ? "border-red-400" : "border-slate-300",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Input, Select, Textarea };
