"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Handshake, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Progress } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import {
  EstadoContratoBadge,
  ModalidadBadge,
  TipoPersonalBadge,
} from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { listarContratos } from "@/lib/data/repositorio";
import type { Contrato } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent, daysUntil } from "@/lib/format";

const ESTADOS = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "EN_EJECUCION", label: "En ejecución" },
  { valor: "EN_PREPARACION", label: "En preparación" },
  { valor: "LIQUIDADO", label: "Liquidado" },
];

export default function Contratos() {
  const { data, isLoading, isError, error, refetch } = useDatos<Contrato[]>(
    ["contratos"],
    listarContratos,
  );
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter((c) => {
      const okBusqueda =
        !q ||
        c.numero.toLowerCase().includes(q) ||
        c.contratista.toLowerCase().includes(q) ||
        c.dependencia.toLowerCase().includes(q);
      const okEstado = estado === "TODOS" || c.estado === estado;
      return okBusqueda && okEstado;
    });
  }, [data, busqueda, estado]);

  const columnas: Columna<Contrato>[] = [
    {
      key: "numero",
      header: "Contrato",
      minWidth: 180,
      render: (c) => (
        <div>
          <span className="block font-medium text-slate-800">{c.numero}</span>
          <span className="block text-xs text-slate-400">{c.dependencia}</span>
        </div>
      ),
    },
    {
      key: "contratista",
      header: "Contratista",
      minWidth: 200,
      render: (c) => (
        <div>
          <span className="block text-slate-700">{c.contratista}</span>
          <span className="mt-1 block">
            <TipoPersonalBadge tipo={c.tipoPersonal} />
          </span>
        </div>
      ),
    },
    { key: "modalidad", header: "Modalidad", render: (c) => <ModalidadBadge modalidad={c.modalidad} /> },
    { key: "estado", header: "Estado", render: (c) => <EstadoContratoBadge estado={c.estado} /> },
    { key: "valor", header: "Valor mensual", align: "right", render: (c) => formatMoney(c.valorMensual) },
    {
      key: "ejecucion",
      header: "Ejecución",
      align: "right",
      render: (c) => (
        <div className="ml-auto w-32">
          <Progress value={c.ejecucion} />
          <span className="mt-1 block text-xs font-bold text-slate-600">
            {formatPercent(c.ejecucion)}
          </span>
        </div>
      ),
    },
    {
      key: "vigencia",
      header: "Vigencia",
      align: "right",
      render: (c) => (
        <div className="text-xs">
          <span className="block text-slate-500">{formatDate(c.inicio)}</span>
          <span className="block text-slate-400">→ {formatDate(c.fin)}</span>
          {c.estado === "EN_EJECUCION" && (
            <span
              className={`mt-0.5 block font-bold ${
                (daysUntil(c.fin) ?? 999) < 0
                  ? "text-red-600"
                  : (daysUntil(c.fin) ?? 999) <= 30
                    ? "text-amber-600"
                    : "text-slate-400"
              }`}
            >
              {(daysUntil(c.fin) ?? 0) < 0
                ? "vencido"
                : `faltan ${(daysUntil(c.fin) ?? 0)} d`}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (c) => (
        <Button asChild variant="soft" size="sm" micro>
          <Link href={`/dashboard/contratos/${c.id}`}>Abrir</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Contractual"
        title="Contratos"
        description="Todas las modalidades de pago (por horas, por actividades y monto fijo) con su ejecución y vigencia."
        actions={
          <Button>
            <Plus className="h-4 w-4" /> Nuevo contrato
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por número, contratista o dependencia…"
            aria-label="Buscar contratos"
            className="sm:max-w-sm"
          />
          <Select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            aria-label="Filtrar por estado"
            className="sm:w-56"
          >
            {ESTADOS.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.label}
              </option>
            ))}
          </Select>
          <span className="text-xs text-slate-400 sm:ml-auto">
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
          vacioIcono={Handshake}
          vacioTitulo="Sin contratos para ese filtro"
          vacioDescripcion="Ajusta la búsqueda o el estado para ver registros."
        />
      </Card>
    </>
  );
}
