"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Rol } from "@/lib/data/tipos";
import { Sidebar } from "./sidebar";
import { Header } from "./header";

/**
 * EGAN DS §5.1 — Shell de aplicación.
 * `main` es el ÚNICO contenedor con scroll; el shell nunca hace scroll horizontal.
 */
export function AppShell({
  children,
  rol,
  nombre,
}: {
  children: React.ReactNode;
  rol: Rol;
  nombre: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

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
          mobileOpen={mobileOpen}
          onToggleMobile={() => setMobileOpen((v) => !v)}
        />
        <main className="custom-scrollbar flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
