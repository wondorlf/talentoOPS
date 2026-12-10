"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROL_LABEL } from "@/lib/navigation";
import type { Rol } from "@/lib/data/tipos";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { useCambiarVista } from "./selector-vista";

/**
 * EGAN DS §5.1 — Shell de aplicación.
 * `main` es el ÚNICO contenedor con scroll; el shell nunca hace scroll horizontal.
 */
export function AppShell({
  children,
  rol,
  nombre,
  esAdmin,
  vistaRol,
}: {
  children: React.ReactNode;
  rol: Rol;
  nombre: string;
  esAdmin: boolean;
  vistaRol: Rol | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { cambiar, cambiando } = useCambiarVista();

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Escritorio */}
      <div className="hidden lg:flex">
        <Sidebar rol={rol} />
      </div>

      {/* Móvil: drawer off-canvas */}
      <div
        className={cn(
          "fixed inset-0 z-40 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            "absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 transition-transform duration-200",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Sidebar rol={rol} onNavigate={() => setMobileOpen(false)} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          rol={rol}
          nombre={nombre}
          esAdmin={esAdmin}
          vistaRol={vistaRol}
          mobileOpen={mobileOpen}
          onToggleMobile={() => setMobileOpen((v) => !v)}
        />
        {vistaRol && (
          <div className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 lg:px-6">
            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Vista restringida:</strong> estás viendo la app
              como {ROL_LABEL[vistaRol]}. Las opciones de administrador están ocultas.
            </span>
            <button
              type="button"
              onClick={() => void cambiar("ADMIN")}
              disabled={cambiando !== null}
              className="ml-auto rounded-md border border-amber-300 bg-white/70 px-2 py-1 font-semibold text-amber-900 transition-colors hover:bg-white disabled:opacity-60"
            >
              {cambiando ? "Volviendo…" : "Volver a administrador"}
            </button>
          </div>
        )}
        <main className="custom-scrollbar flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
