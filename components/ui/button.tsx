import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * EGAN DS §6.1 — Botones.
 * `default` es el único CTA primario por pantalla. El texto va en sentence case
 * salvo `size="sm"` en tablas, donde se usa `micro-action` (MAYÚSCULAS).
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-blue-600 text-white shadow-sm hover:bg-blue-700 font-semibold",
        secondary:
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium",
        soft: "bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold",
        ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-800 font-medium",
        destructive:
          "bg-red-600 text-white shadow-sm hover:bg-red-700 font-semibold",
        link: "text-blue-600 underline-offset-4 hover:underline font-medium",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        default: "h-10 px-4 text-sm",
        lg: "h-11 px-6 text-sm",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8",
      },
      micro: {
        true: "text-[11px] font-bold uppercase tracking-wider",
        false: "",
      },
    },
    defaultVariants: { variant: "default", size: "default", micro: false },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Muestra el spinner de carga y desactiva el botón. */
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, micro, asChild = false, loading = false, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    // `Slot` exige UN solo hijo: con `asChild` no se inyecta el spinner.
    const contenido = asChild ? (
      children
    ) : (
      <>
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </>
    );
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, micro, className }))}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {contenido}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
