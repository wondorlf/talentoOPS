"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { iniciales } from "@/lib/format";
import { ROL_LABEL } from "@/lib/navigation";
import { useDatos } from "@/hooks/use-datos";
import { listarAlertas } from "@/lib/data/repositorio";
import { SelectorVista } from "./selector-vista";
import type { Rol } from "@/lib/data/tipos";

/**
 * EGAN DS §5.3 — Header blanco de 56/64 px.
 * No lleva el título de página (lo lleva `PageHeader` dentro de `main`).
 */
export function Header({
  rol,
  nombre,
  esAdmin,
  vistaRol,
  onToggleMobile,
  mobileOpen,
}: {
  rol: Rol;
  nombre: string;
  /** La cuenta tiene ADMIN real y puede previsualizar otros roles. */
  esAdmin: boolean;
  /** Rol elegido para la vista, o `null` en la vista real. */
  vistaRol: Rol | null;
  onToggleMobile: () => void;
  mobileOpen: boolean;
}) {
  const [buscando, setBuscando] = useState(false);
  // El contador de la campana es el real: alertas abiertas de la base.
  const alertas = useDatos(["alertas"], listarAlertas);
  const cantidadAlertas = alertas.data?.filter((a) => !a.leida).length ?? 0;

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:h-16 lg:px-6">
      <button
        type="button"
        onClick={onToggleMobile}
        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 lg:hidden"
        aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      <div
        className={cn(
          "flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 transition-colors focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20",
          buscando ? "max-w-none" : "max-w-md",
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          placeholder="Buscar contrato, contratista o radicado…"
          onFocus={() => setBuscando(true)}
          onBlur={() => setBuscando(false)}
          aria-label="Buscar"
          className="h-full w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        {esAdmin && <SelectorVista rolActual={rol} vistaRol={vistaRol} />}

        <Link
          href="/dashboard/alertas"
          className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          aria-label={`Alertas: ${cantidadAlertas} sin leer`}
          title="Ver alertas para corregir"
        >
          <Bell className="h-5 w-5" />
          {cantidadAlertas > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {cantidadAlertas}
            </span>
          )}
        </Link>

        <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
          <span className="hidden text-right leading-tight sm:block">
            <span className="block text-sm font-semibold text-slate-800">{nombre}</span>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400">
              {ROL_LABEL[rol]}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white"
          >
            {iniciales(nombre)}
          </span>
        </div>
      </div>
    </header>
  );
}
