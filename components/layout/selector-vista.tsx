"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ROL_LABEL, ROLES_PARA_VISTA } from "@/lib/navigation";
import type { Rol } from "@/lib/data/tipos";

/**
 * Cambia el rol con el que el administrador ve la aplicación.
 *
 * La petición sólo guarda una cookie de vista: el servidor la ignora para
 * cualquier cuenta que no tenga ADMIN entre sus roles reales. Al cambiar se
 * vuelve al panel para no quedar en un módulo que el rol elegido no puede ver.
 */
export function useCambiarVista() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [cambiando, setCambiando] = useState<Rol | null>(null);

  const cambiar = useCallback(
    async (rol: Rol) => {
      setCambiando(rol);
      try {
        const res = await fetch("/api/sesion/vista", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rol }),
        });
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) {
          toast.error(json?.error ?? "No se pudo cambiar la vista.");
          return;
        }

        await queryClient.invalidateQueries({ queryKey: ["sesion"] });
        toast.success(
          rol === "ADMIN"
            ? "Volviste a la vista de administrador."
            : `Viendo la app como ${ROL_LABEL[rol]}.`,
        );
        router.replace("/dashboard");
        router.refresh();
      } catch {
        toast.error("No se pudo contactar al servidor.");
      } finally {
        setCambiando(null);
      }
    },
    [queryClient, router],
  );

  return { cambiar, cambiando };
}

/** Botón "Ver como" del encabezado; sólo se monta para administradores. */
export function SelectorVista({
  rolActual,
  vistaRol,
}: {
  /** Rol efectivo que se está mostrando. */
  rolActual: Rol;
  /** Rol elegido para la vista, o `null` en la vista real. */
  vistaRol: Rol | null;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const { cambiar, cambiando } = useCambiarVista();

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (evento: PointerEvent) => {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierto(false);
    };
    document.addEventListener("pointerdown", cerrar);
    return () => document.removeEventListener("pointerdown", cerrar);
  }, [abierto]);

  return (
    <div ref={contenedor} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        className={cn(
          "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
          vistaRol
            ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
        )}
        title="Cambiar el rol con el que ves la aplicación"
      >
        {cambiando ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span className="hidden md:inline">
          {vistaRol ? `Viendo como ${ROL_LABEL[vistaRol]}` : "Ver como"}
        </span>
        <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
      </button>

      {abierto && (
        <div
          role="menu"
          aria-label="Elegir rol para la vista"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Ver la app como
          </p>
          {ROLES_PARA_VISTA.map((rol) => {
            const activo = rol === rolActual;
            return (
              <button
                key={rol}
                type="button"
                role="menuitemradio"
                aria-checked={activo}
                disabled={cambiando !== null}
                onClick={() => {
                  setAbierto(false);
                  if (!activo) void cambiar(rol);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                  activo
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  cambiando !== null && "opacity-60",
                )}
              >
                <span className="flex items-center gap-2">
                  {ROL_LABEL[rol]}
                  {rol === "ADMIN" && (
                    <span className="text-[10px] font-normal text-slate-400">vista real</span>
                  )}
                </span>
                {activo && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            );
          })}
          <p className="mt-1 border-t border-slate-100 px-2.5 pb-1 pt-2 text-[11px] leading-snug text-slate-400">
            La sesión sigue siendo tuya. Al volver a Administrador recuperas todos los permisos.
          </p>
        </div>
      )}
    </div>
  );
}
