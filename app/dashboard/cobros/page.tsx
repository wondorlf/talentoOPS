"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Banknote, Download } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EstadoCobroBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { descargarCsv } from "@/lib/csv";
import { listarCuentas } from "@/lib/data/repositorio";
import { cambiarEstadoCuenta, generarActaBorrador } from "@/lib/data/escrituras";
import type { CuentaCobro } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { toast } from "sonner";

const ESTADOS = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "GENERADA", label: "Generada" },
  { valor: "EN_REVISION", label: "En revisión" },
  { valor: "APROBADA_SUPERVISOR", label: "Aprobada supervisor" },
  { valor: "VALIDADA", label: "Validada" },
  { valor: "PAGADA", label: "Pagada" },
  { valor: "RECHAZADA", label: "Rechazada" },
];

export default function CuentasCobro() {
  const { data, isLoading, isError, error, refetch } = useDatos<CuentaCobro[]>(
    ["cuentas"],
    listarCuentas,
  );
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const puedeGestionar =
    sesion.data?.roles.some((r) => ["ADMIN", "GERENCIA", "SUPERVISOR"].includes(r)) ?? false;

  async function refrescar() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["cuentas"] }),
      queryClient.invalidateQueries({ queryKey: ["actas"] }),
      queryClient.invalidateQueries({ queryKey: ["kpis"] }),
    ]);
  }

  async function avanzar(cuenta: CuentaCobro) {
    try {
      if (cuenta.estado === "GENERADA") {
        await cambiarEstadoCuenta(cuenta.id, "EN_REVISION");
        toast.success(`${cuenta.numero} enviada a revisión.`);
      } else if (cuenta.estado === "EN_REVISION") {
        await cambiarEstadoCuenta(cuenta.id, "APROBADA_SUPERVISOR");
        toast.success(`${cuenta.numero} aprobada por el supervisor.`);
      } else if (cuenta.estado === "APROBADA_SUPERVISOR") {
        await cambiarEstadoCuenta(cuenta.id, "VALIDADA");
        toast.success(`${cuenta.numero} validada por talento humano.`);
      } else if (cuenta.estado === "VALIDADA") {
        await cambiarEstadoCuenta(cuenta.id, "PAGADA");
        toast.success(`${cuenta.numero} marcada como pagada.`);
      }
      await refrescar();
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function generarActa(cuenta: CuentaCobro) {
    try {
      const acta = await generarActaBorrador({ cuentaCobroId: cuenta.id });
      await refrescar();
      toast.success(`${acta.numero} generada como borrador.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter(
      (c) =>
        (estado === "TODOS" || c.estado === estado) &&
        (!q ||
          c.numero.toLowerCase().includes(q) ||
          c.contratista.toLowerCase().includes(q) ||
          c.contrato.toLowerCase().includes(q)),
    );
  }, [data, busqueda, estado]);

  const total = (data ?? []).reduce((s, c) => s + c.valor, 0);
  const pagado = (data ?? []).filter((c) => c.estado === "PAGADA").reduce((s, c) => s + c.valor, 0);

  const columnas: Columna<CuentaCobro>[] = [
    {
      key: "numero",
      header: "Cuenta de cobro",
      minWidth: 190,
      render: (c) => (
        <div>
          <span className="block font-medium text-slate-800">{c.numero}</span>
          <span className="block text-xs text-slate-400">
            {c.tipo === "FINAL" ? "Final" : "Parcial"} · {c.periodo}
          </span>
        </div>
      ),
    },
    {
      key: "contratista",
      header: "Contratista",
      minWidth: 190,
      render: (c) => (
        <div>
          <span className="block font-medium text-slate-700">{c.contratista}</span>
          <span className="block text-xs text-slate-400">{c.contrato}</span>
        </div>
      ),
    },
    { key: "valor", header: "Valor", align: "right", render: (c) => formatMoney(c.valor) },
    {
      key: "ejecucion",
      header: "Ejecución",
      align: "right",
      render: (c) => <span className="font-bold text-slate-700">{formatPercent(c.ejecucion)}</span>,
    },
    { key: "estado", header: "Estado", render: (c) => <EstadoCobroBadge estado={c.estado} /> },
    { key: "fecha", header: "Radica", align: "right", render: (c) => formatDate(c.fecha) },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (c) =>
        !puedeGestionar ? (
          <span className="text-xs text-slate-400">—</span>
        ) : (
          <div className="flex justify-end gap-1">
            {c.estado === "RECHAZADA" || c.estado === "PAGADA" ? (
              <span className="text-xs text-slate-400">—</span>
            ) : c.estado === "VALIDADA" ? (
              c.tieneActa ? (
                <Button variant="soft" size="sm" micro onClick={() => avanzar(c)}>
                  Pagar
                </Button>
              ) : (
                <Button variant="soft" size="sm" micro onClick={() => generarActa(c)}>
                  Generar acta
                </Button>
              )
            ) : (
              <Button variant="soft" size="sm" micro onClick={() => avanzar(c)}>
                {c.estado === "GENERADA"
                  ? "Enviar"
                  : c.estado === "EN_REVISION"
                    ? "Aprobar"
                    : "Validar"}
              </Button>
            )}
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Ejecución y cobro"
        title="Cuentas de cobro"
        description="Cuentas de cobro parciales y finales asociadas al informe del período, con coherencia entre soportes, % de ejecución y valor reclamado."
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              descargarCsv(
                `cuentas-cobro-${new Date().toISOString().slice(0, 10)}`,
                [
                  "Número",
                  "Tipo",
                  "Periodo",
                  "Contratista",
                  "Contrato",
                  "Valor",
                  "Ejecución %",
                  "Estado",
                  "Fecha",
                ],
                filas.map((c) => [
                  c.numero,
                  c.tipo,
                  c.periodo,
                  c.contratista,
                  c.contrato,
                  c.valor,
                  Math.round(c.ejecucion),
                  c.estado,
                  c.fecha,
                ]),
              )
            }
          >
            <Download className="h-4 w-4" /> Exportar
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Resumen label="Total radicado" valor={formatMoney(total)} />
        <Resumen label="Pagado" valor={formatMoney(pagado)} tono="verde" />
        <Resumen
          label="Pendiente"
          valor={formatMoney(total - pagado)}
          tono={total - pagado > 0 ? "ambar" : "verde"}
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar cuenta, contrato o contratista…"
            aria-label="Buscar cuentas de cobro"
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
          vacioIcono={Banknote}
          vacioTitulo="Sin cuentas de cobro"
          vacioDescripcion="Las cuentas aparecerán cuando el contratista presente su informe."
        />
      </Card>
    </>
  );
}

function Resumen({ label, valor, tono }: { label: string; valor: string; tono?: "verde" | "ambar" }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="micro-label">{label}</p>
      <p
        className={`mt-2 text-2xl font-bold tabular-nums tracking-tight ${
          tono === "verde" ? "text-emerald-600" : tono === "ambar" ? "text-amber-600" : "text-slate-900"
        }`}
      >
        {valor}
      </p>
    </div>
  );
}
