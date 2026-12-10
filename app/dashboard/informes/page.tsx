"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Check, FilePlus2, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Progress } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EstadoInformeBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { descargarCsv } from "@/lib/csv";
import { listarContratos, listarInformes } from "@/lib/data/repositorio";
import {
  cambiarEstadoInforme,
  crearCuentaCobro,
  crearInforme,
  type EntradaInforme,
} from "@/lib/data/escrituras";
import type { Informe } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { toast } from "sonner";

const ESTADOS = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "BORRADOR", label: "Borrador" },
  { valor: "RADICADO", label: "Radicado" },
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

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const contratos = useDatos(["contratos"], listarContratos);
  const puedeGestionar =
    sesion.data?.roles.some((r) =>
      ["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"].includes(r),
    ) ?? false;

  const FORM_VACIO: EntradaInforme = {
    contratoId: "",
    periodo: new Date().toISOString().slice(0, 7),
    fechaDesde: "",
    fechaHasta: "",
    valorEjecutado: "",
    tipo: "PARCIAL",
    descripcion: "",
  };
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState<EntradaInforme>(FORM_VACIO);

  const enEjecucion = (contratos.data ?? []).filter((c) => c.estado === "EN_EJECUCION");

  async function refrescar() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["informes"] }),
      queryClient.invalidateQueries({ queryKey: ["cuentas"] }),
      queryClient.invalidateQueries({ queryKey: ["kpis"] }),
    ]);
  }

  async function guardarInforme() {
    setGuardando(true);
    try {
      const creado = await crearInforme(form);
      await refrescar();
      setNuevoAbierto(false);
      setForm(FORM_VACIO);
      toast.success(`${creado.numero} radicado.`);
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function validar(informe: Informe) {
    try {
      await cambiarEstadoInforme(informe.id, "VALIDADO");
      await refrescar();
      toast.success(`${informe.numero} validado.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function generarCuenta(informe: Informe) {
    try {
      const cuenta = await crearCuentaCobro({ informeId: informe.id });
      await refrescar();
      toast.success(`${cuenta.numero} generada por ${formatMoney(informe.valor)}.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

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
        <Link
          href={`/dashboard/informes/${i.id}`}
          className="block rounded-sm transition-colors hover:text-blue-600"
        >
          <span className="block font-medium text-slate-800">{i.numero}</span>
          <span className="block text-xs text-slate-400">{i.periodo}</span>
        </Link>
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
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" micro asChild>
            <Link href={`/dashboard/informes/${i.id}`}>Abrir</Link>
          </Button>
          {i.estado === "VALIDADO" ? (
            <Button variant="soft" size="sm" micro onClick={() => generarCuenta(i)}>
              Generar cobro
            </Button>
          ) : i.estado !== "RECHAZADO" ? (
            <Button variant="soft" size="sm" micro onClick={() => validar(i)}>
              <Check className="h-3.5 w-3.5" /> Validar
            </Button>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Ejecución"
        title="Informes mensuales"
        description="Reportes de actividades del contratista con sus soportes. El % de ejecución se calcula automáticamente; el supervisor valida o rechaza."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                descargarCsv(
                  `informes-${new Date().toISOString().slice(0, 10)}`,
                  [
                    "Número",
                    "Periodo",
                    "Contratista",
                    "Contrato",
                    "Soportes",
                    "Ejecución %",
                    "Valor ejecutado",
                    "Estado",
                    "Recibido",
                  ],
                  filas.map((i) => [
                    i.numero,
                    i.periodo,
                    i.contratista,
                    i.contrato,
                    i.soportes,
                    Math.round(i.ejecucion),
                    i.valor,
                    i.estado,
                    i.fecha,
                  ]),
                )
              }
            >
              Exportar a CSV
            </Button>
            {puedeGestionar && (
              <Button onClick={() => setNuevoAbierto(true)}>
                <FilePlus2 className="h-4 w-4" /> Nuevo informe
              </Button>
            )}
          </>
        }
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

      <Dialog open={nuevoAbierto} onOpenChange={setNuevoAbierto}>
        <DialogContent
          title="Radicar informe mensual"
          description="El contratista reporta el periodo; el supervisor lo valida antes de generar la cuenta de cobro."
          size="lg"
        >
          {enEjecucion.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No hay contratos en ejecución. Activa un contrato antes de radicar informes.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="i-contrato" required>Contrato</Label>
                <Select
                  id="i-contrato"
                  value={form.contratoId}
                  onChange={(e) => setForm({ ...form, contratoId: e.target.value })}
                >
                  <option value="">Selecciona…</option>
                  {enEjecucion.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.numero} — {c.contratista}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-periodo" required>Periodo</Label>
                <Input
                  id="i-periodo"
                  type="month"
                  value={form.periodo}
                  onChange={(e) => setForm({ ...form, periodo: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-tipo" required>Tipo</Label>
                <Select
                  id="i-tipo"
                  value={form.tipo ?? "PARCIAL"}
                  onChange={(e) =>
                    setForm({ ...form, tipo: e.target.value as "PARCIAL" | "FINAL" })
                  }
                >
                  <option value="PARCIAL">Parcial</option>
                  <option value="FINAL">Final</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-desde">Fecha desde</Label>
                <Input
                  id="i-desde"
                  type="date"
                  value={form.fechaDesde ?? ""}
                  onChange={(e) => setForm({ ...form, fechaDesde: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-hasta">Fecha hasta</Label>
                <Input
                  id="i-hasta"
                  type="date"
                  value={form.fechaHasta ?? ""}
                  onChange={(e) => setForm({ ...form, fechaHasta: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-valor">Valor ejecutado</Label>
                <Input
                  id="i-valor"
                  inputMode="numeric"
                  value={form.valorEjecutado ?? ""}
                  onChange={(e) => setForm({ ...form, valorEjecutado: e.target.value })}
                />
                <p className="text-xs text-slate-400">
                  El % de ejecución se calcula con este valor frente al valor mensual del contrato.
                </p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="i-desc">Descripción de actividades</Label>
                <textarea
                  id="i-desc"
                  rows={3}
                  value={form.descripcion ?? ""}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Actividades ejecutadas en el periodo…"
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-2 px-0 pb-0">
            <Button variant="ghost" onClick={() => setNuevoAbierto(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button
              onClick={guardarInforme}
              loading={guardando}
              disabled={enEjecucion.length === 0}
            >
              Radicar informe
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
