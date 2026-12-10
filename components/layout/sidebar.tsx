"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { navParaRol, ROL_LABEL } from "@/lib/navigation";
import type { Rol } from "@/lib/data/tipos";
import { Logo } from "./logo";

/**
 * EGAN DS §5.2 — Sidebar.
 * Ancho `w-60` (240 px). Item activo: fondo `blue-50`, texto `blue-700`.
 */
export function Sidebar({
  rol,
  onNavigate,
  className,
}: {
  rol: Rol;
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  const secciones = navParaRol(rol);

  async function cerrarSesion() {
    setSaliendo(true);
    try {
      await fetch("/api/sesion", { method: "DELETE" });
    } finally {
      onNavigate?.();
      router.push("/login");
      router.refresh();
    }
  }

  const esActivo = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <nav
      aria-label="Navegación principal"
      className={cn(
        "flex h-full w-60 shrink-0 flex-col border-r border-slate-200 bg-white",
        className,
      )}
    >
      <div className="flex h-14 shrink-0 items-center border-b border-slate-200 px-4 lg:h-16">
        <Logo />
      </div>

      <div className="custom-scrollbar flex-1 overflow-y-auto p-3">
        {secciones.map((seccion) => (
          <div key={seccion.title} className="mb-4 last:mb-0">
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {seccion.title}
            </p>
            <ul className="space-y-1">
              {seccion.items.map((item) => {
                const activo = esActivo(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={activo ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        activo
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      )}
                    >
                      {activo && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-blue-600"
                        />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          activo ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600",
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span
                          className={cn(
                            "ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                            activo
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-500 group-hover:bg-slate-200",
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="shrink-0 border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={cerrarSesion}
          disabled={saliendo}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>{saliendo ? "Cerrando…" : "Cerrar sesión"}</span>
          <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
        </button>
        <p className="px-3 pt-2 text-[10px] uppercase tracking-widest text-slate-400">
          {ROL_LABEL[rol]}
        </p>
      </div>
    </nav>
  );
}
