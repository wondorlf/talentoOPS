"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Filter, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import {
  EstadoContratistaBadge,
  TipoPersonalBadge,
} from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { listarContratistas } from "@/lib/data/repositorio";
import type { Contratista, TipoPersonal } from "@/lib/data/tipos";
import { NOMBRE_TIPO } from "@/lib/data/tipos";
import { formatDate, formatPercent } from "@/lib/format";

// Se arma del catálogo y no a mano: si la lista de chequeo incorpora un
// perfil, el filtro lo trae solo.
const FILTROS_TIPO: { valor: string; label: string }[] = [
  { valor: "TODOS", label: "Todos los tipos" },
  ...(Object.entries(NOMBRE_TIPO) as [TipoPersonal, string][]).map(([valor, label]) => ({
    valor,
    label,
  })),
];

const FILTROS_ESTADO: { valor: string; label: string }[] = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "APROBADO", label: "Aprobado" },
  { valor: "EN_VERIFICACION", label: "En verificación" },
  { valor: "RECHAZADO", label: "Rechazado" },
];

function ColorCompletitud(estado: string) {
  if (estado === "APROBADO") return "text-emerald-600";
  if (estado === "RECHAZADO") return "text-red-600";
  return "text-amber-600";
}

export default function Contratistas() {
  const { data, isLoading, isError, error, refetch } = useDatos<Contratista[]>(
    ["contratistas"],
    listarContratistas,
  );
  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState("TODOS");
  const [estado, setEstado] = useState("TODOS");

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter((c) => {
      const coincideBusqueda =
        !q ||
        `${c.nombres} ${c.apellidos}`.toLowerCase().includes(q) ||
        c.documento.includes(q) ||
        c.profesion.toLowerCase().includes(q);
      const coincideTipo = tipo === "TODOS" || c.tipoPersonal === tipo;
      const coincideEstado = estado === "TODOS" || c.estado === estado;
      return coincideBusqueda && coincideTipo && coincideEstado;
    });
  }, [data, busqueda, tipo, estado]);

  const columnas: Columna<Contratista>[] = [
    {
      key: "nombre",
      header: "Contratista",
      minWidth: 240,
      render: (c) => (
        <div>
          <span className="block font-medium text-slate-800">
            {c.nombres} {c.apellidos}
          </span>
          <span className="block font-mono text-xs text-slate-400">{c.documento}</span>
        </div>
      ),
    },
    { key: "profesion", header: "Profesión", render: (c) => c.profesion },
    { key: "tipo", header: "Tipo", render: (c) => <TipoPersonalBadge tipo={c.tipoPersonal} /> },
    { key: "estado", header: "Estado", render: (c) => <EstadoContratistaBadge estado={c.estado} /> },
    {
      key: "carpeta",
      header: "Carpeta",
      align: "right",
      render: (c) => (
        <div className="ml-auto w-32">
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${ColorCompletitud(c.estado)}`}>
              {formatPercent(c.completitud)}
            </span>
            <span className="text-[11px] text-slate-400">
              {c.documentosFaltantes > 0 ? `${c.documentosFaltantes} faltan` : "completa"}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                c.estado === "APROBADO"
                  ? "bg-emerald-500"
                  : c.estado === "RECHAZADO"
                    ? "bg-red-500"
                    : "bg-amber-500"
              }`}
              style={{ width: `${c.completitud}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "creado",
      header: "Radica",
      align: "right",
      render: (c) => <span className="text-xs text-slate-400">{formatDate(c.creadoEn)}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Precontractual"
        title="Contratistas"
        description="Expediente digital único de cada tercero: documentación, checklist por tipo de personal y estado de verificación."
        actions={
          <>
            <Button variant="secondary">
              <Download className="h-4 w-4" /> Exportar
            </Button>
            <Button>
              <Plus className="h-4 w-4" /> Nuevo contratista
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Filter
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, cédula o profesión…"
              aria-label="Buscar contratistas"
              className="pl-9"
            />
          </div>
          <Select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Filtrar por tipo">
            {FILTROS_TIPO.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.label}
              </option>
            ))}
          </Select>
          <Select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            aria-label="Filtrar por estado"
          >
            {FILTROS_ESTADO.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.label}
              </option>
            ))}
          </Select>
          <span className="shrink-0 text-xs text-slate-400">
            {filas.length} de {data?.length ?? 0}
          </span>
        </div>

        <DataTable
          columnas={columnas}
          filas={filas}
          clave={(c) => c.id}
          cargando={isLoading}
          error={isError ? mensajeError(error) : null}
          onReintentar={() => refetch()}
          vacioIcono={Users}
          vacioTitulo={
            busqueda || tipo !== "TODOS" || estado !== "TODOS"
              ? "Sin resultados para ese filtro"
              : "Sin contratistas todavía"
          }
          vacioDescripcion={
            busqueda || tipo !== "TODOS" || estado !== "TODOS"
              ? "Ajusta la búsqueda o limpia los filtros para ver más registros."
              : "Radica la primera carpeta para que la IA la clasifique."
          }
          vacioAccion={
            busqueda || tipo !== "TODOS" || estado !== "TODOS" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setBusqueda("");
                  setTipo("TODOS");
                  setEstado("TODOS");
                }}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Button asChild>
                <Link href="/dashboard/radicaciones">Radicar carpeta</Link>
              </Button>
            )
          }
        />
      </Card>
    </>
  );
}
