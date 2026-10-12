import * as React from "react";
import { cn } from "@/lib/utils";

/** EGAN DS §6.7 — Esqueleto de carga. Prohibido el spinner de pantalla completa. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("skeleton", className)} {...props} />;
}

/** N filas skeleton con la altura real de una fila de tabla. */
export function SkeletonRows({ filas = 6, columnas = 5 }: { filas?: number; columnas?: number }) {
  return (
    <>
      {Array.from({ length: filas }).map((_, i) => (
        <tr key={i} className="border-b border-slate-100">
          {Array.from({ length: columnas }).map((__, j) => (
            <td key={j} className="px-4 py-3">
              <Skeleton
                className={cn("h-4", j === 0 ? "w-40" : j === columnas - 1 ? "ml-auto w-16" : "w-24")}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
