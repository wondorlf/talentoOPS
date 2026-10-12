"use client";

import { useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Progress } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EstadoInformeBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { listarInformes } from "@/lib/data/repositorio";
import type { Informe } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { toast } from "sonner";

const ESTADOS = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "BORRADOR", label: "Borrador" },
  { valor: "EN_REVISION", label: "En revisión" },
  { valor: "VALIDADO", label: "Validado" },
  { valor: "RECHAZADO", label: "Rechazado" },
];

export default function Informes() {
  const { data, isLoading, isError, error, refetch } = useDatos<Informe[]>(
    ["informes"],
    listarInformes,
  );
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter(
      (i) =>
        (estado === "TODOS" || i.estado === estado) &&
        (!q ||
          i.numero.toLowerCase().includes(q) ||
          i.contratista.toLowerCase().includes(q) ||
          i.contrato.toLowerCase().includes(q)),
    );
  }, [data, busqueda, estado]);

  const columnas: Columna<Informe>[] = [
    {
      key: "numero",
      header: "Informe",
      minWidth: 190,
      render: (i) => (
        <div>
          <span className="block font-medium text-slate-800">{i.numero}</span>
          <span className="block text-xs text-slate-400">{i.periodo}</span>
        </div>
      ),
    },
    {
      key: "contratista",
      header: "Contratista",
      minWidth: 190,
      render: (i) => (
        <div>
          <span className="block font-medium text-slate-700">{i.contratista}</span>
          <span className="block text-xs text-slate-400">{i.contrato}</span>
        </div>
      ),
    },
    {
      key: "soportes",
      header: "Soportes",
      align: "right",
      render: (i) =>
        i.soportes < 3 ? (
          <Badge variant="danger">{i.soportes} archivos</Badge>
        ) : (
          <span className="font-bold text-slate-700">{i.soportes} archivos</span>
        ),
    },
    {
      key: "ejecucion",
      header: "Ejecución",
      align: "right",
      render: (i) => (
        <div className="ml-auto w-28">
          <Progress value={i.ejecucion} />
          <span className="mt-1 block text-xs font-bold text-slate-600">
            {formatPercent(i.ejecucion)}
          </span>
        </div>
      ),
    },
    { key: "valor", header: "Valor", align: "right", render: (i) => formatMoney(i.valor) },
    { key: "estado", header: "Estado", render: (i) => <EstadoInformeBadge estado={i.estado} /> },
    { key: "fecha", header: "Recibido", align: "right", render: (i) => formatDate(i.fecha) },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (i) => (
        <Button
          variant="soft"
          size="sm"
          micro
          onClick={() => toast.info(`Revisando ${i.numero} (demo).`)}
        >
          Revisar
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Ejecución"
        title="Informes mensuales"
        description="Reportes de actividades del contratista con sus soportes. El % de ejecución se calcula automáticamente; el supervisor valida o rechaza."
        actions={<Button variant="secondary">Exportar a Excel</Button>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por informe, contrato o contratista…"
            aria-label="Buscar informes"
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
          clave={(i) => i.id}
          cargando={isLoading}
          error={isError ? mensajeError(error) : null}
          onReintentar={() => refetch()}
          vacioIcono={ScrollText}
          vacioTitulo="Sin informes"
          vacioDescripcion="Los informes aparecerán aquí cuando el contratista cargue sus actividades."
        />
      </Card>
    </>
  );
}
